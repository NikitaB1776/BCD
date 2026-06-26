"""
Tabular data predictor using Random Forest and XGBoost
Includes demo mode fallback when ML libraries are not available
"""
import numpy as np
import joblib
from pathlib import Path
import sys
import random
import hashlib

# Try to import ML libraries
try:
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.preprocessing import StandardScaler, LabelEncoder
    SKLEARN_AVAILABLE = True
    print("✅ scikit-learn available")
except ImportError:
    print("⚠️ scikit-learn not available. Using DEMO mode for tabular predictions.")
    SKLEARN_AVAILABLE = False

try:
    import xgboost as xgb
    XGBOOST_AVAILABLE = True
    print("✅ XGBoost available")
except ImportError:
    print("⚠️ XGBoost not available.")
    XGBOOST_AVAILABLE = False

sys.path.insert(0, str(Path(__file__).parent.parent))
from config import (
    RF_MODEL_PATH, XGB_MODEL_PATH, SCALER_PATH, LABEL_ENCODER_PATH,
    TABULAR_CLASSES, TABULAR_FEATURES
)

# Import utilities with error handling
try:
    from utils.preprocessing import preprocess_tabular_input
    PREPROCESSING_AVAILABLE = True
    print("✅ preprocessing imported")
except Exception as e:
    import traceback
    traceback.print_exc()
    PREPROCESSING_AVAILABLE = False

try:
    from utils.feature_importance import explain_prediction, get_feature_importance
    FEATURE_IMPORTANCE_AVAILABLE = True
except ImportError:
    print("Warning: Feature importance utilities not available.")
    FEATURE_IMPORTANCE_AVAILABLE = False


class DemoTabularPredictor:
    """
    Demo tabular predictor that works without scikit-learn/XGBoost
    Returns simulated predictions based on input features
    """
    
    def __init__(self):
        self.feature_names = TABULAR_FEATURES
        self._demo_mode = True
        print("🔶 Tabular predictor running in DEMO mode - predictions are simulated")
        print("   Install scikit-learn for real AI predictions: pip install scikit-learn xgboost")
    
    def is_loaded(self) -> bool:
        """Demo mode is always 'loaded'"""
        return True
    
    def predict(self, data: dict, model_type: str = 'ensemble') -> dict:
        """Generate simulated prediction based on input features"""
        # Use feature values to generate consistent prediction
        # Higher values generally indicate higher malignancy risk
        key_features = ['radius_mean', 'area_mean', 'perimeter_mean', 'concavity_mean', 
                       'radius_worst', 'area_worst', 'perimeter_worst', 'concavity_worst']
        
        # Calculate a simple risk score based on key features
        risk_score = 0
        feature_count = 0
        
        for feature in key_features:
            if feature in data and data[feature]:
                value = float(data[feature])
                # Normalize based on typical ranges
                if 'radius' in feature:
                    normalized = value / 30.0  # max radius ~28
                elif 'area' in feature:
                    normalized = value / 2500.0  # max area ~2500
                elif 'perimeter' in feature:
                    normalized = value / 200.0  # max perimeter ~190
                elif 'concavity' in feature:
                    normalized = value / 0.5  # max concavity ~0.43
                else:
                    normalized = value
                
                risk_score += min(normalized, 1.0)
                feature_count += 1
        
        if feature_count > 0:
            risk_score = risk_score / feature_count
        else:
            risk_score = 0.5
        
        # Add some randomness based on data hash for consistency
        data_str = str(sorted(data.items()))
        hash_val = int(hashlib.md5(data_str.encode()).hexdigest()[:8], 16)
        random.seed(hash_val)
        noise = random.uniform(-0.1, 0.1)
        risk_score = max(0.1, min(0.9, risk_score + noise))
        
        # Determine prediction
        if risk_score > 0.5:
            prediction = 'M'
            confidence = 0.5 + (risk_score - 0.5) * 0.8
            benign_prob = 1 - confidence
            malignant_prob = confidence
        else:
            prediction = 'B'
            confidence = 0.5 + (0.5 - risk_score) * 0.8
            benign_prob = confidence
            malignant_prob = 1 - confidence
        
        return {
            'model': 'Demo Ensemble (Simulated)',
            'prediction': prediction,
            'confidence': confidence,
            'class_probabilities': {
                'B': benign_prob,
                'M': malignant_prob
            },
            'demo_mode': True,
            'demo_warning': 'This is a DEMO prediction. Install scikit-learn for real AI analysis.'
        }
    
    def predict_with_explanation(self, data: dict, model_type: str = 'rf') -> dict:
        """Generate simulated prediction with mock explanation"""
        result = self.predict(data, model_type)
        
        # Generate mock feature importance
        top_features = [
            ('radius_worst', 0.15),
            ('perimeter_worst', 0.12),
            ('area_worst', 0.11),
            ('concave points_worst', 0.10),
            ('concavity_mean', 0.09),
            ('radius_mean', 0.08),
            ('perimeter_mean', 0.07),
            ('area_mean', 0.06),
        ]
        
        result['explanation'] = {
            'feature_importance': {f: v for f, v in top_features},
            'top_features': top_features,
            'summary': 'Demo mode: Feature importance not available. Install scikit-learn for real analysis.',
            'visualization': None
        }
        
        return result
    
    def get_feature_importance_report(self) -> dict:
        """Return mock feature importance report"""
        return {
            'demo_mode': True,
            'message': 'Feature importance not available in demo mode. Install scikit-learn.'
        }


