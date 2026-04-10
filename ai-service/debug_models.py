#!/usr/bin/env python3
"""
Debug model loading issues
"""
import sys
from pathlib import Path

# Add current directory to path
sys.path.insert(0, str(Path(__file__).parent))

print("=== Debugging Model Loading ===")

print("\n1. Testing direct imports...")
try:
    from models.image_predictor import ImagePredictor, get_image_predictor
    print("OK - Image predictor import successful")
except Exception as e:
    print(f"ERROR - Image predictor import failed: {e}")

try:
    from models.tabular_predictor import TabularPredictor, get_tabular_predictor
    print("OK - Tabular predictor import successful")
except Exception as e:
    print(f"ERROR - Tabular predictor import failed: {e}")

print("\n2. Testing singleton creation...")
try:
    image_pred = get_image_predictor()
    print(f"Image predictor created: {type(image_pred)}")
    print(f"Image model loaded: {image_pred.is_loaded()}")
except Exception as e:
    print(f"ERROR - Image predictor creation failed: {e}")

try:
    tabular_pred = get_tabular_predictor()
    print(f"Tabular predictor created: {type(tabular_pred)}")
    print(f"Tabular model loaded: {tabular_pred.is_loaded()}")
except Exception as e:
    print(f"ERROR - Tabular predictor creation failed: {e}")

print("\n3. Testing multiple calls (singleton behavior)...")
try:
    image_pred2 = get_image_predictor()
    print(f"Same instance: {image_pred is image_pred2}")
    print(f"Image model still loaded: {image_pred2.is_loaded()}")
except Exception as e:
    print(f"ERROR - Second image predictor call failed: {e}")

try:
    tabular_pred2 = get_tabular_predictor()
    print(f"Same instance: {tabular_pred is tabular_pred2}")
    print(f"Tabular model still loaded: {tabular_pred2.is_loaded()}")
except Exception as e:
    print(f"ERROR - Second tabular predictor call failed: {e}")

print("\n=== Debug Complete ===")