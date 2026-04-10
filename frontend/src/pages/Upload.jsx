import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ImageUploader from '../components/ImageUploader';
import { predictionsAPI, patientsAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  Image,
  FileSpreadsheet,
  Layers,
  Search,
  ChevronDown,
  AlertCircle,
  Loader2,
  RefreshCw
} from 'lucide-react';

const Upload = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('image'); // image, tabular, multimodal
  const [loading, setLoading] = useState(false);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Tabular form data
  const [tabularData, setTabularData] = useState({
    radius_mean: '', texture_mean: '', perimeter_mean: '', area_mean: '',
    smoothness_mean: '0.1', compactness_mean: '0.1', concavity_mean: '0.1',
    'concave points_mean': '0.05', symmetry_mean: '0.2', fractal_dimension_mean: '0.06',
    radius_se: '0.5', texture_se: '1.0', perimeter_se: '3.0', area_se: '40.0',
    smoothness_se: '0.007', compactness_se: '0.025', concavity_se: '0.03',
    'concave points_se': '0.01', symmetry_se: '0.02', fractal_dimension_se: '0.003',
    radius_worst: '', texture_worst: '', perimeter_worst: '', area_worst: '',
    smoothness_worst: '0.15', compactness_worst: '0.3', concavity_worst: '0.3',
    'concave points_worst': '0.15', symmetry_worst: '0.3', fractal_dimension_worst: '0.08'
  });

  useEffect(() => {
    searchPatients('');
  }, []);

  useEffect(() => {
    // Refresh patient list when component becomes visible
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        searchPatients('');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const searchPatients = async (query) => {
    setPatientsLoading(true);
    try {
      console.log('🔍 Searching patients with query:', query);

      // Debug: Check current user
      const userStr = localStorage.getItem('user');
      const currentUser = userStr ? JSON.parse(userStr) : null;
      console.log('👤 Current logged in user:', currentUser);

      const response = await patientsAPI.search(query);
      console.log('✅ Patients response:', response.data);
      setPatients(response.data.patients);

      if (response.data.patients.length === 0) {
        console.log('📝 No patients found - check if you have Doctor role and patients exist');
        toast('No patients found. Make sure you\'re logged in as Doctor and have added patients.', {
          icon: 'ℹ️',
          duration: 4000,
        });
      }
    } catch (error) {
      console.error('❌ Error searching patients:', error);
      console.error('Response data:', error.response?.data);
      console.error('Status code:', error.response?.status);

      if (error.response?.status === 403) {
        toast.error('Access denied. Please login as Doctor to see patients.');
      } else if (error.response?.status === 401) {
        toast.error('Please login to see patients.');
      } else {
        toast.error('Failed to load patients. Check console for details.');
      }
    } finally {
      setPatientsLoading(false);
    }
  };

  const handleTabularChange = (e) => {
    const { name, value } = e.target;
    setTabularData({ ...tabularData, [name]: value });
  };

  const handleImageSubmit = async () => {
    if (!selectedImage) {
      toast.error('Please select an image');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('image', selectedImage.file);
      if (selectedPatient) {
        formData.append('patientId', selectedPatient);
      }
      formData.append('includeGradcam', 'true');

      const response = await predictionsAPI.predictImage(formData);

      toast.success('Analysis complete!');
      navigate(`/predictions/${response.data.prediction._id}`);
    } catch (error) {
      console.error('Prediction error:', error);
      toast.error(error.response?.data?.error || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const handleTabularSubmit = async () => {
    // Validate required fields
    const requiredFields = ['radius_mean', 'texture_mean', 'perimeter_mean', 'area_mean',
                           'radius_worst', 'texture_worst', 'perimeter_worst', 'area_worst'];
    const missing = requiredFields.filter(f => !tabularData[f]);

    if (missing.length > 0) {
      toast.error(`Please fill required fields: ${missing.join(', ')}`);
      return;
    }

    setLoading(true);
    try {
      // Convert all values to numbers
      const numericData = {};
      Object.keys(tabularData).forEach(key => {
        numericData[key] = parseFloat(tabularData[key]) || 0;
      });

      const response = await predictionsAPI.predictTabular({
        patientId: selectedPatient || undefined,
        data: numericData,
        modelType: 'ensemble',
        includeExplanation: true
      });

      toast.success('Analysis complete!');
      navigate(`/predictions/${response.data.prediction._id}`);
    } catch (error) {
      console.error('Prediction error:', error);
      toast.error(error.response?.data?.error || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const handleMultimodalSubmit = async () => {
    if (!selectedImage) {
      toast.error('Please select an image');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('image', selectedImage.file);
      if (selectedPatient) {
        formData.append('patientId', selectedPatient);
      }

      // Add tabular data if filled
      const hasTabular = tabularData.radius_mean && tabularData.area_mean;
      if (hasTabular) {
        const numericData = {};
        Object.keys(tabularData).forEach(key => {
          numericData[key] = parseFloat(tabularData[key]) || 0;
        });
        formData.append('tabularData', JSON.stringify(numericData));
      }

      formData.append('fusionType', 'late');
      formData.append('includeExplanation', 'true');

      const response = await predictionsAPI.predictMultimodal(formData);

      toast.success('Analysis complete!');
      navigate(`/predictions/${response.data.prediction._id}`);
    } catch (error) {
      console.error('Prediction error:', error);
      toast.error(error.response?.data?.error || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'image', label: 'Image Only', icon: Image, description: 'Ultrasound analysis' },
    { id: 'tabular', label: 'Clinical Data', icon: FileSpreadsheet, description: 'Measurements' },
    { id: 'multimodal', label: 'Combined', icon: Layers, description: 'Most accurate' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">New Prediction</h1>
        <p className="text-gray-600 mb-6">Upload ultrasound images and/or clinical data for AI analysis</p>

        {/* Tab Selection */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`p-4 rounded-xl border-2 transition-all ${
                  activeTab === tab.id
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Icon
                  className={`mx-auto mb-2 ${
                    activeTab === tab.id ? 'text-primary-600' : 'text-gray-400'
                  }`}
                  size={28}
                />
                <p className={`font-medium ${
                  activeTab === tab.id ? 'text-primary-700' : 'text-gray-700'
                }`}>
                  {tab.label}
                </p>
                <p className="text-xs text-gray-500">{tab.description}</p>
              </button>
            );
          })}
        </div>

        <div className="card">
          {/* Patient Selection */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Select Patient (Optional)
              </label>
              <button
                onClick={() => searchPatients('')}
                disabled={patientsLoading}
                className="flex items-center text-sm text-primary-600 hover:text-primary-700 disabled:opacity-50"
              >
                <RefreshCw size={14} className={`mr-1 ${patientsLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <select
                value={selectedPatient}
                onChange={(e) => setSelectedPatient(e.target.value)}
                className="input-field pl-10"
                disabled={patientsLoading}
              >
                <option value="">-- Select Patient --</option>
                {patients.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.patientId}) - {p.age}y {p.gender}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Image Upload */}
          {(activeTab === 'image' || activeTab === 'multimodal') && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ultrasound Image {activeTab === 'image' && <span className="text-red-500">*</span>}
              </label>
              <ImageUploader
                onImageSelect={setSelectedImage}
                selectedImage={selectedImage}
                onClear={() => setSelectedImage(null)}
              />
            </div>
          )}

          {/* Tabular Data Form */}
          {(activeTab === 'tabular' || activeTab === 'multimodal') && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-700 mb-4">
                Clinical Measurements
                {activeTab === 'tabular' && <span className="text-red-500 ml-1">*</span>}
              </h3>

              {/* Mean Values */}
              <div className="mb-4">
                <p className="text-xs font-medium text-gray-500 uppercase mb-2">Mean Values</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {['radius', 'texture', 'perimeter', 'area'].map((field) => (
                    <div key={field}>
                      <label className="block text-xs text-gray-600 mb-1 capitalize">
                        {field} <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        name={`${field}_mean`}
                        value={tabularData[`${field}_mean`]}
                        onChange={handleTabularChange}
                        className="input-field text-sm py-2"
                        placeholder="0.0"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Worst Values */}
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase mb-2">Worst Values</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {['radius', 'texture', 'perimeter', 'area'].map((field) => (
                    <div key={field}>
                      <label className="block text-xs text-gray-600 mb-1 capitalize">
                        {field} <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        step="any"
                        name={`${field}_worst`}
                        value={tabularData[`${field}_worst`]}
                        onChange={handleTabularChange}
                        className="input-field text-sm py-2"
                        placeholder="0.0"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-xs text-gray-500 mt-3">
                Other fields use default values. Enter mean and worst values for core features.
              </p>
            </div>
          )}

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <AlertCircle className="text-blue-500 flex-shrink-0 mt-0.5" size={20} />
              <div className="text-sm text-blue-700">
                {activeTab === 'image' && (
                  <p>Upload a breast ultrasound image for AI analysis using EfficientNetB0 deep learning model with Grad-CAM visualization.</p>
                )}
                {activeTab === 'tabular' && (
                  <p>Enter clinical measurements for analysis using ensemble of Random Forest and XGBoost models with feature importance explanation.</p>
                )}
                {activeTab === 'multimodal' && (
                  <p>Combine image and clinical data for the most comprehensive analysis using late fusion of multiple AI models.</p>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            onClick={
              activeTab === 'image' ? handleImageSubmit :
              activeTab === 'tabular' ? handleTabularSubmit :
              handleMultimodalSubmit
            }
            disabled={loading}
            className="w-full btn-primary py-3 flex items-center justify-center"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin mr-2" size={20} />
                Analyzing...
              </>
            ) : (
              'Start Analysis'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Upload;
