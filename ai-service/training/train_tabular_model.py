"""
Training script for tabular classification models (Random Forest & XGBoost)
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from sklearn.metrics import (
    classification_report, confusion_matrix, accuracy_score,
    precision_score, recall_score, f1_score, roc_auc_score
)
import xgboost as xgb
import matplotlib.pyplot as plt
import seaborn as sns
import joblib
from pathlib import Path
import sys
import json
from datetime import datetime

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))
from config import (
    TABULAR_CLASSES, TABULAR_FEATURES, RANDOM_STATE,
    RF_MODEL_PATH, XGB_MODEL_PATH, SCALER_PATH, LABEL_ENCODER_PATH, MODELS_DIR
)
from utils.preprocessing import (
    load_tabular_dataset, preprocess_tabular_data,
    encode_tabular_labels, split_tabular_dataset
)
from utils.feature_importance import get_feature_importance, plot_feature_importance


def train_random_forest(X_train, y_train, X_val, y_val) -> RandomForestClassifier:
    """
    Train Random Forest classifier

    Args:
        X_train, y_train: Training data
        X_val, y_val: Validation data

    Returns:
        Trained model
    """
    print("\nTraining Random Forest...")

    model = RandomForestClassifier(
        n_estimators=200,
        max_depth=15,
        min_samples_split=5,
        min_samples_leaf=2,
        max_features='sqrt',
        random_state=RANDOM_STATE,
        n_jobs=-1,
        class_weight='balanced'
    )

    model.fit(X_train, y_train)

    # Validation metrics
    val_pred = model.predict(X_val)
    val_accuracy = accuracy_score(y_val, val_pred)
    print(f"Validation Accuracy: {val_accuracy:.4f}")

    return model


def train_xgboost(X_train, y_train, X_val, y_val) -> xgb.XGBClassifier:
    """
    Train XGBoost classifier

    Args:
        X_train, y_train: Training data
        X_val, y_val: Validation data

    Returns:
        Trained model
    """
    print("\nTraining XGBoost...")

    model = xgb.XGBClassifier(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.1,
        subsample=0.8,
        colsample_bytree=0.8,
        random_state=RANDOM_STATE,
        use_label_encoder=False,
        eval_metric='logloss'
    )

    model.fit(
        X_train, y_train,
        eval_set=[(X_val, y_val)],
        verbose=False
    )

    # Validation metrics
    val_pred = model.predict(X_val)
    val_accuracy = accuracy_score(y_val, val_pred)
    print(f"Validation Accuracy: {val_accuracy:.4f}")

    return model


def evaluate_model(model, X_test, y_test, model_name: str, class_names: list) -> dict:
    """
    Evaluate model on test set

    Args:
        model: Trained model
        X_test, y_test: Test data
        model_name: Name for display
        class_names: List of class names

    Returns:
        Dictionary of metrics
    """
    print(f"\n{model_name} Test Evaluation:")
    print("-" * 40)

    # Predictions
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1] if hasattr(model, 'predict_proba') else None

    # Metrics
    accuracy = accuracy_score(y_test, y_pred)
    precision = precision_score(y_test, y_pred, average='weighted')
    recall = recall_score(y_test, y_pred, average='weighted')
    f1 = f1_score(y_test, y_pred, average='weighted')

    print(f"Accuracy:  {accuracy:.4f}")
    print(f"Precision: {precision:.4f}")
    print(f"Recall:    {recall:.4f}")
    print(f"F1 Score:  {f1:.4f}")

    if y_prob is not None:
        auc = roc_auc_score(y_test, y_prob)
        print(f"AUC-ROC:   {auc:.4f}")
    else:
        auc = None

    # Classification report
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=class_names))

    metrics = {
        'accuracy': float(accuracy),
        'precision': float(precision),
        'recall': float(recall),
        'f1_score': float(f1),
        'auc_roc': float(auc) if auc else None,
        'classification_report': classification_report(
            y_test, y_pred, target_names=class_names, output_dict=True
        )
    }

    return metrics, y_pred


def plot_tabular_confusion_matrix(y_true, y_pred, class_names, model_name, save_path):
    """Plot confusion matrix for tabular model"""
    cm = confusion_matrix(y_true, y_pred)
    plt.figure(figsize=(8, 6))
    sns.heatmap(
        cm, annot=True, fmt='d', cmap='Greens',
        xticklabels=class_names, yticklabels=class_names
    )
    plt.title(f'Confusion Matrix - {model_name}')
    plt.xlabel('Predicted')
    plt.ylabel('Actual')
    plt.tight_layout()
    plt.savefig(save_path, dpi=150, bbox_inches='tight')
    plt.close()
    print(f"Confusion matrix saved to {save_path}")


def train_tabular_models():
    """Main training function"""
    print("=" * 60)
    print("Training Tabular Classification Models")
    print("=" * 60)

    # Create models directory
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    # Load dataset
    print("\nLoading tabular dataset...")
    X, y, feature_names = load_tabular_dataset()
    print(f"Loaded {len(X)} samples with {len(feature_names)} features")
    print(f"Class distribution: {dict(zip(*np.unique(y, return_counts=True)))}")

    # Encode labels
    y_encoded, label_encoder = encode_tabular_labels(y, fit=True)
    class_names = label_encoder.classes_.tolist()
    print(f"Classes: {class_names}")

    # Preprocess features
    X_scaled, scaler = preprocess_tabular_data(X, fit=True)

    # Split dataset
    print("\nSplitting dataset...")
    X_train, X_val, X_test, y_train, y_val, y_test = split_tabular_dataset(X_scaled, y_encoded)
    print(f"Train: {len(X_train)}, Val: {len(X_val)}, Test: {len(X_test)}")

    # Train models
    print("\n" + "=" * 40)
    print("Training Models")
    print("=" * 40)

    rf_model = train_random_forest(X_train, y_train, X_val, y_val)
    xgb_model = train_xgboost(X_train, y_train, X_val, y_val)

    # Evaluate models
    print("\n" + "=" * 40)
    print("Evaluating Models on Test Set")
    print("=" * 40)

    rf_metrics, rf_pred = evaluate_model(rf_model, X_test, y_test, "Random Forest", class_names)
    xgb_metrics, xgb_pred = evaluate_model(xgb_model, X_test, y_test, "XGBoost", class_names)

    # Feature importance
    print("\n" + "=" * 40)
    print("Feature Importance Analysis")
    print("=" * 40)

    rf_importance = get_feature_importance(rf_model, feature_names)
    xgb_importance = get_feature_importance(xgb_model, feature_names)

    print("\nRandom Forest Top 10 Features:")
    for i, (feature, importance) in enumerate(list(rf_importance.items())[:10]):
        print(f"  {i+1}. {feature}: {importance:.4f}")

    print("\nXGBoost Top 10 Features:")
    for i, (feature, importance) in enumerate(list(xgb_importance.items())[:10]):
        print(f"  {i+1}. {feature}: {importance:.4f}")

    # Save plots
    plot_tabular_confusion_matrix(
        y_test, rf_pred, class_names, "Random Forest",
        str(MODELS_DIR / 'rf_confusion_matrix.png')
    )
    plot_tabular_confusion_matrix(
        y_test, xgb_pred, class_names, "XGBoost",
        str(MODELS_DIR / 'xgb_confusion_matrix.png')
    )
    plot_feature_importance(
        rf_importance, top_n=15,
        save_path=str(MODELS_DIR / 'rf_feature_importance.png')
    )
    plot_feature_importance(
        xgb_importance, top_n=15,
        save_path=str(MODELS_DIR / 'xgb_feature_importance.png')
    )

    # Save models and preprocessors
    print("\n" + "=" * 40)
    print("Saving Models")
    print("=" * 40)

    joblib.dump(rf_model, RF_MODEL_PATH)
    joblib.dump(xgb_model, XGB_MODEL_PATH)
    joblib.dump(scaler, SCALER_PATH)
    joblib.dump(label_encoder, LABEL_ENCODER_PATH)

    print(f"Random Forest model saved to: {RF_MODEL_PATH}")
    print(f"XGBoost model saved to: {XGB_MODEL_PATH}")
    print(f"Scaler saved to: {SCALER_PATH}")
    print(f"Label encoder saved to: {LABEL_ENCODER_PATH}")

    # Save metrics
    all_metrics = {
        'random_forest': rf_metrics,
        'xgboost': xgb_metrics,
        'feature_names': feature_names,
        'class_names': class_names,
        'rf_feature_importance': rf_importance,
        'xgb_feature_importance': xgb_importance,
        'training_date': datetime.now().isoformat()
    }

    with open(MODELS_DIR / 'tabular_model_metrics.json', 'w') as f:
        json.dump(all_metrics, f, indent=2)

    print("\nTraining complete!")

    # Compare models
    print("\n" + "=" * 40)
    print("Model Comparison")
    print("=" * 40)
    print(f"{'Metric':<15} {'Random Forest':<15} {'XGBoost':<15}")
    print("-" * 45)
    print(f"{'Accuracy':<15} {rf_metrics['accuracy']:<15.4f} {xgb_metrics['accuracy']:<15.4f}")
    print(f"{'Precision':<15} {rf_metrics['precision']:<15.4f} {xgb_metrics['precision']:<15.4f}")
    print(f"{'Recall':<15} {rf_metrics['recall']:<15.4f} {xgb_metrics['recall']:<15.4f}")
    print(f"{'F1 Score':<15} {rf_metrics['f1_score']:<15.4f} {xgb_metrics['f1_score']:<15.4f}")

    return rf_model, xgb_model, scaler, label_encoder, all_metrics


if __name__ == "__main__":
    train_tabular_models()
