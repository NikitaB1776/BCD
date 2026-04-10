import requests
import json

# Create a simple test image file (1x1 RGB image as PNG)
png_data = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\tpHYs\x00\x00\x0b\x13\x00\x00\x0b\x13\x01\x00\x9a\x9c\x18\x00\x00\x00\x1fIDATx\x9cc``` \x05\xa0a\x08\x17\x81\x8d\x08\x08 \x00\x8dH,\xcd\x04\xd1\x9b\x05\x00\x03?\x00\x01\x8b\x83\x05\x96\x00\x00\x00\x00IEND\xaeB`\x82'

print("Testing image prediction...")
files = {'file': ('test.png', png_data, 'image/png')}
form_data = {'include_gradcam': 'false'}

try:
    response = requests.post('http://localhost:8001/predict/image', files=files, data=form_data)
    print("Image Status Code:", response.status_code)
    print("Image Response:", response.text)
except Exception as e:
    print("Image Error:", e)

print("\nTesting tabular prediction...")
tabular_data = {
    "radius_mean": 14.0,
    "texture_mean": 19.0,
    "perimeter_mean": 85.0,
    "area_mean": 600.0,
    "radius_worst": 16.0,
    "texture_worst": 25.0,
    "perimeter_worst": 100.0,
    "area_worst": 800.0
}

try:
    response = requests.post(
        'http://localhost:8001/predict/tabular',
        json=tabular_data,
        params={'model_type': 'rf', 'include_explanation': 'false'}
    )
    print("Tabular Status Code:", response.status_code)
    print("Tabular Response:", response.text)
except Exception as e:
    print("Tabular Error:", e)