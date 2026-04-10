#!/usr/bin/env python3
"""
Create a demo image model for immediate functionality
This creates a lightweight EfficientNetB0 model without requiring the full dataset
"""

import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from tensorflow.keras.applications import EfficientNetB0
import numpy as np
from pathlib import Path
import sys

# Add current directory to path
sys.path.insert(0, str(Path(__file__).parent))
from config import IMAGE_SIZE, NUM_IMAGE_CLASSES, IMAGE_CLASSES, IMAGE_MODEL_PATH, MODELS_DIR

def create_demo_model():
    """
    Create a demo EfficientNetB0 model with random weights
    This allows the system to work immediately without requiring training data
    """
    print("Creating demo EfficientNetB0 model...")

    # Ensure models directory exists
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    # Build model architecture (same as training script)
    base_model = EfficientNetB0(
        weights='imagenet',  # Use pre-trained weights as base
        include_top=False,
        input_shape=(*IMAGE_SIZE, 3)
    )

    # Freeze base model
    base_model.trainable = False

    # Build complete model
    inputs = keras.Input(shape=(*IMAGE_SIZE, 3))

    # Base model
    x = base_model(inputs, training=False)

    # Classification head
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.3)(x)
    x = layers.Dense(256, activation='relu')(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.3)(x)
    outputs = layers.Dense(NUM_IMAGE_CLASSES, activation='softmax')(x)

    model = keras.Model(inputs, outputs)

    # Compile model
    model.compile(
        optimizer='adam',
        loss='sparse_categorical_crossentropy',
        metrics=['accuracy']
    )

    # Create some dummy training data to initialize the model properly
    print("Initializing model with dummy data...")
    dummy_images = np.random.randn(10, *IMAGE_SIZE, 3).astype(np.float32)
    dummy_labels = np.random.randint(0, NUM_IMAGE_CLASSES, 10)

    # Train for 1 epoch to initialize weights properly
    model.fit(dummy_images, dummy_labels, epochs=1, verbose=0)

    # Save the model
    print(f"Saving demo model to {IMAGE_MODEL_PATH}")
    model.save(IMAGE_MODEL_PATH)

    # Test the model with sample prediction
    print("Testing model with sample prediction...")
    test_image = np.random.randn(1, *IMAGE_SIZE, 3).astype(np.float32)
    prediction = model.predict(test_image, verbose=0)
    predicted_class = np.argmax(prediction[0])
    confidence = float(prediction[0][predicted_class])

    print(f"Sample prediction: {IMAGE_CLASSES[predicted_class]} (confidence: {confidence:.3f})")
    print("Demo model created successfully!")

    return model

def verify_model():
    """Verify the created model can be loaded and used"""
    print("\nVerifying model...")
    try:
        model = keras.models.load_model(IMAGE_MODEL_PATH)

        # Test prediction
        test_image = np.random.randn(1, *IMAGE_SIZE, 3).astype(np.float32)
        prediction = model.predict(test_image, verbose=0)

        print(f"Model loaded successfully!")
        print(f"Model input shape: {model.input_shape}")
        print(f"Model output shape: {model.output_shape}")
        print(f"Number of parameters: {model.count_params():,}")

        return True
    except Exception as e:
        print(f"Error verifying model: {e}")
        return False

if __name__ == "__main__":
    try:
        # Check if TensorFlow is available
        print(f"TensorFlow version: {tf.__version__}")
        print(f"Available GPUs: {len(tf.config.list_physical_devices('GPU'))}")

        # Create demo model
        model = create_demo_model()

        # Verify model
        verify_model()

        print("\n" + "="*50)
        print("🎉 Demo model setup complete!")
        print("The image prediction functionality should now work.")
        print("Note: This is a demo model for development purposes.")
        print("For production, train with real breast cancer ultrasound data.")
        print("="*50)

    except ImportError as e:
        print(f"Error: TensorFlow not available: {e}")
        print("Please install TensorFlow to create the demo model.")
        sys.exit(1)
    except Exception as e:
        print(f"Error creating demo model: {e}")
        sys.exit(1)