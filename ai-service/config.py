"""
Configuration settings for AI Service
"""
import os
from pathlib import Path

# Base paths
BASE_DIR = Path(__file__).parent.parent
AI_SERVICE_DIR = Path(__file__).parent
DATASET_DIR = BASE_DIR / "Dataset_BUSI_with_GT"
TABULAR_DATA_PATH = BASE_DIR / "breast-cancer.csv"

# Model paths
MODELS_DIR = AI_SERVICE_DIR / "models" / "saved"
IMAGE_MODEL_PATH = MODELS_DIR / "efficientnet_breast_cancer.keras"
RF_MODEL_PATH = MODELS_DIR / "random_forest_model.pkl"
XGB_MODEL_PATH = MODELS_DIR / "xgboost_model.pkl"
SCALER_PATH = MODELS_DIR / "feature_scaler.pkl"
LABEL_ENCODER_PATH = MODELS_DIR / "label_encoder.pkl"

# Image settings
IMAGE_SIZE = (224, 224)
IMAGE_CLASSES = ['benign', 'malignant', 'normal']
NUM_IMAGE_CLASSES = 3

# Tabular settings
TABULAR_CLASSES = ['B', 'M']  # Benign, Malignant
TABULAR_FEATURES = [
    'radius_mean', 'texture_mean', 'perimeter_mean', 'area_mean',
    'smoothness_mean', 'compactness_mean', 'concavity_mean',
    'concave points_mean', 'symmetry_mean', 'fractal_dimension_mean',
    'radius_se', 'texture_se', 'perimeter_se', 'area_se',
    'smoothness_se', 'compactness_se', 'concavity_se',
    'concave points_se', 'symmetry_se', 'fractal_dimension_se',
    'radius_worst', 'texture_worst', 'perimeter_worst', 'area_worst',
    'smoothness_worst', 'compactness_worst', 'concavity_worst',
    'concave points_worst', 'symmetry_worst', 'fractal_dimension_worst'
]

# Training settings
BATCH_SIZE = 32
EPOCHS = 20
LEARNING_RATE = 0.0001
VALIDATION_SPLIT = 0.2
TEST_SPLIT = 0.1
RANDOM_STATE = 42

# Fusion weights (late fusion)
IMAGE_WEIGHT = 0.5
TABULAR_WEIGHT = 0.5

# API settings
API_HOST = "0.0.0.0"
API_PORT = 8000
