"""
Training script for EfficientNetB0 image classification model
"""
import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras.callbacks import (
    EarlyStopping, ModelCheckpoint, ReduceLROnPlateau, TensorBoard
)
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.utils.class_weight import compute_class_weight
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
import sys
import json
from datetime import datetime

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))
from config import (
    IMAGE_SIZE, NUM_IMAGE_CLASSES, IMAGE_CLASSES,
    BATCH_SIZE, EPOCHS, LEARNING_RATE,
    IMAGE_MODEL_PATH, MODELS_DIR
)
from utils.preprocessing import (
    load_image_dataset, split_image_dataset, create_data_augmentation
)


def build_model(num_classes: int = NUM_IMAGE_CLASSES) -> keras.Model:
    """
    Build EfficientNetB0 model with transfer learning

    Args:
        num_classes: Number of output classes

    Returns:
        Compiled Keras model
    """
    # Load pre-trained EfficientNetB0. If download is blocked, fall back to
    # randomly initialized weights so training can continue offline.
    try:
        base_model = EfficientNetB0(
            weights='imagenet',
            include_top=False,
            input_shape=(*IMAGE_SIZE, 3),
            name='efficientnet_base'
        )
        print('Loaded EfficientNetB0 with ImageNet weights')
    except Exception as e:
        print(f'Warning: Could not load ImageNet weights ({e}). Falling back to random initialization.')
        base_model = EfficientNetB0(
            weights=None,
            include_top=False,
            input_shape=(*IMAGE_SIZE, 3),
            name='efficientnet_base'
        )

    # Freeze base model layers
    base_model.trainable = False

    # Build model
    inputs = keras.Input(shape=(*IMAGE_SIZE, 3))

    # Data augmentation
    augmentation_layer = create_data_augmentation()
    augmentation_layer._name = 'image_augmentation'
    x = augmentation_layer(inputs)

    # Base model
    x = base_model(x, training=False)

    # Classification head
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.3)(x)
    x = layers.Dense(256, activation='relu')(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.3)(x)
    outputs = layers.Dense(num_classes, activation='softmax')(x)

    model = keras.Model(inputs, outputs)

    # Compile
    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate=LEARNING_RATE),
        loss='sparse_categorical_crossentropy',
        metrics=['accuracy']
    )

    return model


def fine_tune_model(model: keras.Model, unfreeze_layers: int = 20):
    """
    Fine-tune the model by unfreezing top layers of base model

    Args:
        model: Trained model
        unfreeze_layers: Number of layers to unfreeze from top
    """
    # Find the actual EfficientNet base model by explicit layer name.
    # The model also contains an augmentation Sequential, so selecting the
    # first keras.Model layer would target the wrong block.
    base_model = None
    try:
        base_model = model.get_layer('efficientnet_base')
    except ValueError:
        for layer in model.layers:
            if 'efficientnet' in layer.name.lower() and isinstance(layer, keras.Model):
                base_model = layer
                break

    if base_model is None:
        print("Could not find base model for fine-tuning")
        return

    # Unfreeze top layers
    base_model.trainable = True
    for layer in base_model.layers[:-unfreeze_layers]:
        layer.trainable = False

    # Keep BatchNorm layers frozen for more stable fine-tuning.
    for layer in base_model.layers:
        if isinstance(layer, layers.BatchNormalization):
            layer.trainable = False

    # Recompile with lower learning rate
    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate=LEARNING_RATE / 10),
        loss='sparse_categorical_crossentropy',
        metrics=['accuracy']
    )


def get_class_weights(y_train: np.ndarray) -> dict:
    """Compute balanced class weights for imbalanced training data."""
    classes = np.unique(y_train)
    weights = compute_class_weight(
        class_weight='balanced',
        classes=classes,
        y=y_train
    )
    return {int(c): float(w) for c, w in zip(classes, weights)}


def plot_training_history(history, save_path: str):
    """Plot and save training history"""
    fig, axes = plt.subplots(1, 2, figsize=(14, 5))

    # Accuracy
    axes[0].plot(history.history['accuracy'], label='Train Accuracy')
    axes[0].plot(history.history['val_accuracy'], label='Val Accuracy')
    axes[0].set_title('Model Accuracy')
    axes[0].set_xlabel('Epoch')
    axes[0].set_ylabel('Accuracy')
    axes[0].legend()
    axes[0].grid(True)

    # Loss
    axes[1].plot(history.history['loss'], label='Train Loss')
    axes[1].plot(history.history['val_loss'], label='Val Loss')
    axes[1].set_title('Model Loss')
    axes[1].set_xlabel('Epoch')
    axes[1].set_ylabel('Loss')
    axes[1].legend()
    axes[1].grid(True)

    plt.tight_layout()
    plt.savefig(save_path, dpi=150, bbox_inches='tight')
    plt.close()
    print(f"Training history saved to {save_path}")


def plot_confusion_matrix(y_true, y_pred, class_names, save_path: str):
    """Plot and save confusion matrix"""
    cm = confusion_matrix(y_true, y_pred)
    plt.figure(figsize=(10, 8))
    sns.heatmap(
        cm, annot=True, fmt='d', cmap='Blues',
        xticklabels=class_names, yticklabels=class_names
    )
    plt.title('Confusion Matrix - Image Model')
    plt.xlabel('Predicted')
    plt.ylabel('Actual')
    plt.tight_layout()
    plt.savefig(save_path, dpi=150, bbox_inches='tight')
    plt.close()
    print(f"Confusion matrix saved to {save_path}")


