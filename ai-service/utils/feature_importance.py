"""
Feature importance utilities for tabular model explainability
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
import matplotlib.pyplot as plt
import io
import base64
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent.parent))
from config import TABULAR_FEATURES


def get_feature_importance(model, feature_names: list = None) -> dict:
    """
    Extract feature importance from a trained model

    Args:
        model: Trained model (RandomForest or XGBoost)
        feature_names: List of feature names

    Returns:
        Dictionary with feature importance values
    """
    if feature_names is None:
        feature_names = TABULAR_FEATURES

    # Get importances based on model type
    if hasattr(model, 'feature_importances_'):
        importances = model.feature_importances_
    else:
        raise ValueError("Model does not have feature_importances_ attribute")

    # Create importance dictionary
    importance_dict = dict(zip(feature_names, importances.tolist()))

    # Sort by importance
    sorted_importance = dict(
        sorted(importance_dict.items(), key=lambda x: x[1], reverse=True)
    )

    return sorted_importance


def plot_feature_importance(
    importance_dict: dict,
    top_n: int = 15,
    save_path: str = None
) -> str:
    """
    Create and optionally save a feature importance plot

    Args:
        importance_dict: Dictionary of feature importances
        top_n: Number of top features to show
        save_path: Path to save the plot

    Returns:
        Base64 encoded image string
    """
    # Get top N features
    features = list(importance_dict.keys())[:top_n]
    importances = list(importance_dict.values())[:top_n]

    # Create plot
    fig, ax = plt.subplots(figsize=(10, 8))

    # Horizontal bar chart
    y_pos = np.arange(len(features))
    ax.barh(y_pos, importances, align='center', color='#3498db', edgecolor='#2980b9')
    ax.set_yticks(y_pos)
    ax.set_yticklabels(features)
    ax.invert_yaxis()  # Top feature at top
    ax.set_xlabel('Feature Importance')
    ax.set_title(f'Top {top_n} Important Features for Breast Cancer Prediction')

    # Add value labels
    for i, (feature, importance) in enumerate(zip(features, importances)):
        ax.text(importance + 0.01, i, f'{importance:.4f}', va='center', fontsize=9)

    plt.tight_layout()

    # Save to buffer
    buffer = io.BytesIO()
    plt.savefig(buffer, format='png', dpi=150, bbox_inches='tight')
    buffer.seek(0)
    base64_image = base64.b64encode(buffer.read()).decode('utf-8')
    plt.close()

    # Save to file if path provided
    if save_path:
        fig, ax = plt.subplots(figsize=(10, 8))
        y_pos = np.arange(len(features))
        ax.barh(y_pos, importances, align='center', color='#3498db', edgecolor='#2980b9')
        ax.set_yticks(y_pos)
        ax.set_yticklabels(features)
        ax.invert_yaxis()
        ax.set_xlabel('Feature Importance')
        ax.set_title(f'Top {top_n} Important Features for Breast Cancer Prediction')
        for i, (feature, importance) in enumerate(zip(features, importances)):
            ax.text(importance + 0.01, i, f'{importance:.4f}', va='center', fontsize=9)
        plt.tight_layout()
        plt.savefig(save_path, dpi=150, bbox_inches='tight')
        plt.close()

    return base64_image


def explain_prediction(
    model,
    input_features: np.ndarray,
    feature_names: list = None,
    prediction: str = None
) -> dict:
    """
    Generate explanation for a single prediction

    Args:
        model: Trained model
        input_features: Input feature values (1, n_features)
        feature_names: List of feature names
        prediction: The model's prediction

    Returns:
        Explanation dictionary
    """
    if feature_names is None:
        feature_names = TABULAR_FEATURES

    # Get global feature importance
    global_importance = get_feature_importance(model, feature_names)

    # Get feature values for this prediction
    feature_values = input_features.flatten()

    # Create explanation
    feature_contributions = []
    for i, (name, importance) in enumerate(global_importance.items()):
        idx = feature_names.index(name) if name in feature_names else i
        if idx < len(feature_values):
            value = feature_values[idx]
            feature_contributions.append({
                'feature': name,
                'value': float(value),
                'importance': float(importance),
                'contribution': 'high' if importance > 0.05 else 'medium' if importance > 0.02 else 'low'
            })

    # Top contributing features
    top_features = feature_contributions[:5]

    explanation = {
        'global_importance': global_importance,
        'feature_contributions': feature_contributions[:10],
        'top_features': top_features,
        'summary': f"The prediction is primarily influenced by: {', '.join([f['feature'] for f in top_features[:3]])}",
        'visualization': plot_feature_importance(global_importance)
    }

    return explanation


def get_decision_path_explanation(
    model,
    input_features: np.ndarray,
    feature_names: list = None
) -> dict:
    """
    Get decision path explanation for Random Forest

    Args:
        model: Trained RandomForest model
        input_features: Input features
        feature_names: Feature names

    Returns:
        Decision path explanation
    """
    if feature_names is None:
        feature_names = TABULAR_FEATURES

    if not isinstance(model, RandomForestClassifier):
        return {'message': 'Decision path only available for Random Forest'}

    # Get decision path
    node_indicator = model.decision_path(input_features)
    leaf_ids = model.apply(input_features)

    # Analyze which features were used
    feature_usage = {}
    for tree_idx, tree in enumerate(model.estimators_):
        node_indices = node_indicator[0].indices
        tree_features = tree.tree_.feature

        for node_id in node_indices:
            if node_id < len(tree_features):
                feature_idx = tree_features[node_id]
                if feature_idx >= 0 and feature_idx < len(feature_names):
                    feature_name = feature_names[feature_idx]
                    feature_usage[feature_name] = feature_usage.get(feature_name, 0) + 1

    # Sort by usage
    sorted_usage = dict(sorted(feature_usage.items(), key=lambda x: x[1], reverse=True))

    return {
        'features_used': sorted_usage,
        'num_trees': len(model.estimators_),
        'summary': f"Most frequently used features in decision: {list(sorted_usage.keys())[:3]}"
    }
