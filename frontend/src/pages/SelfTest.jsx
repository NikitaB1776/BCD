import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { predictionsAPI } from '../services/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import * as pdfjsLib from 'pdfjs-dist';
import {
  Upload,
  Image as ImageIcon,
  AlertTriangle,
  CheckCircle,
  Activity,
  ArrowRight,
  X,
  FileSpreadsheet,
  Stethoscope,
  HelpCircle,
  ClipboardList,
  FileText,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

try {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.mjs',
    import.meta.url
  ).toString();
} catch (error) {
  // Parsing can still run with worker disabled fallback in runtime extraction.
  console.warn('PDF worker setup fallback:', error);
}

const REQUIRED_TABULAR_FIELDS = [
  'radius_mean',
  'texture_mean',
  'perimeter_mean',
  'area_mean',
  'radius_worst',
  'texture_worst',
  'perimeter_worst',
  'area_worst'
];

const DEFAULT_TABULAR_VALUES = {
  smoothness_mean: 0.1,
  compactness_mean: 0.1,
  concavity_mean: 0.1,
  'concave points_mean': 0.05,
  symmetry_mean: 0.2,
  fractal_dimension_mean: 0.06,
  radius_se: 0.5,
  texture_se: 1.0,
  perimeter_se: 3.0,
  area_se: 40.0,
  smoothness_se: 0.007,
  compactness_se: 0.025,
  concavity_se: 0.03,
  'concave points_se': 0.01,
  symmetry_se: 0.02,
  fractal_dimension_se: 0.003,
  smoothness_worst: 0.15,
  compactness_worst: 0.3,
  concavity_worst: 0.3,
  'concave points_worst': 0.15,
  symmetry_worst: 0.3,
  fractal_dimension_worst: 0.08
};

