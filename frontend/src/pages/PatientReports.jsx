import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { predictionsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import {
  FileText,
  Search,
  User,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Activity,
  Eye,
  MessageSquare,
  Filter
} from 'lucide-react';

const PatientReports = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterResult, setFilterResult] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);
  const [doctorNotes, setDoctorNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchReports();
  }, [filterResult]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterResult) params.prediction = filterResult;
      
      const response = await predictionsAPI.getHistory(params);
      setReports(response.data.predictions || []);
    } catch (error) {
      console.error('Error fetching reports:', error);
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const filteredReports = reports.filter(report => {
    const patientName = report.createdBy?.name || report.patientName || '';
    return patientName.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const openReport = (report) => {
    setSelectedReport(report);
    setDoctorNotes(report.doctorNotes || '');
  };

  const closeReport = () => {
    setSelectedReport(null);
    setDoctorNotes('');
  };

  const saveNotes = async () => {
    if (!selectedReport) return;

    setSaving(true);
    try {
      await predictionsAPI.addNotes(selectedReport._id, { notes: doctorNotes });
      toast.success('Notes saved successfully');
      
      // Update local state
      setReports(reports.map(r => 
        r._id === selectedReport._id ? { ...r, doctorNotes } : r
      ));
      closeReport();
    } catch (error) {
      console.error('Error saving notes:', error);
      toast.error('Failed to save notes');
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getResultBadge = (prediction) => {
    const pred = prediction?.toLowerCase();
    if (pred === 'malignant') {
      return (
        <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <AlertTriangle size={12} />
          Malignant
        </span>
      );
    }
    if (pred === 'benign') {
      return (
        <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          <Activity size={12} />
          Benign
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <CheckCircle size={12} />
        Normal
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Patient Reports</h1>
          <p className="text-gray-600 mt-1">
            View AI analysis reports and add medical notes
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by patient name..."
                className="input-field pl-10"
              />
            </div>
            <select
              value={filterResult}
              onChange={(e) => setFilterResult(e.target.value)}
              className="input-field w-full sm:w-48"
            >
              <option value="">All Results</option>
              <option value="malignant">Malignant</option>
              <option value="benign">Benign</option>
              <option value="normal">Normal</option>
            </select>
          </div>
        </div>

        {/* Reports List */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="spinner"></div>
          </div>
        ) : filteredReports.length > 0 ? (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-br from-blue-50 via-sky-50 to-white">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Patient
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Result
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Confidence
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Notes
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredReports.map((report) => (
                  <tr key={report._id} className="hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <User size={16} className="text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {report.createdBy?.name || report.patientName || 'Unknown'}
                          </p>
                          <p className="text-sm text-gray-500">
                            {report.createdBy?.email || ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(report.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getResultBadge(report.prediction)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div
                            className="h-2 rounded-full bg-primary-500"
                            style={{ width: `${(report.confidence || 0) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600">
                          {Math.round((report.confidence || 0) * 100)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {report.doctorNotes ? (
                        <span className="flex items-center gap-1 text-green-600 text-sm">
                          <MessageSquare size={14} />
                          Added
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">No notes</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <button
                        onClick={() => openReport(report)}
                        className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1 ml-auto"
                      >
                        <Eye size={16} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No reports found</h3>
            <p className="text-gray-500">
              {searchTerm || filterResult
                ? 'Try adjusting your search filters'
                : 'No patient reports available yet'}
            </p>
          </div>
        )}
      </main>

      {/* Report Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">AI Analysis Report</h2>
                  <p className="text-gray-500 text-sm mt-1">
                    {formatDate(selectedReport.createdAt)}
                  </p>
                </div>
                {getResultBadge(selectedReport.prediction)}
              </div>

              {/* Patient Info */}
              <div className="bg-gradient-to-br from-blue-50 via-sky-50 to-white rounded-lg p-4 mb-6">
                <h3 className="font-medium text-gray-900 mb-2">Patient Information</h3>
                <dl className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Name</dt>
                    <dd className="font-medium">
                      {selectedReport.createdBy?.name || selectedReport.patientName || 'Unknown'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Email</dt>
                    <dd>{selectedReport.createdBy?.email || 'N/A'}</dd>
                  </div>
                </dl>
              </div>

              {/* AI Results */}
              <div className="mb-6">
                <h3 className="font-medium text-gray-900 mb-3">Analysis Results</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gradient-to-br from-blue-50 via-sky-50 to-white rounded-lg p-4">
                    <p className="text-sm text-gray-500">Classification</p>
                    <p className="text-lg font-semibold capitalize">
                      {selectedReport.prediction}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-blue-50 via-sky-50 to-white rounded-lg p-4">
                    <p className="text-sm text-gray-500">Confidence</p>
                    <p className="text-lg font-semibold">
                      {Math.round((selectedReport.confidence || 0) * 100)}%
                    </p>
                  </div>
                </div>
              </div>

              {/* Image */}
              {selectedReport.imagePath && (
                <div className="mb-6">
                  <h3 className="font-medium text-gray-900 mb-3">Ultrasound Image</h3>
                  <img
                    src={`${import.meta.env.VITE_API_URL || ''}/uploads/${selectedReport.imagePath}`}
                    alt="Ultrasound"
                    className="w-full max-h-64 object-contain rounded-lg bg-gray-100"
                  />
                </div>
              )}

              {/* Grad-CAM */}
              {selectedReport.gradcamPath && (
                <div className="mb-6">
                  <h3 className="font-medium text-gray-900 mb-3">AI Focus Area (Grad-CAM)</h3>
                  <img
                    src={`${import.meta.env.VITE_API_URL || ''}/uploads/${selectedReport.gradcamPath}`}
                    alt="Grad-CAM"
                    className="w-full max-h-64 object-contain rounded-lg bg-gray-100"
                  />
                </div>
              )}

              {/* Doctor Notes */}
              <div className="mb-6">
                <h3 className="font-medium text-gray-900 mb-3">Medical Notes</h3>
                <textarea
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  placeholder="Add your medical notes and diagnosis here..."
                  rows={4}
                  className="input-field"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={closeReport}
                  className="flex-1 btn-secondary"
                >
                  Close
                </button>
                <button
                  onClick={saveNotes}
                  disabled={saving}
                  className="flex-1 btn-primary flex items-center justify-center"
                >
                  {saving ? (
                    <div className="spinner"></div>
                  ) : (
                    <>
                      <MessageSquare size={18} className="mr-2" />
                      Save Notes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientReports;
