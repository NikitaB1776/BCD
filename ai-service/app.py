"""
FastAPI Application for Breast Cancer Detection AI Service
Provides endpoints for image, tabular, and multimodal prediction
"""
from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
import uvicorn
import json
from pathlib import Path
import sys

# Add current directory to path
sys.path.insert(0, str(Path(__file__).parent))

from config import API_HOST, API_PORT, TABULAR_FEATURES
from models.image_predictor import get_image_predictor
from models.tabular_predictor import get_tabular_predictor
from models.fusion_predictor import get_fusion_predictor

# Initialize models at module level
print("Pre-loading models...")
_image_model = get_image_predictor()
_tabular_model = get_tabular_predictor()
print(f"Pre-loaded models - Image: {_image_model.is_loaded()}, Tabular: {_tabular_model.is_loaded()}")

# Initialize FastAPI app
app = FastAPI(
    title="Breast Cancer Detection AI Service",
    description="Multimodal AI for breast cancer prediction using ultrasound images and clinical data",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Pydantic models for request/response
class TabularInput(BaseModel):
    """Tabular data input for prediction"""
    radius_mean: float = Field(..., description="Mean radius")
    texture_mean: float = Field(..., description="Mean texture")
    perimeter_mean: float = Field(..., description="Mean perimeter")
    area_mean: float = Field(..., description="Mean area")
    smoothness_mean: float = Field(default=0.1, description="Mean smoothness")
    compactness_mean: float = Field(default=0.1, description="Mean compactness")
    concavity_mean: float = Field(default=0.1, description="Mean concavity")
    concave_points_mean: float = Field(default=0.05, alias="concave points_mean")
    symmetry_mean: float = Field(default=0.2, description="Mean symmetry")
    fractal_dimension_mean: float = Field(default=0.06, description="Mean fractal dimension")
    radius_se: float = Field(default=0.5, description="SE radius")
    texture_se: float = Field(default=1.0, description="SE texture")
    perimeter_se: float = Field(default=3.0, description="SE perimeter")
    area_se: float = Field(default=40.0, description="SE area")
    smoothness_se: float = Field(default=0.007, description="SE smoothness")
    compactness_se: float = Field(default=0.025, description="SE compactness")
    concavity_se: float = Field(default=0.03, description="SE concavity")
    concave_points_se: float = Field(default=0.01, alias="concave points_se")
    symmetry_se: float = Field(default=0.02, description="SE symmetry")
    fractal_dimension_se: float = Field(default=0.003, description="SE fractal dimension")
    radius_worst: float = Field(..., description="Worst radius")
    texture_worst: float = Field(..., description="Worst texture")
    perimeter_worst: float = Field(..., description="Worst perimeter")
    area_worst: float = Field(..., description="Worst area")
    smoothness_worst: float = Field(default=0.15, description="Worst smoothness")
    compactness_worst: float = Field(default=0.3, description="Worst compactness")
    concavity_worst: float = Field(default=0.3, description="Worst concavity")
    concave_points_worst: float = Field(default=0.15, alias="concave points_worst")
    symmetry_worst: float = Field(default=0.3, description="Worst symmetry")
    fractal_dimension_worst: float = Field(default=0.08, description="Worst fractal dimension")

    class Config:
        populate_by_name = True

    def to_dict(self) -> dict:
        """Convert to dictionary with correct feature names"""
        return {
            'radius_mean': self.radius_mean,
            'texture_mean': self.texture_mean,
            'perimeter_mean': self.perimeter_mean,
            'area_mean': self.area_mean,
            'smoothness_mean': self.smoothness_mean,
            'compactness_mean': self.compactness_mean,
            'concavity_mean': self.concavity_mean,
            'concave points_mean': self.concave_points_mean,
            'symmetry_mean': self.symmetry_mean,
            'fractal_dimension_mean': self.fractal_dimension_mean,
            'radius_se': self.radius_se,
            'texture_se': self.texture_se,
            'perimeter_se': self.perimeter_se,
            'area_se': self.area_se,
            'smoothness_se': self.smoothness_se,
            'compactness_se': self.compactness_se,
            'concavity_se': self.concavity_se,
            'concave points_se': self.concave_points_se,
            'symmetry_se': self.symmetry_se,
            'fractal_dimension_se': self.fractal_dimension_se,
            'radius_worst': self.radius_worst,
            'texture_worst': self.texture_worst,
            'perimeter_worst': self.perimeter_worst,
            'area_worst': self.area_worst,
            'smoothness_worst': self.smoothness_worst,
            'compactness_worst': self.compactness_worst,
            'concavity_worst': self.concavity_worst,
            'concave points_worst': self.concave_points_worst,
            'symmetry_worst': self.symmetry_worst,
            'fractal_dimension_worst': self.fractal_dimension_worst
        }


class PredictionResponse(BaseModel):
    """Standard prediction response"""
    status: str
    prediction: str
    confidence: float
    details: Optional[Dict[str, Any]] = None


class HealthResponse(BaseModel):
    """Health check response"""
    status: str
    image_model_loaded: bool
    tabular_model_loaded: bool
    version: str


# Startup event
@app.on_event("startup")
async def startup_event():
    """Initialize models on startup"""
    print("Initializing AI models...")
    get_image_predictor()
    get_tabular_predictor()
    get_fusion_predictor()
    print("AI models initialized successfully!")


# Health check endpoint
@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check():
    """Check service health and model status"""
    return {
        "status": "healthy",
        "image_model_loaded": _image_model.is_loaded(),
        "tabular_model_loaded": _tabular_model.is_loaded(),
        "version": "1.0.0"
    }


@app.get("/", tags=["System"])
async def root():
    """Root endpoint with API information"""
    return {
        "message": "Breast Cancer Detection AI Service",
        "version": "1.0.0",
        "endpoints": {
            "health": "/health",
            "docs": "/docs",
            "predict_image": "/predict/image",
            "predict_tabular": "/predict/tabular",
            "predict_multimodal": "/predict"
        }
    }


# Image prediction endpoint
@app.post("/predict/image", tags=["Prediction"])
async def predict_image(
    file: UploadFile = File(..., description="Ultrasound image file"),
    include_gradcam: bool = Form(default=True, description="Include Grad-CAM visualization")
):
    """
    Predict breast cancer from ultrasound image

    Returns:
    - prediction: benign, malignant, or normal
    - confidence: prediction confidence score
    - gradcam: Grad-CAM visualization (optional)
    """
    # Validate file type
    allowed_types = ["image/png", "image/jpeg", "image/jpg"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed types: {allowed_types}"
        )

    # Read image bytes
    image_bytes = await file.read()

    # Get predictor (now always returns a predictor - real or demo)
    predictor = _image_model
    if not predictor.is_loaded():
        raise HTTPException(
            status_code=503,
            detail="Image model not loaded. Please install TensorFlow: pip install tensorflow"
        )

    # Make prediction
    if include_gradcam:
        result = predictor.predict_with_explanation(image_bytes=image_bytes)
    else:
        result = predictor.predict(image_bytes=image_bytes)

    if 'error' in result:
        raise HTTPException(status_code=500, detail=result['error'])

    response = {
        "status": "success",
        "prediction": result['prediction'],
        "confidence": result['confidence'],
        "class_probabilities": result['class_probabilities'],
        "gradcam": result.get('gradcam')
    }
    
    # Add demo mode warning if applicable
    if result.get('demo_mode'):
        response['demo_mode'] = True
        response['demo_warning'] = result.get('demo_warning', 'Running in demo mode')
    
    return response


# Tabular prediction endpoint
@app.post("/predict/tabular", tags=["Prediction"])
async def predict_tabular(
    data: TabularInput,
    model_type: str = "ensemble",
    include_explanation: bool = True
):
    """
    Predict breast cancer from clinical tabular data

    Parameters:
    - data: Clinical measurements (radius, texture, perimeter, etc.)
    - model_type: 'rf' (Random Forest), 'xgb' (XGBoost), or 'ensemble'
    - include_explanation: Include feature importance explanation

    Returns:
    - prediction: B (Benign) or M (Malignant)
    - confidence: prediction confidence score
    """
    predictor = _tabular_model
    if not predictor.is_loaded():
        raise HTTPException(
            status_code=503,
            detail="Tabular model not loaded. Please install scikit-learn: pip install scikit-learn xgboost"
        )

    # Convert to dictionary
    data_dict = data.to_dict()

    # Make prediction
    if include_explanation:
        result = predictor.predict_with_explanation(data_dict, model_type)
    else:
        result = predictor.predict(data_dict, model_type)

    if 'error' in result:
        raise HTTPException(status_code=500, detail=result['error'])

    # Format prediction for response
    prediction_full = 'Benign' if result['prediction'] == 'B' else 'Malignant'

    response = {
        "status": "success",
        "prediction": prediction_full,
        "prediction_code": result['prediction'],
        "confidence": result['confidence'],
        "model_used": result.get('model', model_type),
        "class_probabilities": result.get('class_probabilities'),
        "explanation": result.get('explanation')
    }
    
    # Add demo mode warning if applicable
    if result.get('demo_mode'):
        response['demo_mode'] = True
        response['demo_warning'] = result.get('demo_warning', 'Running in demo mode')
    
    return response


# Multimodal prediction endpoint
@app.post("/predict", tags=["Prediction"])
async def predict_multimodal(
    file: Optional[UploadFile] = File(default=None, description="Ultrasound image"),
    tabular_data: Optional[str] = Form(default=None, description="JSON string of tabular data"),
    fusion_type: str = Form(default="late", description="Fusion type: late, ensemble, or both"),
    include_explanation: bool = Form(default=True, description="Include explanations")
):
    """
    Multimodal prediction combining image and tabular data

    Parameters:
    - file: Ultrasound image (optional)
    - tabular_data: JSON string with clinical measurements (optional)
    - fusion_type: 'late' (weighted average), 'ensemble' (voting), or 'both'
    - include_explanation: Include Grad-CAM and feature importance

    Returns:
    - prediction: Final fused prediction
    - image_confidence: Confidence from image model
    - tabular_confidence: Confidence from tabular model
    - explanations: Grad-CAM and feature importance visualizations
    """
    # Parse inputs
    image_bytes = None
    if file:
        image_bytes = await file.read()

    tabular_dict = None
    if tabular_data:
        try:
            tabular_dict = json.loads(tabular_data)
        except json.JSONDecodeError:
            raise HTTPException(
                status_code=400,
                detail="Invalid JSON format for tabular_data"
            )

    if not image_bytes and not tabular_dict:
        raise HTTPException(
            status_code=400,
            detail="At least one input (image or tabular data) is required"
        )

    # Get fusion predictor
    predictor = get_fusion_predictor()
    if not predictor.is_loaded():
        raise HTTPException(
            status_code=503,
            detail="Models not loaded. Please train the models first."
        )

    # Make prediction
    result = predictor.predict(
        image_bytes=image_bytes,
        tabular_data=tabular_dict,
        fusion_type=fusion_type,
        include_explanation=include_explanation
    )

    return result


# Feature importance endpoint
@app.get("/features/importance", tags=["Analysis"])
async def get_feature_importance():
    """Get feature importance from trained tabular models"""
    predictor = get_tabular_predictor()
    if not predictor.is_loaded():
        raise HTTPException(
            status_code=503,
            detail="Tabular models not loaded"
        )

    return predictor.get_feature_importance_report()


# Feature list endpoint
@app.get("/features/list", tags=["Analysis"])
async def get_feature_list():
    """Get list of required tabular features"""
    return {
        "features": TABULAR_FEATURES,
        "count": len(TABULAR_FEATURES),
        "description": "These are the clinical measurements required for tabular prediction"
    }


# Model info endpoint
@app.get("/models/info", tags=["System"])
async def get_model_info():
    """Get information about loaded models"""
    image_predictor = get_image_predictor()
    tabular_predictor = get_tabular_predictor()

    info = {
        "image_model": {
            "name": "EfficientNetB0",
            "loaded": image_predictor.is_loaded(),
            "classes": image_predictor.classes if image_predictor.is_loaded() else None
        },
        "tabular_models": {
            "random_forest": {
                "loaded": tabular_predictor.rf_model is not None
            },
            "xgboost": {
                "loaded": tabular_predictor.xgb_model is not None
            }
        },
        "fusion": {
            "strategies": ["late_fusion", "ensemble_voting", "both"]
        }
    }

    return info


if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host=API_HOST,
        port=API_PORT,
        reload=True
    )
