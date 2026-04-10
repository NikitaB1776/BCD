"""
Image predictor using EfficientNetB0 model
Includes demo mode fallback when TensorFlow is not available
"""
import numpy as np
from pathlib import Path
import sys
import random
import hashlib

# Try to import TensorFlow and related dependencies
try:
    import tensorflow as tf
    from tensorflow import keras
    TF_AVAILABLE = True
    print("✅ TensorFlow available")
except ImportError:
    print("⚠️ TensorFlow not available. Using DEMO mode for image predictions.")
    TF_AVAILABLE = False
    tf = None
    keras = None

sys.path.insert(0, str(Path(__file__).parent.parent))
from config import IMAGE_MODEL_PATH, IMAGE_CLASSES, IMAGE_SIZE

# Import preprocessing and GradCAM with error handling
try:
    from utils.preprocessing import preprocess_image, preprocess_image_from_bytes
    PREPROCESSING_AVAILABLE = True
except ImportError:
    print("Warning: Image preprocessing utilities not available.")
    PREPROCESSING_AVAILABLE = False

try:
    from utils.gradcam import GradCAM
    GRADCAM_AVAILABLE = True
except ImportError:
    print("Warning: GradCAM utilities not available.")
    GRADCAM_AVAILABLE = False


class DemoImagePredictor:
    """
    Demo image predictor that works without TensorFlow
    Returns simulated predictions based on image characteristics
    """
    
    def __init__(self):
        self.classes = IMAGE_CLASSES
        self._demo_mode = True
        print("🔶 Running in DEMO mode - predictions are simulated")
        print("   Install TensorFlow for real AI predictions: pip install tensorflow")
    
    def is_loaded(self) -> bool:
        """Demo mode is always 'loaded'"""
        return True
    
    def predict(self, image_path: str = None, image_bytes: bytes = None) -> dict:
        """Generate simulated prediction based on image hash"""
        # Use image bytes to generate consistent random prediction
        if image_bytes:
            hash_val = int(hashlib.md5(image_bytes[:1000] if len(image_bytes) > 1000 else image_bytes).hexdigest(), 16)
        else:
            hash_val = random.randint(0, 1000000)
        
        random.seed(hash_val)
        
        # Generate probabilities
        probs = [random.random() for _ in range(len(self.classes))]
        total = sum(probs)
        probs = [p / total for p in probs]
        
        predicted_idx = probs.index(max(probs))
        
        return {
            'prediction': self.classes[predicted_idx],
            'confidence': max(probs),
            'class_probabilities': {
                self.classes[i]: probs[i] for i in range(len(self.classes))
            },
            'predicted_class_index': predicted_idx,
            'demo_mode': True,
            'demo_warning': 'This is a DEMO prediction. Install TensorFlow for real AI analysis.'
        }
    
    def predict_with_explanation(self, image_path: str = None, image_bytes: bytes = None) -> dict:
        """Generate simulated prediction with explanation"""
        result = self.predict(image_path, image_bytes)
        result['gradcam'] = {
            'visualization': None,
            'explanation': 'Grad-CAM not available in demo mode. Install TensorFlow for AI visualizations.'
        }
        return result
    
    def get_embeddings(self, image_path: str = None, image_bytes: bytes = None):
        """Return None - embeddings not available in demo mode"""
        return None


