import { useEffect, useState } from 'react';
import { chatsAPI } from '../services/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import { MessageSquare, CheckCircle, XCircle, User } from 'lucide-react';

const ChatRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const response = await chatsAPI.getDoctorRequests({ status: 'pending' });
      setRequests(response.data.requests || []);
    } catch (error) {
      console.error('Error fetching chat requests:', error);
      toast.error('Failed to load chat requests');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (id) => {
    setProcessingId(id);
    try {
      await chatsAPI.acceptRequest(id);
      toast.success('Chat request accepted');
      fetchRequests();
    } catch (error) {
      console.error('Error accepting chat request:', error);
      toast.error(error.response?.data?.error || 'Failed to accept request');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id) => {
    setProcessingId(id);
    try {
      await chatsAPI.rejectRequest(id);
      toast.success('Chat request rejected');
      fetchRequests();
    } catch (error) {
      console.error('Error rejecting chat request:', error);
      toast.error(error.response?.data?.error || 'Failed to reject request');
    } finally {
      setProcessingId(null);
    }
  };

  const formatDate = (value) => new Date(value).toLocaleString();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Chat Requests</h1>
          <p className="text-gray-600 mt-1">Approve or reject patient chat requests.</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="spinner"></div>
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <MessageSquare className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No pending requests</h3>
            <p className="text-gray-500">You are all caught up.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => (
              <div key={request._id} className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                      <User className="text-primary-600" size={20} />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">
                        {request.patientId?.name || 'Unknown Patient'}
                      </p>
                      <p className="text-sm text-gray-500">
                        {request.patientId?.email || 'N/A'}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Requested: {formatDate(request.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                    Pending
                  </span>
                </div>

                {request.requestNote && (
                  <div className="mt-4 bg-gradient-to-br from-blue-50 via-sky-50 to-white rounded-lg p-3 text-sm text-gray-600">
                    <span className="font-medium text-gray-700">Note:</span> {request.requestNote}
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end gap-3">
                  <button
                    onClick={() => handleReject(request._id)}
                    disabled={processingId === request._id}
                    className="btn-secondary text-red-600 hover:bg-red-50 flex items-center gap-1"
                  >
                    {processingId === request._id ? (
                      <div className="spinner"></div>
                    ) : (
                      <>
                        <XCircle size={16} />
                        Reject
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleAccept(request._id)}
                    disabled={processingId === request._id}
                    className="btn-primary flex items-center gap-1"
                  >
                    {processingId === request._id ? (
                      <div className="spinner"></div>
                    ) : (
                      <>
                        <CheckCircle size={16} />
                        Accept
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default ChatRequests;
