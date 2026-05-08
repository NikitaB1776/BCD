import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { predictionsAPI } from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle,
  Info,
  Download,
  Eye,
  Brain,
  BarChart3,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

const PredictionResult = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchPrediction();
  }, [id]);

  const fetchPrediction = async () => {
    try {
      const response = await predictionsAPI.getById(id);
      setPrediction(response.data.prediction);
    } catch (error) {
      console.error('Error fetching prediction:', error);
      toast.error('Failed to load prediction');
      navigate(user?.role === 'patient' ? '/my-history' : '/history');
    } finally {
      setLoading(false);
    }
  };

  const getPredictionStyles = (pred) => {
    const p = pred?.toLowerCase();
    if (p === 'malignant' || p === 'm') {
      return {
        bg: 'bg-red-50',
        text: 'text-red-700',
        icon: AlertTriangle,
        iconColor: 'text-red-500',
        border: 'border-red-200',
        badge: 'badge-malignant'
      };
    } else if (p === 'benign' || p === 'b') {
      return {
        bg: 'bg-green-50',
        text: 'text-green-700',
        icon: CheckCircle,
        iconColor: 'text-green-500',
        border: 'border-green-200',
        badge: 'badge-benign'
      };
    } else {
      return {
        bg: 'bg-blue-50',
        text: 'text-blue-700',
        icon: Info,
        iconColor: 'text-blue-500',
        border: 'border-blue-200',
        badge: 'badge-normal'
      };
    }
  };

  const handleDownloadReport = async () => {
    setGenerating(true);
    try {
      const response = await predictionsAPI.downloadReport(id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `prediction-${prediction?.predictionId || id}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success('Report downloaded');
    } catch (error) {
      console.error('Error downloading report:', error);
      toast.error('Failed to download report');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  const styles = getPredictionStyles(prediction?.prediction);
  const Icon = styles.icon;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft size={20} className="mr-2" />
          Back
        </button>

        {/* Main Result Card */}
        <div className={`card ${styles.border} border-2 mb-6`}>
          <div className="text-center py-8">
            <div className={`w-20 h-20 ${styles.bg} rounded-full flex items-center justify-center mx-auto mb-4`}>
              <Icon className={styles.iconColor} size={40} />
            </div>

            <h1 className={`text-3xl font-bold ${styles.text} mb-2`}>
              {prediction?.prediction?.toUpperCase()}
            </h1>

            <div className="flex items-center justify-center space-x-2 mb-4">
              <span className="text-gray-600">Confidence:</span>
              <span className={`text-2xl font-bold ${styles.text}`}>
                {(prediction?.confidence * 100).toFixed(1)}%
              </span>
            </div>

            {/* Confidence Bar */}
            <div className="max-w-md mx-auto">
              <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full ${
                    prediction?.prediction?.toLowerCase() === 'malignant' ? 'bg-red-500' :
                    prediction?.prediction?.toLowerCase() === 'benign' ? 'bg-green-500' : 'bg-blue-500'
                  } transition-all duration-500`}
                  style={{ width: `${prediction?.confidence * 100}%` }}
                ></div>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
              <button
                onClick={handleDownloadReport}
                disabled={generating}
                className="btn-secondary flex-1 flex items-center justify-center"
              >
                {generating ? (
                  <div className="spinner"></div>
                ) : (
                  <>
                    <Download size={18} className="mr-2" />
                    Download Report
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Patient Info */}
          {prediction?.patientId && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Patient</p>
                  <p className="font-medium">{prediction.patientId.name}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">ID</p>
                  <p className="font-medium">{prediction.patientId.patientId}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Grad-CAM Visualization */}
        {prediction?.gradcamBase64 && (
          <div className="card mb-6">
            <div className="flex items-center space-x-2 mb-4">
              <Brain className="text-primary-600" size={24} />
              <h2 className="text-lg font-semibold text-gray-900">Grad-CAM Visualization</h2>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Highlighted regions show areas the AI focused on for this prediction.
            </p>
            <div className="bg-gray-100 rounded-lg p-4 flex justify-center">
              <img
                src={`data:image/png;base64,${prediction.gradcamBase64}`}
                alt="Grad-CAM visualization"
                className="max-w-full h-auto rounded-lg"
              />
            </div>
          </div>
        )}

        {/* Feature Importance */}
        {prediction?.featureImportance && (
          <div className="card mb-6">
            <div className="flex items-center space-x-2 mb-4">
              <BarChart3 className="text-primary-600" size={24} />
              <h2 className="text-lg font-semibold text-gray-900">Feature Importance</h2>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Top contributing features for this prediction.
            </p>
            <div className="space-y-3">
              {Object.entries(prediction.featureImportance)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 8)
                .map(([feature, importance], index) => (
                  <div key={feature}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700">{feature.replace(/_/g, ' ')}</span>
                      <span className="text-gray-500">{(importance * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-500 rounded-full"
                        style={{ width: `${importance * 100}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Detailed Results */}
        <div className="card mb-6">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="w-full flex items-center justify-between"
          >
            <span className="font-semibold text-gray-900">Detailed Results</span>
            {showDetails ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>

          {showDetails && (
            <div className="mt-4 space-y-4 border-t pt-4">
              {/* Image Result */}
              {prediction?.imageResult && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Image Model Result</h4>
                  <div className="bg-gradient-to-br from-blue-50 via-sky-50 to-white rounded-lg p-3">
                    <div className="flex justify-between text-sm">
                      <span>Prediction: {prediction.imageResult.prediction}</span>
                      <span>Confidence: {(prediction.imageResult.confidence * 100).toFixed(1)}%</span>
                    </div>
                    {prediction.imageResult.classProbabilities && (
                      <div className="mt-2 text-xs text-gray-500">
                        {Object.entries(prediction.imageResult.classProbabilities).map(([cls, prob]) => (
                          <span key={cls} className="mr-3">
                            {cls}: {(prob * 100).toFixed(1)}%
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tabular Result and Data */}
              {prediction?.tabularResult && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Clinical Data Model Result</h4>
                  <div className="bg-gradient-to-br from-blue-50 via-sky-50 to-white rounded-lg p-3">
                    <div className="flex justify-between text-sm">
                      <span>Prediction: {prediction.tabularResult.prediction === 'B' ? 'Benign' : 'Malignant'}</span>
                      <span>Confidence: {(prediction.tabularResult.confidence * 100).toFixed(1)}%</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Model: {prediction.tabularResult.modelUsed}
                    </p>
                  </div>
                  
                  {/* Extracted Data Rendering */}
                  {prediction?.tabularData && Object.keys(prediction.tabularData).length > 0 && (
                    <div className="mt-4 border rounded-lg p-3 bg-gray-50 max-h-60 overflow-y-auto">
                      <h5 className="text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wider">Clinical Features Used</h5>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                        {Object.entries(prediction.tabularData).map(([key, val]) => (
                           <div key={key} className="flex justify-between items-center text-xs border-b border-gray-200 pb-1">
                             <span className="text-gray-600 capitalize truncate mr-2" title={key.replace(/_/g, ' ')}>{key.replace(/_/g, ' ')}</span>
                             <span className="font-medium text-gray-900">{typeof val === 'number' ? val.toFixed(4) : val}</span>
                           </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Fusion Type */}
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Analysis Method</h4>
                <p className="text-sm text-gray-600 capitalize">
                  {prediction?.fusionType?.replace(/_/g, ' ') || 'Image Only'}
                </p>
              </div>

              {/* Timestamp */}
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Analyzed On</h4>
                <p className="text-sm text-gray-600">
                  {new Date(prediction?.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleDownloadReport}
            disabled={generating}
            className="btn-primary flex-1 flex items-center justify-center"
          >
            {generating ? (
              <div className="spinner"></div>
            ) : (
              <>
                <Download size={18} className="mr-2" />
                Download Report
              </>
            )}
          </button>
          <Link
            to="/upload"
            className="btn-secondary flex-1 flex items-center justify-center"
          >
            New Analysis
          </Link>
        </div>

        {/* Disclaimer */}
        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">
            <strong>Disclaimer:</strong> This AI-generated analysis is intended to support, not replace, clinical decision-making. All findings should be verified by qualified medical professionals before making treatment decisions.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PredictionResult;