class TabularPredictor:
    """
    Tabular data predictor using ensemble of RF and XGBoost
    """

    def __init__(
        self,
        rf_model_path: str = None,
        xgb_model_path: str = None,
        scaler_path: str = None,
        encoder_path: str = None
    ):
        """
        Initialize the tabular predictor

        Args:
            rf_model_path: Path to Random Forest model
            xgb_model_path: Path to XGBoost model
            scaler_path: Path to feature scaler
            encoder_path: Path to label encoder
        """
        self.rf_model_path = rf_model_path or RF_MODEL_PATH
        self.xgb_model_path = xgb_model_path or XGB_MODEL_PATH
        self.scaler_path = scaler_path or SCALER_PATH
        self.encoder_path = encoder_path or LABEL_ENCODER_PATH

        self.rf_model = None
        self.xgb_model = None
        self.scaler = None
        self.label_encoder = None
        self.feature_names = TABULAR_FEATURES

        self._load_models()

    def _load_models(self):
        """Load all models and preprocessors"""
        if not SKLEARN_AVAILABLE:
            print("Warning: scikit-learn not available. Tabular models cannot be loaded.")
            return

        # Load Random Forest
        if Path(self.rf_model_path).exists():
            print(f"Loading Random Forest from {self.rf_model_path}")
            try:
                self.rf_model = joblib.load(self.rf_model_path)
            except Exception as e:
                print(f"Error loading RF model: {e}")
                self.rf_model = None
        else:
            print(f"Warning: RF model not found at {self.rf_model_path}")

        # Load XGBoost
        if Path(self.xgb_model_path).exists():
            print(f"Loading XGBoost from {self.xgb_model_path}")
            try:
                if XGBOOST_AVAILABLE:
                    self.xgb_model = joblib.load(self.xgb_model_path)
                else:
                    print("Warning: XGBoost not available, skipping XGBoost model")
                    self.xgb_model = None
            except Exception as e:
                print(f"Error loading XGBoost model: {e}")
                self.xgb_model = None
        else:
            print(f"Warning: XGBoost model not found at {self.xgb_model_path}")

        # Load scaler
        if Path(self.scaler_path).exists():
            print(f"Loading scaler from {self.scaler_path}")
            try:
                self.scaler = joblib.load(self.scaler_path)
            except Exception as e:
                print(f"Error loading scaler: {e}")
                self.scaler = None
        else:
            print(f"Warning: Scaler not found at {self.scaler_path}")

        # Load label encoder
        if Path(self.encoder_path).exists():
            print(f"Loading label encoder from {self.encoder_path}")
            try:
                self.label_encoder = joblib.load(self.encoder_path)
            except Exception as e:
                print(f"Error loading label encoder: {e}")
                self.label_encoder = None
        else:
            print(f"Warning: Label encoder not found at {self.encoder_path}")

    def is_loaded(self) -> bool:
        """Check if at least one model is loaded"""
        return (self.rf_model is not None or self.xgb_model is not None) and \
               self.scaler is not None

    def _prepare_features(self, data: dict) -> np.ndarray:
        """
        Prepare features from input dictionary

        Args:
            data: Dictionary with feature values

        Returns:
            Preprocessed feature array
        """
        return preprocess_tabular_input(data, self.scaler)

    def predict_rf(self, features: np.ndarray) -> dict:
        """Predict using Random Forest"""
        if self.rf_model is None:
            return None

        prediction = self.rf_model.predict(features)[0]
        probabilities = self.rf_model.predict_proba(features)[0]

        # Decode label
        if self.label_encoder:
            class_name = self.label_encoder.inverse_transform([prediction])[0]
            class_names = self.label_encoder.classes_.tolist()
        else:
            class_name = str(prediction)
            class_names = ['B', 'M']

        return {
            'model': 'Random Forest',
            'prediction': class_name,
            'confidence': float(max(probabilities)),
            'class_probabilities': dict(zip(class_names, probabilities.tolist()))
        }

    def predict_xgb(self, features: np.ndarray) -> dict:
        """Predict using XGBoost"""
        if self.xgb_model is None:
            return None

        prediction = self.xgb_model.predict(features)[0]
        probabilities = self.xgb_model.predict_proba(features)[0]

        # Decode label
        if self.label_encoder:
            class_name = self.label_encoder.inverse_transform([prediction])[0]
            class_names = self.label_encoder.classes_.tolist()
        else:
            class_name = str(prediction)
            class_names = ['B', 'M']

        return {
            'model': 'XGBoost',
            'prediction': class_name,
            'confidence': float(max(probabilities)),
            'class_probabilities': dict(zip(class_names, probabilities.tolist()))
        }

    def predict(self, data: dict, model_type: str = 'ensemble') -> dict:
        """
        Make prediction on tabular data

        Args:
            data: Dictionary with feature values
            model_type: 'rf', 'xgb', or 'ensemble'

        Returns:
            Prediction dictionary
        """
        if not SKLEARN_AVAILABLE:
            return {
                'error': 'scikit-learn not available. Please install scikit-learn to use tabular prediction.',
                'prediction': None,
                'confidence': 0
            }

        if not self.is_loaded():
            return {
                'error': 'Models not loaded',
                'prediction': None,
                'confidence': 0
            }

        # Prepare features
        try:
            features = self._prepare_features(data)
        except Exception as e:
            return {
                'error': f'Feature preparation failed: {e}',
                'prediction': None,
                'confidence': 0
            }

        if model_type == 'rf':
            return self.predict_rf(features)
        elif model_type == 'xgb':
            return self.predict_xgb(features)
        else:
            # Ensemble prediction
            rf_result = self.predict_rf(features)
            xgb_result = self.predict_xgb(features)

            if rf_result is None and xgb_result is None:
                return {'error': 'No models available'}
            elif rf_result is None:
                return xgb_result
            elif xgb_result is None:
                return rf_result

            # Average probabilities
            rf_probs = rf_result['class_probabilities']
            xgb_probs = xgb_result['class_probabilities']

            ensemble_probs = {}
            for class_name in rf_probs.keys():
                ensemble_probs[class_name] = (rf_probs[class_name] + xgb_probs[class_name]) / 2

            # Final prediction
            final_prediction = max(ensemble_probs, key=ensemble_probs.get)
            final_confidence = ensemble_probs[final_prediction]

            return {
                'model': 'Ensemble (RF + XGBoost)',
                'prediction': final_prediction,
                'confidence': final_confidence,
                'class_probabilities': ensemble_probs,
                'individual_predictions': {
                    'random_forest': rf_result,
                    'xgboost': xgb_result
                }
            }

    def predict_with_explanation(self, data: dict, model_type: str = 'rf') -> dict:
        """
        Make prediction with feature importance explanation

        Args:
            data: Feature dictionary
            model_type: Model to explain ('rf' recommended)

        Returns:
            Prediction with explanation
        """
        # Get base prediction
        prediction = self.predict(data, model_type)

        if 'error' in prediction:
            return prediction

        # Get model for explanation
        model = self.rf_model if model_type == 'rf' else self.xgb_model
        if model is None:
            model = self.rf_model or self.xgb_model

        # Get features
        features = self._prepare_features(data)

        # Generate explanation
        explanation = explain_prediction(
            model,
            features,
            self.feature_names,
            prediction['prediction']
        )

        prediction['explanation'] = {
            'feature_importance': explanation['global_importance'],
            'top_features': explanation['top_features'],
            'summary': explanation['summary'],
            'visualization': explanation['visualization']
        }

        return prediction

    def get_feature_importance_report(self) -> dict:
        """Get feature importance from both models"""
        result = {}

        if self.rf_model:
            result['random_forest'] = get_feature_importance(
                self.rf_model, self.feature_names
            )

        if self.xgb_model:
            result['xgboost'] = get_feature_importance(
                self.xgb_model, self.feature_names
            )

        return result


# Singleton instance
_tabular_predictor = None


def get_tabular_predictor():
    """Get or create the tabular predictor singleton.
    Always returns the real TabularPredictor and never falls back to demo mode."""
    global _tabular_predictor
    if _tabular_predictor is None:
        print("Creating tabular predictor instance...")

        _tabular_predictor = TabularPredictor()
        print(f"Tabular predictor created. Loaded: {_tabular_predictor.is_loaded()}")
    return _tabular_predictor
