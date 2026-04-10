"""
Preprocessing utilities for image and tabular data
"""
import numpy as np
import cv2
from PIL import Image
import pandas as pd
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
import tensorflow as tf
from pathlib import Path
import sys
import os

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))
from config import (
    IMAGE_SIZE, IMAGE_CLASSES, DATASET_DIR, TABULAR_DATA_PATH,
    TABULAR_FEATURES, VALIDATION_SPLIT, TEST_SPLIT, RANDOM_STATE
)


def preprocess_image(image_path: str, target_size: tuple = IMAGE_SIZE) -> np.ndarray:
    """
    Preprocess a single image for model prediction

    Args:
        image_path: Path to the image file
        target_size: Target size for resizing (height, width)

    Returns:
        Preprocessed image array ready for model input
    """
    # Load image
    img = cv2.imread(str(image_path))
    if img is None:
        raise ValueError(f"Could not load image: {image_path}")

    # Convert BGR to RGB
    img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

    # Resize
    img = cv2.resize(img, target_size)

    # Normalize to [0, 1]
    img = img.astype(np.float32) / 255.0

    # Apply EfficientNet preprocessing
    img = tf.keras.applications.efficientnet.preprocess_input(img * 255.0)

    return img


def preprocess_image_from_bytes(image_bytes: bytes, target_size: tuple = IMAGE_SIZE) -> np.ndarray:
    """
    Preprocess image from bytes (for API uploads)

    Args:
        image_bytes: Image data as bytes
        target_size: Target size for resizing

    Returns:
        Preprocessed image array
    """
    # Decode image from bytes
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        raise ValueError("Could not decode image from bytes")

    # Convert BGR to RGB
    img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

    # Resize
    img = cv2.resize(img, target_size)

    # Normalize and preprocess
    img = img.astype(np.float32) / 255.0
    img = tf.keras.applications.efficientnet.preprocess_input(img * 255.0)

    return img


def load_image_dataset():
    """
    Load the complete image dataset for training

    Returns:
        images: numpy array of images
        labels: numpy array of labels (0: benign, 1: malignant, 2: normal)
    """
    images = []
    labels = []

    for class_idx, class_name in enumerate(IMAGE_CLASSES):
        class_dir = DATASET_DIR / class_name
        if not class_dir.exists():
            print(f"Warning: Directory {class_dir} not found")
            continue

        # Get only original images (not masks)
        image_files = [f for f in class_dir.iterdir()
                       if f.suffix.lower() in ['.png', '.jpg', '.jpeg']
                       and 'mask' not in f.stem.lower()]

        print(f"Loading {len(image_files)} images from {class_name}...")

        for img_path in image_files:
            try:
                img = preprocess_image(img_path)
                images.append(img)
                labels.append(class_idx)
            except Exception as e:
                print(f"Error loading {img_path}: {e}")

    return np.array(images), np.array(labels)


def split_image_dataset(images: np.ndarray, labels: np.ndarray):
    """
    Split image dataset into train, validation, and test sets

    Returns:
        X_train, X_val, X_test, y_train, y_val, y_test
    """
    # First split: train+val vs test
    X_temp, X_test, y_temp, y_test = train_test_split(
        images, labels,
        test_size=TEST_SPLIT,
        random_state=RANDOM_STATE,
        stratify=labels
    )

    # Second split: train vs val
    val_ratio = VALIDATION_SPLIT / (1 - TEST_SPLIT)
    X_train, X_val, y_train, y_val = train_test_split(
        X_temp, y_temp,
        test_size=val_ratio,
        random_state=RANDOM_STATE,
        stratify=y_temp
    )

    return X_train, X_val, X_test, y_train, y_val, y_test


def create_data_augmentation():
    """
    Create data augmentation layers for training
    """
    return tf.keras.Sequential([
        tf.keras.layers.RandomFlip("horizontal"),
        tf.keras.layers.RandomRotation(0.1),
        tf.keras.layers.RandomZoom(0.1),
        tf.keras.layers.RandomContrast(0.1),
    ])


def load_tabular_dataset():
    """
    Load and preprocess tabular data

    Returns:
        X: Feature matrix
        y: Labels
        feature_names: List of feature names
    """
    # Load data
    df = pd.read_csv(TABULAR_DATA_PATH)

    # Extract features and labels
    X = df[TABULAR_FEATURES].values
    y = df['diagnosis'].values

    return X, y, TABULAR_FEATURES


def preprocess_tabular_data(X: np.ndarray, scaler: StandardScaler = None, fit: bool = False):
    """
    Preprocess tabular data (handle missing values, scale features)

    Args:
        X: Feature matrix
        scaler: Fitted StandardScaler (None if fitting new)
        fit: Whether to fit the scaler

    Returns:
        X_scaled: Scaled feature matrix
        scaler: Fitted scaler
    """
    # Handle missing values with mean imputation
    X = np.nan_to_num(X, nan=np.nanmean(X, axis=0))

    if fit or scaler is None:
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)
    else:
        X_scaled = scaler.transform(X)

    return X_scaled, scaler


def encode_tabular_labels(y: np.ndarray, encoder: LabelEncoder = None, fit: bool = False):
    """
    Encode tabular labels

    Args:
        y: Label array
        encoder: Fitted LabelEncoder (None if fitting new)
        fit: Whether to fit the encoder

    Returns:
        y_encoded: Encoded labels
        encoder: Fitted encoder
    """
    if fit or encoder is None:
        encoder = LabelEncoder()
        y_encoded = encoder.fit_transform(y)
    else:
        y_encoded = encoder.transform(y)

    return y_encoded, encoder


def split_tabular_dataset(X: np.ndarray, y: np.ndarray):
    """
    Split tabular dataset into train, validation, and test sets

    Returns:
        X_train, X_val, X_test, y_train, y_val, y_test
    """
    # First split: train+val vs test
    X_temp, X_test, y_temp, y_test = train_test_split(
        X, y,
        test_size=TEST_SPLIT,
        random_state=RANDOM_STATE,
        stratify=y
    )

    # Second split: train vs val
    val_ratio = VALIDATION_SPLIT / (1 - TEST_SPLIT)
    X_train, X_val, y_train, y_val = train_test_split(
        X_temp, y_temp,
        test_size=val_ratio,
        random_state=RANDOM_STATE,
        stratify=y_temp
    )

    return X_train, X_val, X_test, y_train, y_val, y_test


def preprocess_tabular_input(data: dict, scaler: StandardScaler) -> np.ndarray:
    """
    Preprocess tabular input from API request

    Args:
        data: Dictionary of feature values
        scaler: Fitted StandardScaler

    Returns:
        Preprocessed feature array
    """
    # Create feature array in correct order
    features = np.array([[data.get(f, 0) for f in TABULAR_FEATURES]])

    # Handle missing values
    features = np.nan_to_num(features, nan=0)

    # Scale
    features_scaled = scaler.transform(features)

    return features_scaled
