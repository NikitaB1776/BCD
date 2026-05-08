import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { predictionsAPI } from '../services/api';
import {
  Search,
  Filter,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Download,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Info
} from 'lucide-react';
import toast from 'react-hot-toast';

const History = () => {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    prediction: '',
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    fetchHistory();
  }, [page, filters]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const response = await predictionsAPI.getHistory({
        page,
        limit: 10,
        ...filters
      });
      setPredictions(response.data.predictions);
      setTotalPages(response.data.pages);
    } catch (error) {
      console.error('Error fetching history:', error);
      toast.error('Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this prediction?')) return;

    try {
      await predictionsAPI.delete(id);
      toast.success('Prediction deleted');
      fetchHistory();
    } catch (error) {
      console.error('Error deleting prediction:', error);
      toast.error('Failed to delete prediction');
    }
  };

  const handleDownload = async (predictionId, fileId) => {
    try {
      const response = await predictionsAPI.downloadReport(predictionId);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `prediction-${fileId || predictionId}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success('Report downloaded');
    } catch (error) {
      console.error('Error downloading report:', error);
      toast.error('Failed to download report');
    }
  };

  const getPredictionIcon = (pred) => {
    const p = pred?.toLowerCase();
    if (p === 'malignant' || p === 'm') {
      return <AlertTriangle className="text-red-500" size={18} />;
    } else if (p === 'benign' || p === 'b') {
      return <CheckCircle className="text-green-500" size={18} />;
    }
    return <Info className="text-blue-500" size={18} />;
  };

  const getPredictionBadge = (pred) => {
    const p = pred?.toLowerCase();
    if (p === 'malignant' || p === 'm') {
      return 'badge-malignant';
    } else if (p === 'benign' || p === 'b') {
      return 'badge-benign';
    }
    return 'badge-normal';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Prediction History</h1>

        {/* Filters */}
        <div className="card mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Filter by Result
              </label>
              <select
                value={filters.prediction}
                onChange={(e) => setFilters({ ...filters, prediction: e.target.value })}
                className="input-field"
              >
                <option value="">All Results</option>
                <option value="benign">Benign</option>
                <option value="malignant">Malignant</option>
                <option value="normal">Normal</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => setFilters({ prediction: '', startDate: '', endDate: '' })}
                className="btn-secondary w-full"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Results Table */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="spinner"></div>
            </div>
          ) : predictions.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">No predictions found</p>
              <Link to="/upload" className="btn-primary">
                Make First Prediction
              </Link>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-br from-blue-50 via-sky-50 to-white border-b">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Patient
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Result
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Confidence
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {predictions.map((pred) => (
                      <tr key={pred._id} className="hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white">
                        <td className="px-4 py-4">
                          <div className="flex items-center">
                            {getPredictionIcon(pred.prediction)}
                            <div className="ml-3">
                              <p className="font-medium text-gray-900">
                                {pred.patientId?.name || 'Unknown Patient'}
                              </p>
                              <p className="text-sm text-gray-500">
                                {pred.patientId?.patientId || '-'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className={getPredictionBadge(pred.prediction)}>
                            {pred.prediction}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-700">
                          {(pred.confidence * 100).toFixed(1)}%
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-500 capitalize">
                          {pred.fusionType?.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-500">
                          {new Date(pred.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={() => handleDownload(pred._id, pred.predictionId)}
                              className="p-2 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-gray-100"
                              title="Download report"
                            >
                              <Download size={18} />
                            </button>
                            <Link
                              to={`/predictions/${pred._id}`}
                              className="p-2 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-gray-100"
                            >
                              <Eye size={18} />
                            </Link>
                            <button
                              onClick={() => handleDelete(pred._id)}
                              className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-100"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t">
                  <p className="text-sm text-gray-500">
                    Page {page} of {totalPages}
                  </p>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                      className="p-2 rounded-lg border hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      onClick={() => setPage(page + 1)}
                      disabled={page === totalPages}
                      className="p-2 rounded-lg border hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default History;
