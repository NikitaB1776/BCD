"""
Multimodal fusion predictor combining image and tabular models
Implements early fusion, late fusion, and ensemble strategies
"""
import numpy as np
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent.parent))
from config import IMAGE_WEIGHT, TABULAR_WEIGHT, IMAGE_CLASSES
from models.image_predictor import ImagePredictor, get_image_predictor
from models.tabular_predictor import TabularPredictor, get_tabular_predictor


class FusionPredictor:
    """
    Multimodal fusion predictor combining image and tabular predictions
    """

    def __init__(
        self,
        image_predictor: ImagePredictor = None,
        tabular_predictor: TabularPredictor = None,
        image_weight: float = IMAGE_WEIGHT,
        tabular_weight: float = TABULAR_WEIGHT
    ):
        """
        Initialize fusion predictor

        Args:
            image_predictor: Image prediction model
            tabular_predictor: Tabular prediction model
            image_weight: Weight for image predictions in late fusion
            tabular_weight: Weight for tabular predictions in late fusion
        """
        self.image_predictor = image_predictor or get_image_predictor()
        self.tabular_predictor = tabular_predictor or get_tabular_predictor()
        self.image_weight = image_weight
        self.tabular_weight = tabular_weight

        # Normalize weights
        total_weight = self.image_weight + self.tabular_weight
        self.image_weight /= total_weight
        self.tabular_weight /= total_weight

        # Mapping between image classes and tabular classes
        # Image: benign, malignant, normal
        # Tabular: B (benign), M (malignant)
        self.class_mapping = {
            'benign': 'B',
            'malignant': 'M',
            'normal': 'B',  # Normal considered as benign
            'B': 'benign',
            'M': 'malignant'
        }

    def is_loaded(self) -> bool:
        """Check if both predictors are loaded"""
        return self.image_predictor.is_loaded() or self.tabular_predictor.is_loaded()

    def _map_image_to_binary(self, image_probs: dict) -> dict:
        """
        Map 3-class image probabilities to binary classification

        Args:
            image_probs: Dictionary with benign/malignant/normal probabilities

        Returns:
            Dictionary with B/M probabilities
        """
        # Combine benign and normal as "B", malignant as "M"
        b_prob = image_probs.get('benign', 0) + image_probs.get('normal', 0)
        m_prob = image_probs.get('malignant', 0)

        # Normalize
        total = b_prob + m_prob
        if total > 0:
            b_prob /= total
            m_prob /= total

        return {'B': b_prob, 'M': m_prob}

    def late_fusion(
        self,
        image_path: str = None,
        image_bytes: bytes = None,
        tabular_data: dict = None
    ) -> dict:
        """
        Late fusion: Weighted average of prediction probabilities

        Args:
            image_path: Path to image file
            image_bytes: Image data as bytes
            tabular_data: Dictionary of tabular features

        Returns:
            Fused prediction result
        """
        result = {
            'fusion_type': 'late_fusion',
            'image_prediction': None,
            'tabular_prediction': None,
            'fused_prediction': None,
            'weights': {
                'image': self.image_weight,
                'tabular': self.tabular_weight
            }
        }

        # Get image prediction
        image_result = None
        if (image_path or image_bytes) and self.image_predictor.is_loaded():
            image_result = self.image_predictor.predict(
                image_path=image_path,
                image_bytes=image_bytes
            )
            result['image_prediction'] = image_result

        # Get tabular prediction
        tabular_result = None
        if tabular_data and self.tabular_predictor.is_loaded():
            tabular_result = self.tabular_predictor.predict(tabular_data)
            result['tabular_prediction'] = tabular_result

        # Perform fusion
        if image_result and tabular_result and 'error' not in image_result and 'error' not in tabular_result:
            # Map image probabilities to binary
            image_binary_probs = self._map_image_to_binary(
                image_result['class_probabilities']
            )
            tabular_probs = tabular_result['class_probabilities']

            # Weighted average
            fused_probs = {}
            for class_name in ['B', 'M']:
                img_prob = image_binary_probs.get(class_name, 0)
                tab_prob = tabular_probs.get(class_name, 0)
                fused_probs[class_name] = (
                    self.image_weight * img_prob +
                    self.tabular_weight * tab_prob
                )

            # Final prediction
            fused_prediction = max(fused_probs, key=fused_probs.get)
            fused_confidence = fused_probs[fused_prediction]

            # Map back to descriptive names
            prediction_full = 'Benign' if fused_prediction == 'B' else 'Malignant'

            result['fused_prediction'] = {
                'prediction': prediction_full,
                'prediction_code': fused_prediction,
                'confidence': fused_confidence,
                'class_probabilities': fused_probs,
                'image_confidence': image_result['confidence'],
                'tabular_confidence': tabular_result['confidence']
            }

        elif image_result and 'error' not in image_result:
            # Only image available
            pred = image_result['prediction']
            prediction_full = 'Benign' if pred in ['benign', 'normal'] else 'Malignant'
            result['fused_prediction'] = {
                'prediction': prediction_full,
                'confidence': image_result['confidence'],
                'source': 'image_only',
                'image_confidence': image_result['confidence'],
                'tabular_confidence': 0
            }

        elif tabular_result and 'error' not in tabular_result:
            # Only tabular available
            pred = tabular_result['prediction']
            prediction_full = 'Benign' if pred == 'B' else 'Malignant'
            result['fused_prediction'] = {
                'prediction': prediction_full,
                'confidence': tabular_result['confidence'],
                'source': 'tabular_only',
                'image_confidence': 0,
                'tabular_confidence': tabular_result['confidence']
            }

        else:
            result['error'] = 'No valid predictions available'

        return result

    def ensemble_voting(
        self,
        image_path: str = None,
        image_bytes: bytes = None,
        tabular_data: dict = None
    ) -> dict:
        """
        Ensemble: Majority voting across all models

        Args:
            image_path: Path to image
            image_bytes: Image bytes
            tabular_data: Tabular features

        Returns:
            Ensemble prediction result
        """
        votes = []
        confidences = []
        predictions_detail = []

        # Image model vote
        if (image_path or image_bytes) and self.image_predictor.is_loaded():
            image_result = self.image_predictor.predict(
                image_path=image_path,
                image_bytes=image_bytes
            )
            if 'error' not in image_result:
                pred = image_result['prediction']
                vote = 'B' if pred in ['benign', 'normal'] else 'M'
                votes.append(vote)
                confidences.append(image_result['confidence'])
                predictions_detail.append({
                    'model': 'EfficientNetB0 (Image)',
                    'prediction': vote,
                    'confidence': image_result['confidence']
                })

        # Tabular model votes (RF and XGBoost separately)
        if tabular_data and self.tabular_predictor.is_loaded():
            features = self.tabular_predictor._prepare_features(tabular_data)

            # Random Forest vote
            rf_result = self.tabular_predictor.predict_rf(features)
            if rf_result:
                votes.append(rf_result['prediction'])
                confidences.append(rf_result['confidence'])
                predictions_detail.append({
                    'model': 'Random Forest (Tabular)',
                    'prediction': rf_result['prediction'],
                    'confidence': rf_result['confidence']
                })

            # XGBoost vote
            xgb_result = self.tabular_predictor.predict_xgb(features)
            if xgb_result:
                votes.append(xgb_result['prediction'])
                confidences.append(xgb_result['confidence'])
                predictions_detail.append({
                    'model': 'XGBoost (Tabular)',
                    'prediction': xgb_result['prediction'],
                    'confidence': xgb_result['confidence']
                })

        if not votes:
            return {'error': 'No models available for prediction'}

        # Count votes
        b_votes = votes.count('B')
        m_votes = votes.count('M')

        # Majority vote
        if b_votes > m_votes:
            final_prediction = 'B'
            prediction_full = 'Benign'
        elif m_votes > b_votes:
            final_prediction = 'M'
            prediction_full = 'Malignant'
        else:
            # Tie: use confidence-weighted decision
            b_conf = sum(c for v, c in zip(votes, confidences) if v == 'B')
            m_conf = sum(c for v, c in zip(votes, confidences) if v == 'M')
            final_prediction = 'B' if b_conf >= m_conf else 'M'
            prediction_full = 'Benign' if final_prediction == 'B' else 'Malignant'

        # Average confidence for winning class
        winning_confidences = [c for v, c in zip(votes, confidences) if v == final_prediction]
        avg_confidence = sum(winning_confidences) / len(winning_confidences) if winning_confidences else 0

        return {
            'fusion_type': 'ensemble_voting',
            'prediction': prediction_full,
            'prediction_code': final_prediction,
            'confidence': avg_confidence,
            'votes': {
                'benign': b_votes,
                'malignant': m_votes
            },
            'model_predictions': predictions_detail,
            'total_models': len(votes)
        }

    def predict(
        self,
        image_path: str = None,
        image_bytes: bytes = None,
        tabular_data: dict = None,
        fusion_type: str = 'late',
        include_explanation: bool = False
    ) -> dict:
        """
        Main prediction method with configurable fusion strategy

        Args:
            image_path: Path to image
            image_bytes: Image bytes
            tabular_data: Tabular features
            fusion_type: 'late', 'ensemble', or 'both'
            include_explanation: Include Grad-CAM and feature importance

        Returns:
            Comprehensive prediction result
        """
        result = {
            'status': 'success',
            'has_image': image_path is not None or image_bytes is not None,
            'has_tabular': tabular_data is not None
        }

        # Perform fusion based on type
        if fusion_type == 'late':
            fusion_result = self.late_fusion(image_path, image_bytes, tabular_data)
        elif fusion_type == 'ensemble':
            fusion_result = self.ensemble_voting(image_path, image_bytes, tabular_data)
        else:  # both
            late_result = self.late_fusion(image_path, image_bytes, tabular_data)
            ensemble_result = self.ensemble_voting(image_path, image_bytes, tabular_data)

            # Use ensemble as primary, include late fusion details
            fusion_result = {
                'primary': ensemble_result,
                'late_fusion': late_result.get('fused_prediction'),
                'ensemble': ensemble_result
            }

        result['prediction'] = fusion_result

        # Add explanations if requested
        if include_explanation:
            explanations = {}

            # Grad-CAM for image
            if (image_path or image_bytes) and self.image_predictor.is_loaded():
                img_explanation = self.image_predictor.predict_with_explanation(
                    image_path=image_path,
                    image_bytes=image_bytes
                )
                if 'gradcam' in img_explanation:
                    explanations['image_gradcam'] = img_explanation['gradcam']

            # Feature importance for tabular
            if tabular_data and self.tabular_predictor.is_loaded():
                tab_explanation = self.tabular_predictor.predict_with_explanation(tabular_data)
                if 'explanation' in tab_explanation:
                    explanations['tabular_importance'] = tab_explanation['explanation']

            result['explanations'] = explanations

        return result


# Singleton instance
_fusion_predictor = None


def get_fusion_predictor() -> FusionPredictor:
    """Get or create the fusion predictor singleton"""
    global _fusion_predictor
    if _fusion_predictor is None:
        _fusion_predictor = FusionPredictor()
    return _fusion_predictor