class ImagePredictor:
    """
    Image classification predictor using EfficientNetB0
    """

    def __init__(self, model_path: str = None):
        """
        Initialize the image predictor

        Args:
            model_path: Path to the trained model file
        """
        self.model_path = model_path or IMAGE_MODEL_PATH
        self.model = None
        self.classes = IMAGE_CLASSES
        self.gradcam = None

        self._load_model()

    def _load_model(self):
        """Load the trained model"""
        if not TF_AVAILABLE:
            print("Warning: TensorFlow not available. Image model cannot be loaded.")
            self.model = None
            return

        # Convert to absolute path and check existence
        model_path = Path(self.model_path).resolve()
        print(f"Checking for image model at: {model_path}")
        print(f"Model file exists: {model_path.exists()}")
        
        if model_path.exists():
            print(f"Loading image model from {model_path}")
            try:
                self.model = keras.models.load_model(str(model_path))
                print(f"✅ Image model loaded successfully! Model type: {type(self.model)}")
                if GRADCAM_AVAILABLE:
                    try:
                        self.gradcam = GradCAM(self.model)
                        print("✅ Grad-CAM initialized successfully")
                    except ValueError as e:
                        print(f"Warning: Grad-CAM unavailable: {e}")
                        self.gradcam = None
                else:
                    print("Warning: GradCAM not available")
                    self.gradcam = None
            except Exception as e:
                print(f"❌ Error loading model: {e}")
                import traceback
                traceback.print_exc()
                self.model = None
        else:
            print(f"❌ Warning: Model not found at {model_path}")
            print("Please train the model first using training/train_image_model.py")
            self.model = None

    def is_loaded(self) -> bool:
        """Check if model is loaded"""
        return self.model is not None

    def predict(self, image_path: str = None, image_bytes: bytes = None) -> dict:
        """
        Make prediction on an image

        Args:
            image_path: Path to image file
            image_bytes: Image data as bytes

        Returns:
            Prediction dictionary with class, confidence, and probabilities
        """
        if not TF_AVAILABLE:
            return {
                'error': 'TensorFlow not available. Please install TensorFlow to use image prediction.',
                'prediction': None,
                'confidence': 0
            }

        if not self.is_loaded():
            return {
                'error': 'Model not loaded',
                'prediction': None,
                'confidence': 0
            }

        if not PREPROCESSING_AVAILABLE:
            return {
                'error': 'Image preprocessing utilities not available',
                'prediction': None,
                'confidence': 0
            }

        # Preprocess image
        try:
            if image_bytes:
                image = preprocess_image_from_bytes(image_bytes)
            elif image_path:
                image = preprocess_image(image_path)
            else:
                return {'error': 'No image provided'}
        except Exception as e:
            return {'error': f'Image preprocessing failed: {e}'}

        # Add batch dimension
        image_batch = np.expand_dims(image, axis=0)

        # Make prediction
        predictions = self.model.predict(image_batch, verbose=0)
        predicted_class_idx = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class_idx])

        # Get all class probabilities
        class_probabilities = {
            self.classes[i]: float(predictions[0][i])
            for i in range(len(self.classes))
        }

        return {
            'prediction': self.classes[predicted_class_idx],
            'confidence': confidence,
            'class_probabilities': class_probabilities,
            'predicted_class_index': int(predicted_class_idx)
        }

    def predict_with_explanation(
        self,
        image_path: str = None,
        image_bytes: bytes = None
    ) -> dict:
        """
        Make prediction with Grad-CAM explanation

        Args:
            image_path: Path to image file
            image_bytes: Image data as bytes

        Returns:
            Prediction with Grad-CAM visualization
        """
        if not TF_AVAILABLE:
            return {'error': 'TensorFlow not available. Please install TensorFlow to use image prediction.'}

        if not self.is_loaded():
            return {'error': 'Model not loaded'}

        # Get base prediction
        prediction = self.predict(image_path, image_bytes)

        if 'error' in prediction:
            return prediction

        # Generate Grad-CAM explanation
        if not GRADCAM_AVAILABLE or self.gradcam is None:
            prediction['gradcam'] = {
                'visualization': None,
                'explanation': 'Grad-CAM unavailable for this model architecture or not installed'
            }
            return prediction

        try:
            if image_bytes:
                image = preprocess_image_from_bytes(image_bytes)
            else:
                image = preprocess_image(image_path)

            image_batch = np.expand_dims(image, axis=0)

            heatmap, superimposed, base64_img = self.gradcam.visualize(
                image_batch,
                prediction['predicted_class_index']
            )
            prediction['gradcam'] = {
                'visualization': base64_img,
                'explanation': 'Highlighted regions indicate areas that most influenced the model prediction'
            }
        except Exception as e:
            prediction['gradcam'] = {
                'visualization': None,
                'explanation': f'Grad-CAM visualization failed: {e}'
            }

        return prediction

    def get_embeddings(self, image_path: str = None, image_bytes: bytes = None) -> np.ndarray:
        """
        Get feature embeddings from the model (for fusion)

        Args:
            image_path: Path to image file
            image_bytes: Image data as bytes

        Returns:
            Feature embedding array
        """
        if not TF_AVAILABLE or not self.is_loaded() or not PREPROCESSING_AVAILABLE:
            return None

        try:
            # Create embedding model (remove last classification layer)
            embedding_model = keras.Model(
                inputs=self.model.input,
                outputs=self.model.layers[-3].output  # Before final Dense
            )

            # Preprocess image
            if image_bytes:
                image = preprocess_image_from_bytes(image_bytes)
            else:
                image = preprocess_image(image_path)

            image_batch = np.expand_dims(image, axis=0)

            # Get embeddings
            embeddings = embedding_model.predict(image_batch, verbose=0)

            return embeddings[0]
        except Exception as e:
            print(f"Error getting embeddings: {e}")
            return None


# Singleton instance for API use
_image_predictor = None


def get_image_predictor():
    """Get or create the image predictor singleton.
    Always returns the real ImagePredictor and never falls back to demo mode."""
    global _image_predictor
    if _image_predictor is None:
        print("Creating image predictor instance...")

        _image_predictor = ImagePredictor()
        print(f"Image predictor created. Loaded: {_image_predictor.is_loaded()}")
    return _image_predictor