const SelfTest = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const IMAGE_UPLOAD_ENABLED = false;
  const [activeTab, setActiveTab] = useState(IMAGE_UPLOAD_ENABLED ? 'image' : 'tabular'); // 'image', 'tabular', or 'pdf'
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfExtractedFields, setPdfExtractedFields] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Field definitions with descriptions and typical ranges
  const fieldInfo = {
    radius: { label: 'Radius', desc: 'Mean of distances from center to points on perimeter', range: '6-28' },
    texture: { label: 'Texture', desc: 'Standard deviation of gray-scale values', range: '9-40' },
    perimeter: { label: 'Perimeter', desc: 'Total perimeter of the nucleus', range: '40-190' },
    area: { label: 'Area', desc: 'Total area of the nucleus', range: '140-2500' },
    smoothness: { label: 'Smoothness', desc: 'Local variation in radius lengths', range: '0.05-0.16' },
    compactness: { label: 'Compactness', desc: 'Perimeter² / area - 1.0', range: '0.02-0.35' },
    concavity: { label: 'Concavity', desc: 'Severity of concave portions', range: '0-0.43' },
    'concave points': { label: 'Concave Points', desc: 'Number of concave portions', range: '0-0.20' },
    symmetry: { label: 'Symmetry', desc: 'Symmetry of the nucleus', range: '0.1-0.3' },
    fractal_dimension: { label: 'Fractal Dimension', desc: 'Coastline approximation - 1', range: '0.05-0.1' }
  };

  // Sample data for quick testing
  const sampleData = {
    malignant: {
      radius_mean: '17.99', texture_mean: '10.38', perimeter_mean: '122.8', area_mean: '1001',
      smoothness_mean: '0.1184', compactness_mean: '0.2776', concavity_mean: '0.3001',
      'concave points_mean': '0.1471', symmetry_mean: '0.2419', fractal_dimension_mean: '0.07871',
      radius_se: '1.095', texture_se: '0.9053', perimeter_se: '8.589', area_se: '153.4',
      smoothness_se: '0.006399', compactness_se: '0.04904', concavity_se: '0.05373',
      'concave points_se': '0.01587', symmetry_se: '0.03003', fractal_dimension_se: '0.006193',
      radius_worst: '25.38', texture_worst: '17.33', perimeter_worst: '184.6', area_worst: '2019',
      smoothness_worst: '0.1622', compactness_worst: '0.6656', concavity_worst: '0.7119',
      'concave points_worst': '0.2654', symmetry_worst: '0.4601', fractal_dimension_worst: '0.1189'
    },
    benign: {
      radius_mean: '13.54', texture_mean: '14.36', perimeter_mean: '87.46', area_mean: '566.3',
      smoothness_mean: '0.09779', compactness_mean: '0.08129', concavity_mean: '0.06664',
      'concave points_mean': '0.04781', symmetry_mean: '0.1885', fractal_dimension_mean: '0.05766',
      radius_se: '0.2699', texture_se: '0.7886', perimeter_se: '2.058', area_se: '23.56',
      smoothness_se: '0.008462', compactness_se: '0.0146', concavity_se: '0.02387',
      'concave points_se': '0.01315', symmetry_se: '0.0198', fractal_dimension_se: '0.0023',
      radius_worst: '15.11', texture_worst: '19.26', perimeter_worst: '99.7', area_worst: '711.2',
      smoothness_worst: '0.144', compactness_worst: '0.1773', concavity_worst: '0.239',
      'concave points_worst': '0.1288', symmetry_worst: '0.2977', fractal_dimension_worst: '0.07259'
    }
  };

  // Tabular form data
  const [tabularData, setTabularData] = useState({
    radius_mean: '', texture_mean: '', perimeter_mean: '', area_mean: '',
    smoothness_mean: '', compactness_mean: '', concavity_mean: '',
    'concave points_mean': '', symmetry_mean: '', fractal_dimension_mean: '',
    radius_se: '', texture_se: '', perimeter_se: '', area_se: '',
    smoothness_se: '', compactness_se: '', concavity_se: '',
    'concave points_se': '', symmetry_se: '', fractal_dimension_se: '',
    radius_worst: '', texture_worst: '', perimeter_worst: '', area_worst: '',
    smoothness_worst: '', compactness_worst: '', concavity_worst: '',
    'concave points_worst': '', symmetry_worst: '', fractal_dimension_worst: ''
  });

  const loadSampleData = (type) => {
    setTabularData(sampleData[type]);
    toast.success(`Loaded ${type} sample data`);
  };

  const clearTabularData = () => {
    setTabularData({
      radius_mean: '', texture_mean: '', perimeter_mean: '', area_mean: '',
      smoothness_mean: '', compactness_mean: '', concavity_mean: '',
      'concave points_mean': '', symmetry_mean: '', fractal_dimension_mean: '',
      radius_se: '', texture_se: '', perimeter_se: '', area_se: '',
      smoothness_se: '', compactness_se: '', concavity_se: '',
      'concave points_se': '', symmetry_se: '', fractal_dimension_se: '',
      radius_worst: '', texture_worst: '', perimeter_worst: '', area_worst: '',
      smoothness_worst: '', compactness_worst: '', concavity_worst: '',
      'concave points_worst': '', symmetry_worst: '', fractal_dimension_worst: ''
    });
    toast.success('Form cleared');
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFile = (file) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    setImage(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result);
    };
    reader.readAsDataURL(file);
    setResult(null);
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const clearImage = () => {
    setImage(null);
    setPreview(null);
    setResult(null);
  };

  const handleSubmit = async () => {
    if (activeTab === 'image') {
      await handleImageSubmit();
    } else if (activeTab === 'pdf') {
      await handlePdfSubmit();
    } else {
      await handleTabularSubmit();
    }
  };

  const parseTabularValueFromText = (text, field) => {
  const fieldMappings = {
    radius_mean: 'Radius Mean',
    texture_mean: 'Texture Mean',
    perimeter_mean: 'Perimeter Mean',
    area_mean: 'Area Mean',

    smoothness_mean: 'Smoothness Mean',
    compactness_mean: 'Compactness Mean',
    concavity_mean: 'Concavity Mean',
    'concave points_mean': 'Concave Points Mean',
    symmetry_mean: 'Symmetry Mean',
    fractal_dimension_mean: 'Fractal Dimension Mean',

    radius_se: 'Radius Standard Error',
    texture_se: 'Texture Standard Error',
    perimeter_se: 'Perimeter Standard Error',
    area_se: 'Area Standard Error',

    smoothness_se: 'Smoothness Standard Error',
    compactness_se: 'Compactness Standard Error',
    concavity_se: 'Concavity Standard Error',
    'concave points_se': 'Concave Points Standard Error',
    symmetry_se: 'Symmetry Standard Error',
    fractal_dimension_se: 'Fractal Dimension Standard Error',

    radius_worst: 'Worst Radius',
    texture_worst: 'Worst Texture',
    perimeter_worst: 'Worst Perimeter',
    area_worst: 'Worst Area',

    smoothness_worst: 'Worst Smoothness',
    compactness_worst: 'Worst Compactness',
    concavity_worst: 'Worst Concavity',
    'concave points_worst': 'Worst Concave Points',
    symmetry_worst: 'Worst Symmetry',
    fractal_dimension_worst: 'Worst Fractal Dimension'
  };

  const label = fieldMappings[field];

  if (!label) return null;

  const regex = new RegExp(
    `${label}\\s+(-?\\d+(?:\\.\\d+)?)`,
    'i'
  );

  const match = text.match(regex);

  return match ? match[1] : null;
};

  const extractTabularDataFromPdf = async (file) => {
    const arrayBuffer = await file.arrayBuffer();
    const data = new Uint8Array(arrayBuffer);
    let pdf;

    try {
      pdf = await pdfjsLib.getDocument({
        data,
        useSystemFonts: true,
        isEvalSupported: false
      }).promise;
    } catch (workerError) {
      // Fallback for environments where worker loading fails.
      pdf = await pdfjsLib.getDocument({
        data,
        disableWorker: true,
        useSystemFonts: true,
        isEvalSupported: false
      }).promise;
      console.warn('PDF worker failed, used non-worker fallback:', workerError);
    }

    let fullText = '';
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const textContent = await page.getTextContent();
      fullText += ` ${textContent.items.map((item) => item.str).join(' ')}`;
    }

    // Check if PDF contains any extractable text
    const trimmedText = fullText.trim();
    if (!trimmedText || trimmedText.length < 10) {
      throw new Error('PDF appears to be image-based or contains no extractable text. Please use a text-based PDF with selectable text, not a scanned image.');
    }

    console.log('Extracted PDF text (first 500 chars):', trimmedText.substring(0, 500));

    const parsedValues = {};
    const extracted = [];
    Object.keys(tabularData).forEach((field) => {
      const value = parseTabularValueFromText(fullText, field);
      if (value !== null) {
        parsedValues[field] = value;
        extracted.push(field);
      }
    });

    return { parsedValues, extracted };
  };

  const buildNumericTabularData = (sourceData) => {
    const numericData = {};
    Object.keys(tabularData).forEach((key) => {
      const value = sourceData[key];
      if (value !== '' && value !== null && value !== undefined) {
        numericData[key] = parseFloat(value);
      } else if (DEFAULT_TABULAR_VALUES[key] !== undefined) {
        numericData[key] = DEFAULT_TABULAR_VALUES[key];
      } else {
        numericData[key] = 0;
      }
    });
    return numericData;
  };

  const runTabularPrediction = async (sourceData, successMessage = 'Analysis complete!') => {
    const response = await predictionsAPI.predictTabular({
      data: buildNumericTabularData(sourceData),
      modelType: 'ensemble',
      includeExplanation: true
    });

    setResult(response.data);
    toast.success(successMessage);
  };

  const handlePdfFileChange = (e) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please upload a PDF file');
      return;
    }
    setPdfFile(file);
    setPdfExtractedFields([]);
    setResult(null);
  };

  const handlePdfSubmit = async () => {
    if (!pdfFile) {
      toast.error('Please upload a PDF report first');
      return;
    }

    setLoading(true);
    try {
      const { parsedValues, extracted } = await extractTabularDataFromPdf(pdfFile);

      if (extracted.length === 0) {
        toast.error('No supported clinical fields were found in the PDF');
        return;
      }

      const mergedData = { ...tabularData, ...parsedValues };
      const missingRequired = REQUIRED_TABULAR_FIELDS.filter((field) => !mergedData[field]);

      if (missingRequired.length > 0) {
        toast.error(`PDF is missing required fields: ${missingRequired.join(', ')}`);
        return;
      }

      setTabularData(mergedData);
      setPdfExtractedFields(extracted);
      await runTabularPrediction(mergedData, 'PDF extracted and analysis complete!');
    } catch (error) {
      console.error('PDF extraction error:', error);
      const errorMessage = error.message && error.message.includes('image-based')
        ? error.message
        : 'Failed to read PDF. Please upload a text-based report PDF with selectable text (not a scanned image).';
      toast.error(errorMessage, { duration: 6000 });
    } finally {
      setLoading(false);
    }
  };

  const handleImageSubmit = async () => {
    if (!image) {
      toast.error('Please upload an image first');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('image', image);
      formData.append('includeGradcam', 'true');

      const response = await predictionsAPI.predictImage(formData);
      setResult(response.data);
      toast.success('Analysis complete!');
    } catch (error) {
      console.error('Prediction error:', error);
      toast.error(error.response?.data?.error || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTabularSubmit = async () => {
    // Validate required fields
    const missing = REQUIRED_TABULAR_FIELDS.filter(f => !tabularData[f] || tabularData[f] === '');

    if (missing.length > 0) {
      toast.error(`Please fill required fields: ${missing.map(f => f.replace('_', ' ')).join(', ')}`);
      return;
    }

    setLoading(true);
    try {
      await runTabularPrediction(tabularData);
    } catch (error) {
      console.error('Prediction error:', error);
      toast.error(error.response?.data?.error || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const handleTabularChange = (e) => {
    const { name, value } = e.target;
    setTabularData({ ...tabularData, [name]: value });
  };

  const getRiskInfo = (prediction) => {
    const pred = prediction?.toLowerCase();
    if (pred === 'malignant') {
      return {
        color: 'red',
        icon: AlertTriangle,
        title: 'High Risk Detected',
        message: 'The AI detected potential malignant tissue. We strongly recommend consulting with a specialist immediately.',
        action: 'Book a Doctor Appointment'
      };
    }
    if (pred === 'benign') {
      return {
        color: 'yellow',
        icon: Activity,
        title: 'Low Risk - Benign',
        message: 'The AI detected benign tissue. While this is generally not concerning, regular monitoring is recommended.',
        action: 'Schedule Follow-up'
      };
    }
    return {
      color: 'green',
      icon: CheckCircle,
      title: 'Normal Result',
      message: 'The AI did not detect any abnormalities. Continue regular health screenings.',
      action: 'View Full Report'
    };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Breast Cancer Self-Test</h1>
          <p className="text-gray-600 mt-1">
            Enter clinical data or upload a clinical PDF report for AI-powered analysis
          </p>
        </div>

        {/* Tab Selection */}
        <div className={`grid ${IMAGE_UPLOAD_ENABLED ? 'grid-cols-3' : 'grid-cols-2'} gap-4 mb-6`}>
          {IMAGE_UPLOAD_ENABLED && (
            <button
              onClick={() => { setActiveTab('image'); setResult(null); }}
              className={`p-4 rounded-xl border-2 transition-all ${
                activeTab === 'image'
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <ImageIcon
                className={`mx-auto mb-2 ${
                  activeTab === 'image' ? 'text-primary-600' : 'text-gray-400'
                }`}
                size={28}
              />
              <p className={`font-medium ${
                activeTab === 'image' ? 'text-primary-700' : 'text-gray-700'
              }`}>
                Image Upload
              </p>
              <p className="text-xs text-gray-500">Ultrasound scan</p>
            </button>
          )}

          <button
            onClick={() => { setActiveTab('tabular'); setResult(null); }}
            className={`p-4 rounded-xl border-2 transition-all ${
              activeTab === 'tabular'
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <FileSpreadsheet
              className={`mx-auto mb-2 ${
                activeTab === 'tabular' ? 'text-primary-600' : 'text-gray-400'
              }`}
              size={28}
            />
            <p className={`font-medium ${
              activeTab === 'tabular' ? 'text-primary-700' : 'text-gray-700'
            }`}>
              Clinical Data
            </p>
            <p className="text-xs text-gray-500">Lab measurements</p>
          </button>

          <button
            onClick={() => { setActiveTab('pdf'); setResult(null); }}
            className={`p-4 rounded-xl border-2 transition-all ${
              activeTab === 'pdf'
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <FileText
              className={`mx-auto mb-2 ${
                activeTab === 'pdf' ? 'text-primary-600' : 'text-gray-400'
              }`}
              size={28}
            />
            <p className={`font-medium ${
              activeTab === 'pdf' ? 'text-primary-700' : 'text-gray-700'
            }`}>
              PDF Upload
            </p>
            <p className="text-xs text-gray-500">Extract report data</p>
          </button>
        </div>

        {/* Important Notice */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
          <div className="flex">
            <div className="flex-shrink-0">
              <Activity className="h-5 w-5 text-blue-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">Important Information</h3>
              <p className="mt-1 text-sm text-blue-700">
                This AI analysis is for screening purposes only and does not replace professional medical diagnosis.
                Please consult with a healthcare professional for any concerns.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Input Section */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              {activeTab === 'image' ? 'Upload Image' : activeTab === 'pdf' ? 'Upload Clinical Report PDF' : 'Enter Clinical Data'}
            </h2>
            
            {activeTab === 'image' ? (
              // Image Upload Section
              !preview ? (
                <div
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                    dragActive
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-300 hover:border-primary-400'
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById('file-upload').click()}
                >
                  <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600 mb-2">
                    Drag and drop your ultrasound image here
                  </p>
                  <p className="text-sm text-gray-400 mb-4">or</p>
                  <button className="btn-primary">
                    Browse Files
                  </button>
                  <input
                    id="file-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative">
                    <img
                      src={preview}
                      alt="Upload preview"
                      className="w-full h-64 object-contain rounded-lg bg-gray-100"
                    />
                    <button
                      onClick={clearImage}
                      className="absolute top-2 right-2 p-2 bg-white rounded-full shadow-md hover:bg-gray-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm text-gray-500 text-center">{image.name}</p>
                  
                  <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="w-full btn-primary py-3 flex items-center justify-center"
                  >
                    {loading ? (
                      <>
                        <div className="spinner mr-2"></div>
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Activity className="w-5 h-5 mr-2" />
                        Analyze Image
                      </>
                    )}
                  </button>
                </div>
              )
            ) : activeTab === 'pdf' ? (
              <div className="space-y-4">
                <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                  <p className="text-sm font-medium text-indigo-800">PDF Data Extraction</p>
                  <p className="text-xs text-indigo-700 mt-1">
                    Upload a text-based PDF containing clinical fields like radius_mean, texture_mean, perimeter_mean, area_mean, radius_worst, texture_worst, perimeter_worst, and area_worst.
                  </p>
                </div>

                <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center">
                  <Upload className="w-10 h-10 mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-700 mb-2">Upload clinical report PDF</p>
                  <input
                    id="pdf-upload"
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handlePdfFileChange}
                    className="block w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                  />
                </div>

                {pdfFile && (
                  <div className="bg-gradient-to-br from-blue-50 via-sky-50 to-white border border-gray-200 rounded-lg p-3">
                    <p className="text-sm text-gray-700">
                      Selected file: <span className="font-medium">{pdfFile.name}</span>
                    </p>
                    {pdfExtractedFields.length > 0 && (
                      <p className="text-xs text-gray-600 mt-1">
                        Last extraction: {pdfExtractedFields.length} field(s) detected.
                      </p>
                    )}
                  </div>
                )}

                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full btn-primary py-3 flex items-center justify-center"
                >
                  {loading ? (
                    <>
                      <div className="spinner mr-2"></div>
                      Extracting and Analyzing...
                    </>
                  ) : (
                    <>
                      <Activity className="w-5 h-5 mr-2" />
                      Extract PDF & Analyze
                    </>
                  )}
                </button>
              </div>
            ) : (
              // Tabular Data Form - Enhanced
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                {/* Info Box */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <Stethoscope className="text-blue-500 flex-shrink-0 mt-0.5 mr-3" size={20} />
                    <div>
                      <p className="text-sm font-medium text-blue-800">Clinical Measurements Input</p>
                      <p className="text-xs text-blue-600 mt-1">
                        Enter values from your medical report (FNA biopsy). All 30 features are used for accurate prediction.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quick Load Sample Data */}
                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => loadSampleData('malignant')}
                    className="flex items-center px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                  >
                    <ClipboardList size={14} className="mr-1" />
                    Load Sample (Malignant)
                  </button>
                  <button
                    type="button"
                    onClick={() => loadSampleData('benign')}
                    className="flex items-center px-3 py-1.5 text-xs font-medium text-green-700 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-colors"
                  >
                    <ClipboardList size={14} className="mr-1" />
                    Load Sample (Benign)
                  </button>
                  <button
                    type="button"
                    onClick={clearTabularData}
                    className="flex items-center px-3 py-1.5 text-xs font-medium text-gray-700 bg-gradient-to-br from-blue-50 via-sky-50 to-white border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <X size={14} className="mr-1" />
                    Clear All
                  </button>
                </div>

                {/* Mean Values Section */}
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center mb-3">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                    <h4 className="text-sm font-semibold text-gray-800">Mean Values</h4>
                    <span className="ml-2 text-xs text-gray-500">(Average measurements)</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {['radius', 'texture', 'perimeter', 'area', 'smoothness', 'compactness', 'concavity', 'concave points', 'symmetry', 'fractal_dimension'].map((field) => {
                      const fieldKey = field.replace(' ', '_');
                      const info = fieldInfo[field] || { label: field, range: '' };
                      return (
                        <div key={field} className="group relative">
                          <label className="flex items-center text-xs text-gray-600 mb-1">
                            <span className="capitalize">{info.label}</span>
                            {['radius', 'texture', 'perimeter', 'area'].includes(field) && (
                              <span className="text-red-500 ml-0.5">*</span>
                            )}
                            <span className="ml-1 text-gray-400 text-[10px]">({info.range})</span>
                          </label>
                          <input
                            type="number"
                            step="any"
                            name={`${field.replace(' ', '_')}_mean`}
                            value={tabularData[`${field.replace(' ', '_')}_mean`] || tabularData[`${field}_mean`] || ''}
                            onChange={handleTabularChange}
                            className="input-field text-sm py-2 w-full"
                            placeholder={info.range.split('-')[0] || '0.0'}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Standard Error Values - Collapsible */}
                <div className="bg-white border border-gray-200 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="w-full flex items-center justify-between p-4"
                  >
                    <div className="flex items-center">
                      <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                      <h4 className="text-sm font-semibold text-gray-800">Standard Error Values</h4>
                      <span className="ml-2 text-xs text-gray-500">(Measurement variability)</span>
                    </div>
                    {showAdvanced ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  
                  {showAdvanced && (
                    <div className="px-4 pb-4">
                      <div className="grid grid-cols-2 gap-3">
                        {['radius', 'texture', 'perimeter', 'area', 'smoothness', 'compactness', 'concavity', 'concave points', 'symmetry', 'fractal_dimension'].map((field) => (
                          <div key={field}>
                            <label className="block text-xs text-gray-600 mb-1 capitalize">
                              {fieldInfo[field]?.label || field}
                            </label>
                            <input
                              type="number"
                              step="any"
                              name={`${field.replace(' ', '_')}_se`}
                              value={tabularData[`${field.replace(' ', '_')}_se`] || tabularData[`${field}_se`] || ''}
                              onChange={handleTabularChange}
                              className="input-field text-sm py-2 w-full"
                              placeholder="0.0"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Worst Values Section */}
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center mb-3">
                    <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
                    <h4 className="text-sm font-semibold text-gray-800">Worst Values</h4>
                    <span className="ml-2 text-xs text-gray-500">(Largest/most severe measurements)</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {['radius', 'texture', 'perimeter', 'area', 'smoothness', 'compactness', 'concavity', 'concave points', 'symmetry', 'fractal_dimension'].map((field) => {
                      const info = fieldInfo[field] || { label: field, range: '' };
                      return (
                        <div key={field}>
                          <label className="flex items-center text-xs text-gray-600 mb-1">
                            <span className="capitalize">{info.label}</span>
                            {['radius', 'texture', 'perimeter', 'area'].includes(field) && (
                              <span className="text-red-500 ml-0.5">*</span>
                            )}
                          </label>
                          <input
                            type="number"
                            step="any"
                            name={`${field.replace(' ', '_')}_worst`}
                            value={tabularData[`${field.replace(' ', '_')}_worst`] || tabularData[`${field}_worst`] || ''}
                            onChange={handleTabularChange}
                            className="input-field text-sm py-2 w-full"
                            placeholder="0.0"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Help Text */}
                <div className="bg-gradient-to-br from-blue-50 via-sky-50 to-white rounded-lg p-3 flex items-start">
                  <HelpCircle size={16} className="text-gray-400 mr-2 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-gray-600">
                    <strong>Required fields</strong> are marked with <span className="text-red-500">*</span>. 
                    Optional fields can be left empty and will use average values for prediction.
                    Use "Load Sample" buttons to see example data.
                  </p>
                </div>

                {/* Submit Button */}
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full btn-primary py-3 flex items-center justify-center mt-4"
                >
                  {loading ? (
                    <>
                      <div className="spinner mr-2"></div>
                      Analyzing Clinical Data...
                    </>
                  ) : (
                    <>
                      <Activity className="w-5 h-5 mr-2" />
                      Analyze Clinical Data
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Results Section */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Analysis Results</h2>
            
            {result ? (
              <div className="space-y-6">
                {(() => {
                  const riskInfo = getRiskInfo(result.prediction?.prediction);
                  const Icon = riskInfo.icon;
                  return (
                    <>
                      <div className={`p-4 rounded-lg bg-${riskInfo.color}-50 border border-${riskInfo.color}-200`}>
                        <div className="flex items-start">
                          <Icon className={`w-6 h-6 text-${riskInfo.color}-500 mt-0.5`} />
                          <div className="ml-3">
                            <h3 className={`font-semibold text-${riskInfo.color}-800`}>
                              {riskInfo.title}
                            </h3>
                            <p className={`mt-1 text-sm text-${riskInfo.color}-700`}>
                              {riskInfo.message}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Confidence Score */}
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-600">Confidence Level</span>
                          <span className="font-medium">
                            {Math.round(result.prediction?.confidence * 100)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full bg-${riskInfo.color}-500`}
                            style={{ width: `${result.prediction?.confidence * 100}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Demo Mode Warning */}
                      {(result.aiResult?.demo_mode || result.prediction?.demo_mode) && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                          <div className="flex items-start">
                            <AlertTriangle className="text-amber-500 flex-shrink-0 mt-0.5 mr-2" size={18} />
                            <div>
                              <p className="text-sm font-medium text-amber-800">Demo Mode Active</p>
                              <p className="text-xs text-amber-700 mt-1">
                                This is a simulated prediction. Install ML packages for real AI analysis:
                                <code className="block mt-1 bg-amber-100 px-2 py-1 rounded text-xs">
                                  pip install tensorflow scikit-learn xgboost
                                </code>
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Prediction Details */}
                      <div className="border rounded-lg p-4">
                        <h4 className="font-medium text-gray-900 mb-3">Prediction Details</h4>
                        <dl className="space-y-2">
                          <div className="flex justify-between">
                            <dt className="text-gray-500">Classification</dt>
                            <dd className="font-medium capitalize">{result.prediction?.prediction}</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-gray-500">Analysis Type</dt>
                            <dd className="font-medium">{result.prediction?.fusionType?.replace('_', ' ')}</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-gray-500">Test ID</dt>
                            <dd className="font-mono text-sm">{result.prediction?.predictionId}</dd>
                          </div>
                        </dl>
                      </div>

                      {/* Extracted Parameters for PDF view */}
                      {activeTab === 'pdf' && pdfExtractedFields.length > 0 && (
                        <div className="border rounded-lg p-4 bg-gray-50">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-medium text-gray-900">Extracted Clinical Parameters</h4>
                            <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full">{pdfExtractedFields.length} Fields</span>
                          </div>
                          <div className="max-h-60 overflow-y-auto pr-2">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                              {pdfExtractedFields.map(field => (
                                <div key={field} className="flex justify-between items-center text-sm border-b border-gray-200 pb-1">
                                  <span className="text-gray-600 capitalize text-xs truncate mr-2" title={field.replace(/_/g, ' ')}>
                                    {field.replace(/_/g, ' ')}
                                  </span>
                                  <span className="font-medium text-gray-900 text-xs">{tabularData[field]}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Grad-CAM Visualization */}
                      {result.aiResult?.gradcam?.visualization && (
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">AI Focus Area</h4>
                          <img
                            src={`data:image/png;base64,${result.aiResult.gradcam.visualization}`}
                            alt="Grad-CAM visualization"
                            className="w-full rounded-lg"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Highlighted areas show where the AI focused during analysis
                          </p>
                        </div>
                      )}

                      {/* Actions */}
                      <div>
                        <button
                          onClick={() => navigate('/find-doctors')}
                          className="w-full btn-primary flex items-center justify-center"
                        >
                          Book Doctor <ArrowRight className="w-4 h-4 ml-2" />
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="text-center py-12">
                <ImageIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">
                  {activeTab === 'pdf'
                    ? 'Upload a clinical PDF to extract values and see AI analysis results'
                    : 'Enter clinical data to see AI analysis results'}
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default SelfTest;
