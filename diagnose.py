"""
Diagnostic script to check AI service dependencies and model loading
"""
import sys
from pathlib import Path

print("=" * 70)
print("AI SERVICE DIAGNOSTIC CHECK")
print("=" * 70)

# Check Python version
print(f"\n1. Python Version: {sys.version}")

# Check TensorFlow
print("\n2. Checking TensorFlow...")
try:
    import tensorflow as tf
    from tensorflow import keras
    print(f"   ✅ TensorFlow installed: {tf.__version__}")
    print(f"   ✅ Keras available: {keras.__version__}")
except ImportError as e:
    print(f"   ❌ TensorFlow NOT installed: {e}")
    print("   Install with: pip install tensorflow")

# Check other ML libraries
print("\n3. Checking ML Libraries...")
try:
    import sklearn
    print(f"   ✅ scikit-learn: {sklearn.__version__}")
except ImportError:
    print("   ❌ scikit-learn NOT installed")

try:
    import xgboost
    print(f"   ✅ XGBoost: {xgboost.__version__}")
except ImportError:
    print("   ❌ XGBoost NOT installed")

try:
    import cv2
    print(f"   ✅ OpenCV: {cv2.__version__}")
except ImportError:
    print("   ❌ OpenCV NOT installed")

# Check if model files exist
print("\n4. Checking Model Files...")
models_dir = Path(__file__).parent / "ai-service" / "models" / "saved"
print(f"   Models directory: {models_dir}")

model_files = {
    "Image Model": models_dir / "efficientnet_breast_cancer.keras",
    "RF Model": models_dir / "random_forest_model.pkl",
    "XGB Model": models_dir / "xgboost_model.pkl",
    "Scaler": models_dir / "feature_scaler.pkl",
    "Label Encoder": models_dir / "label_encoder.pkl"
}

for name, path in model_files.items():
    if path.exists():
        size_mb = path.stat().st_size / (1024 * 1024)
        print(f"   ✅ {name}: {path.name} ({size_mb:.2f} MB)")
    else:
        print(f"   ❌ {name}: NOT FOUND at {path}")

# Try to import and load models
print("\n5. Testing Model Loading...")
sys.path.insert(0, str(Path(__file__).parent / "ai-service"))

try:
    from models.image_predictor import get_image_predictor
    print("   Attempting to load image predictor...")
    predictor = get_image_predictor()
    if predictor.is_loaded():
        print(f"   ✅ Image model loaded successfully!")
        print(f"      Classes: {predictor.classes}")
    else:
        print(f"   ❌ Image model FAILED to load")
        print(f"      Check the console output above for error details")
except Exception as e:
    print(f"   ❌ Error loading image predictor: {e}")
    import traceback
    traceback.print_exc()

try:
    from models.tabular_predictor import get_tabular_predictor
    print("   Attempting to load tabular predictor...")
    predictor = get_tabular_predictor()
    if predictor.is_loaded():
        print(f"   ✅ Tabular models loaded successfully!")
    else:
        print(f"   ❌ Tabular models FAILED to load")
except Exception as e:
    print(f"   ❌ Error loading tabular predictor: {e}")
    import traceback
    traceback.print_exc()

print("\n" + "=" * 70)
print("RECOMMENDATIONS")
print("=" * 70)

# Check requirements
print("\nInstalling missing dependencies:")
print("pip install tensorflow scikit-learn xgboost opencv-python matplotlib")
print("\nOr use the requirements file:")
print("pip install -r ai-service/requirements.txt")

print("\n" + "=" * 70)