def train_image_model():
    """Main training function"""
    tf.keras.utils.set_random_seed(42)

    print("=" * 60)
    print("Training EfficientNetB0 Image Classification Model")
    print("=" * 60)

    # Create models directory
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    # Load dataset
    print("\nLoading image dataset...")
    images, labels = load_image_dataset()
    print(f"Loaded {len(images)} images")
    unique_labels, counts = np.unique(labels, return_counts=True)
    class_distribution = {IMAGE_CLASSES[int(i)]: int(c) for i, c in zip(unique_labels, counts)}
    print(f"Class distribution: {class_distribution}")

    # Split dataset
    print("\nSplitting dataset...")
    X_train, X_val, X_test, y_train, y_val, y_test = split_image_dataset(images, labels)
    print(f"Train: {len(X_train)}, Val: {len(X_val)}, Test: {len(X_test)}")

    class_weights = get_class_weights(y_train)
    print(f"Class weights: {class_weights}")

    # Build model or warm-start from an existing saved model.
    print("\nBuilding model...")
    if IMAGE_MODEL_PATH.exists():
        print(f"Warm-starting from existing model: {IMAGE_MODEL_PATH}")
        model = keras.models.load_model(str(IMAGE_MODEL_PATH))
        model.compile(
            optimizer=keras.optimizers.Adam(learning_rate=LEARNING_RATE),
            loss='sparse_categorical_crossentropy',
            metrics=['accuracy']
        )
    else:
        model = build_model()
    model.summary()

    # Callbacks
    callbacks = [
        EarlyStopping(
            monitor='val_loss',
            patience=5,
            restore_best_weights=True,
            verbose=1
        ),
        ModelCheckpoint(
            str(IMAGE_MODEL_PATH),
            monitor='val_accuracy',
            save_best_only=True,
            verbose=1
        ),
        ReduceLROnPlateau(
            monitor='val_loss',
            factor=0.2,
            patience=3,
            min_lr=1e-7,
            verbose=1
        ),
        TensorBoard(
            log_dir=str(MODELS_DIR / 'logs' / f"image_train_{datetime.now().strftime('%Y%m%d_%H%M%S')}"),
            histogram_freq=1
        )
    ]

    phase1_epochs = max(8, EPOCHS // 2)
    phase2_epochs = EPOCHS

    # Phase 1: Train with frozen base
    print("\n" + "=" * 40)
    print("Phase 1: Training with frozen base model")
    print("=" * 40)

    history1 = model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=phase1_epochs,
        batch_size=BATCH_SIZE,
        callbacks=callbacks,
        class_weight=class_weights,
        verbose=1
    )

    # Phase 2: Fine-tune
    print("\n" + "=" * 40)
    print("Phase 2: Fine-tuning top layers")
    print("=" * 40)

    fine_tune_model(model)

    history2 = model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=phase2_epochs,
        batch_size=BATCH_SIZE,
        callbacks=callbacks,
        class_weight=class_weights,
        verbose=1
    )

    # Evaluate on test set
    print("\n" + "=" * 40)
    print("Evaluating on test set")
    print("=" * 40)

    test_loss, test_accuracy = model.evaluate(X_test, y_test, verbose=1)
    print(f"Test Loss: {test_loss:.4f}")
    print(f"Test Accuracy: {test_accuracy:.4f}")

    # Predictions
    y_pred = model.predict(X_test)
    y_pred_classes = np.argmax(y_pred, axis=1)

    # Classification report
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred_classes, target_names=IMAGE_CLASSES))

    # Save plots
    # Combine histories
    combined_history = {
        'accuracy': history1.history['accuracy'] + history2.history['accuracy'],
        'val_accuracy': history1.history['val_accuracy'] + history2.history['val_accuracy'],
        'loss': history1.history['loss'] + history2.history['loss'],
        'val_loss': history1.history['val_loss'] + history2.history['val_loss']
    }

    class CombinedHistory:
        def __init__(self, h):
            self.history = h

    plot_training_history(
        CombinedHistory(combined_history),
        str(MODELS_DIR / 'image_model_training_history.png')
    )

    plot_confusion_matrix(
        y_test, y_pred_classes, IMAGE_CLASSES,
        str(MODELS_DIR / 'image_model_confusion_matrix.png')
    )

    # Save training metrics
    metrics = {
        'test_loss': float(test_loss),
        'test_accuracy': float(test_accuracy),
        'training_date': datetime.now().isoformat(),
        'epochs_trained': len(combined_history['accuracy']),
        'class_names': IMAGE_CLASSES,
        'classification_report': classification_report(
            y_test, y_pred_classes, target_names=IMAGE_CLASSES, output_dict=True
        )
    }

    with open(MODELS_DIR / 'image_model_metrics.json', 'w') as f:
        json.dump(metrics, f, indent=2)

    print(f"\nModel saved to: {IMAGE_MODEL_PATH}")
    print("Training complete!")

    return model, metrics


if __name__ == "__main__":
    # Set memory growth for GPU
    gpus = tf.config.experimental.list_physical_devices('GPU')
    if gpus:
        try:
            for gpu in gpus:
                tf.config.experimental.set_memory_growth(gpu, True)
        except RuntimeError as e:
            print(e)

    train_image_model()
