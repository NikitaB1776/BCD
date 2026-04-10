import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { patientsAPI } from '../services/api';
import {
  ArrowLeft,
  User,
  Calendar,
  Phone,
  Mail,
  MapPin,
  FileText,
  Activity,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

const PatientDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPatientData();
  }, [id]);

  const fetchPatientData = async () => {
    try {
      const response = await patientsAPI.getById(id);
      setPatient(response.data.patient);
      setPredictions(response.data.recentPredictions || []);
    } catch (error) {
      console.error('Error fetching patient:', error);
      toast.error('Failed to load patient details');
      navigate('/patients');
    } finally {
      setLoading(false);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => navigate('/patients')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft size={20} className="mr-2" />
          Back to Patients
        </button>

        {/* Patient Header */}
        <div className="card mb-6">
          <div className="flex items-start space-x-4">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
              <span className="text-2xl text-primary-700 font-bold">
                {patient?.name?.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{patient?.name}</h1>
              <p className="text-gray-500">ID: {patient?.patientId}</p>
              <div className="flex items-center space-x-4 mt-2">
                <span className="text-sm text-gray-600">{patient?.age} years</span>
                <span className="text-sm text-gray-600 capitalize">{patient?.gender}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Contact Info */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h2>
            <div className="space-y-3">
              {patient?.phone && (
                <div className="flex items-center space-x-3">
                  <Phone className="text-gray-400" size={18} />
                  <span>{patient.phone}</span>
                </div>
              )}
              {patient?.email && (
                <div className="flex items-center space-x-3">
                  <Mail className="text-gray-400" size={18} />
                  <span>{patient.email}</span>
                </div>
              )}
              {patient?.fullAddress && (
                <div className="flex items-center space-x-3">
                  <MapPin className="text-gray-400" size={18} />
                  <span>{patient.fullAddress}</span>
                </div>
              )}
              {!patient?.phone && !patient?.email && (
                <p className="text-gray-500">No contact information available</p>
              )}
            </div>
          </div>

          {/* Medical History */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Medical History</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Family History</span>
                <span className={patient?.medicalHistory?.familyHistory ? 'text-red-600' : 'text-green-600'}>
                  {patient?.medicalHistory?.familyHistory ? 'Yes' : 'No'}
                </span>
              </div>
              {patient?.medicalHistory?.previousDiagnosis && (
                <div>
                  <span className="text-gray-600">Previous Diagnosis:</span>
                  <p className="text-gray-900 mt-1">{patient.medicalHistory.previousDiagnosis}</p>
                </div>
              )}
              {patient?.medicalHistory?.notes && (
                <div>
                  <span className="text-gray-600">Notes:</span>
                  <p className="text-gray-900 mt-1">{patient.medicalHistory.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Predictions */}
        <div className="card mt-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Predictions</h2>
            <Link
              to={`/upload?patientId=${patient?._id}`}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              New Scan
            </Link>
          </div>

          {predictions.length > 0 ? (
            <div className="space-y-3">
              {predictions.map((pred) => (
                <Link
                  key={pred._id}
                  to={`/predictions/${pred._id}`}
                  className="flex items-center justify-between p-4 rounded-lg border hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    {pred.prediction.toLowerCase() === 'malignant' ? (
                      <AlertTriangle className="text-red-500" size={20} />
                    ) : (
                      <CheckCircle className="text-green-500" size={20} />
                    )}
                    <div>
                      <p className="font-medium text-gray-900">{pred.prediction}</p>
                      <p className="text-sm text-gray-500">
                        {new Date(pred.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{(pred.confidence * 100).toFixed(1)}%</p>
                    <p className="text-xs text-gray-500 capitalize">
                      {pred.fusionType?.replace(/_/g, ' ')}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Activity className="mx-auto text-gray-300 mb-2" size={40} />
              <p className="text-gray-500">No predictions yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PatientDetail;
