# Breast Cancer Detection - Multimodal AI System

A production-ready full-stack web application for breast cancer detection using multimodal AI. The system combines ultrasound image analysis (CNN) with clinical tabular data (ML models) to predict Malignant/Benign/Normal outcomes.

## Features

- **AI-Powered Analysis**: EfficientNetB0 for image classification, Random Forest + XGBoost for tabular data
- **Multimodal Fusion**: Late fusion and ensemble strategies for comprehensive predictions
- **Explainable AI**: Grad-CAM visualizations and feature importance
- **Doctor Dashboard**: Role-based access control with patient management
- **PDF Reports**: Automated report generation with digital signatures
- **Secure Authentication**: JWT + HTTP-only cookies with CSRF protection

## Tech Stack

### AI Service (Python)
- FastAPI
- TensorFlow/Keras (EfficientNetB0)
- scikit-learn (Random Forest)
- XGBoost
- OpenCV, PIL

### Backend (Node.js)
- Express.js
- MongoDB + Mongoose
- JWT Authentication
- PDFKit for report generation

### Frontend (React)
- React 18 with Vite
- Tailwind CSS
- React Router
- Chart.js
- React Dropzone

## Project Structure

```
Breast_Cancer_Detection/
├── ai-service/              # Python FastAPI AI Service
│   ├── app.py               # Main FastAPI application
│   ├── config.py            # Configuration settings
│   ├── requirements.txt     # Python dependencies
│   ├── models/              # Predictor classes
│   │   ├── image_predictor.py
│   │   ├── tabular_predictor.py
│   │   └── fusion_predictor.py
│   ├── training/            # Model training scripts
│   │   ├── train_image_model.py
│   │   └── train_tabular_model.py
│   └── utils/               # Utilities
│       ├── preprocessing.py
│       ├── gradcam.py
│       └── feature_importance.py
│
├── backend/                 # Node.js Express Backend
│   ├── server.js            # Main server file
│   ├── package.json
│   ├── config/              # Database configuration
│   ├── models/              # Mongoose models
│   ├── routes/              # API routes
│   ├── controllers/         # Route handlers
│   └── middleware/          # Auth, upload, error handling
│
├── frontend/                # React Frontend
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── context/         # Auth context
│       ├── services/        # API services
│       ├── components/      # Reusable components
│       └── pages/           # Page components
│
├── Dataset_BUSI_with_GT/    # Ultrasound image dataset
└── breast-cancer.csv        # Tabular data (Wisconsin)
```

## Installation

### Prerequisites
- Python 3.9+
- Node.js 18+
- MongoDB 6+

### 1. AI Service Setup

```bash
cd ai-service

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Train models (optional - if models aren't pre-trained)
python training/train_image_model.py
python training/train_tabular_model.py

# Start AI service
python app.py
```

The AI service will run on http://localhost:8000

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env
# Edit .env with your settings

# Start MongoDB (ensure it's running)

# Start backend server
npm run dev
```

The backend will run on http://localhost:5000

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will run on http://localhost:5173

## API Endpoints

### AI Service (Port 8000)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /health | Health check |
| POST | /predict/image | Image-only prediction |
| POST | /predict/tabular | Tabular-only prediction |
| POST | /predict | Multimodal prediction |
| GET | /features/importance | Get feature importance |

### Backend (Port 5000)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Get current user |
| GET | /api/patients | List patients |
| POST | /api/patients | Create patient |
| POST | /api/predictions/image | Image prediction |
| POST | /api/predictions/multimodal | Multimodal prediction |
| GET | /api/predictions/history | Prediction history |
| POST | /api/reports/generate | Generate report |
| GET | /api/reports/:id/pdf | Download PDF |
| GET | /api/admin/analytics | System analytics |

## User Roles

1. **User**: Basic access
2. **Doctor**: Full access to predictions, patients, reports
3. **Admin**: User management + analytics
4. **SuperAdmin**: Full system access

## Environment Variables

### Backend (.env)
```
MONGODB_URI=mongodb://localhost:27017/breast_cancer_detection
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
PORT=5000
AI_SERVICE_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=1000
```

## Model Training

### Image Model (EfficientNetB0)
- Transfer learning from ImageNet
- 3-class classification (benign/malignant/normal)
- Data augmentation: flip, rotate, zoom, contrast
- Fine-tuning top 20 layers

### Tabular Models
- Random Forest: 100 estimators
- XGBoost: Learning rate 0.1
- Ensemble: Average probability voting

## License

MIT License
