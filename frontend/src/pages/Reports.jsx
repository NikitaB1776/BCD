import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { reportsAPI } from '../services/api';
import {
  FileText,
  Download,
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Clock,
  PenTool
} from 'lucide-react';
import toast from 'react-hot-toast';

const Reports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchReports();
  }, [page]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const response = await reportsAPI.getAll({ page, limit: 10 });
      setReports(response.data.reports);
      setTotalPages(response.data.pages);
    } catch (error) {
      console.error('Error fetching reports:', error);
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (reportId) => {
    try {
      const response = await reportsAPI.downloadPDF(reportId);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `report-${reportId}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success('Report downloaded');
    } catch (error) {
      console.error('Error downloading report:', error);
      toast.error('Failed to download report');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this report?')) return;
    try {
      await reportsAPI.delete(id);
      toast.success('Report deleted');
      fetchReports();
    } catch (error) {
      console.error('Error deleting report:', error);
      toast.error('Failed to delete report');
    }
  };

  const handleSign = async (id) => {
    try {
      await reportsAPI.sign(id);
      toast.success('Report signed');
      fetchReports();
    } catch (error) {
      console.error('Error signing report:', error);
      toast.error('Failed to sign report');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'signed':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircle size={12} className="mr-1" />
            Signed
          </span>
        );
      case 'final':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            Final
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <Clock size={12} className="mr-1" />
            Draft
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        </div>

        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="spinner"></div>
            </div>
          ) : reports.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="mx-auto text-gray-300 mb-4" size={48} />
              <p className="text-gray-500 mb-4">No reports generated yet</p>
              <Link to="/history" className="btn-primary">
                View Predictions
              </Link>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-br from-blue-50 via-sky-50 to-white border-b">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Report ID
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Patient
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Prediction
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Created
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {reports.map((report) => (
                      <tr key={report._id} className="hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white">
                        <td className="px-4 py-4 text-sm font-medium text-gray-900">
                          {report.reportId}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-700">
                          {report.patientId?.name || 'N/A'}
                        </td>
                        <td className="px-4 py-4">
                          <span className={`text-sm font-medium ${
                            report.predictionId?.prediction?.toLowerCase() === 'malignant'
                              ? 'text-red-600'
                              : 'text-green-600'
                          }`}>
                            {report.predictionId?.prediction || 'N/A'}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          {getStatusBadge(report.status)}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-500">
                          {new Date(report.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={() => handleDownload(report._id)}
                              className="p-2 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-gray-100"
                              title="Download PDF"
                            >
                              <Download size={18} />
                            </button>
                            {report.status === 'draft' && (
                              <button
                                onClick={() => handleSign(report._id)}
                                className="p-2 text-gray-400 hover:text-green-600 rounded-lg hover:bg-gray-100"
                                title="Sign Report"
                              >
                                <PenTool size={18} />
                              </button>
                            )}
                            {report.status !== 'signed' && (
                              <button
                                onClick={() => handleDelete(report._id)}
                                className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-100"
                                title="Delete"
                              >
                                <Trash2 size={18} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t">
                  <p className="text-sm text-gray-500">Page {page} of {totalPages}</p>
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

export default Reports;
