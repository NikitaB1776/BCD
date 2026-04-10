import { useState, useEffect } from 'react';
import { appointmentsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import {
  Calendar,
  Clock,
  User,
  CheckCircle,
  XCircle,
  Video,
  FileText,
  MessageSquare,
  ExternalLink
} from 'lucide-react';

const AppointmentRequests = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const [actionModal, setActionModal] = useState({ open: false, appointment: null, action: '' });
  const [meetingLink, setMeetingLink] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchAppointments();
  }, [activeTab]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      let params = {};
      if (activeTab === 'pending') {
        params.status = 'pending';
      } else if (activeTab === 'confirmed') {
        params.status = 'confirmed';
      } else if (activeTab === 'completed') {
        params.status = 'completed,cancelled,no-show';
      }
      
      const response = await appointmentsAPI.getDoctorAppointments(params);
      setAppointments(response.data.appointments || []);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!meetingLink.trim()) {
      toast.error('Please provide a meeting link');
      return;
    }

    setProcessing(true);
    try {
      await appointmentsAPI.update(actionModal.appointment._id, {
        status: 'confirmed',
        meetingLink: meetingLink.trim()
      });
      toast.success('Appointment confirmed!');
      closeModal();
      fetchAppointments();
    } catch (error) {
      console.error('Error confirming:', error);
      toast.error('Failed to confirm appointment');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    setProcessing(true);
    try {
      await appointmentsAPI.cancel(actionModal.appointment._id, {
        reason: 'Rejected by doctor'
      });
      toast.success('Appointment rejected');
      closeModal();
      fetchAppointments();
    } catch (error) {
      console.error('Error rejecting:', error);
      toast.error('Failed to reject appointment');
    } finally {
      setProcessing(false);
    }
  };

  const handleComplete = async () => {
    setProcessing(true);
    try {
      await appointmentsAPI.update(actionModal.appointment._id, {
        status: 'completed',
        doctorNotes: doctorNotes.trim()
      });
      toast.success('Appointment marked as completed');
      closeModal();
      fetchAppointments();
    } catch (error) {
      console.error('Error completing:', error);
      toast.error('Failed to complete appointment');
    } finally {
      setProcessing(false);
    }
  };

  const openModal = (appointment, action) => {
    setActionModal({ open: true, appointment, action });
    setMeetingLink(appointment.meetingLink || '');
    setDoctorNotes(appointment.doctorNotes || '');
  };

  const closeModal = () => {
    setActionModal({ open: false, appointment: null, action: '' });
    setMeetingLink('');
    setDoctorNotes('');
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800',
      scheduled: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-green-100 text-green-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Appointment Requests</h1>
          <p className="text-gray-600 mt-1">
            Manage patient appointment requests
          </p>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              <button
                onClick={() => setActiveTab('pending')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'pending'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Pending
              </button>
              <button
                onClick={() => setActiveTab('confirmed')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'confirmed'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Confirmed
              </button>
              <button
                onClick={() => setActiveTab('completed')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'completed'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                History
              </button>
            </nav>
          </div>
        </div>

        {/* Appointments List */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="spinner"></div>
          </div>
        ) : appointments.length > 0 ? (
          <div className="space-y-4">
            {appointments.map((appointment) => (
              <div
                key={appointment._id}
                className="bg-white rounded-xl shadow-sm p-6"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <User className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {appointment.patientId?.name || 'Unknown Patient'}
                      </h3>
                      <p className="text-gray-500 text-sm">
                        {appointment.patientId?.email}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar size={14} />
                          {formatDate(appointment.appointmentDate || appointment.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={14} />
                          {appointment.startTime} - {appointment.endTime}
                        </span>
                      </div>
                    </div>
                  </div>
                  {getStatusBadge(appointment.status)}
                </div>

                {appointment.reason && (
                  <div className="mt-4 p-3 bg-gradient-to-br from-blue-50 via-sky-50 to-white rounded-lg">
                    <p className="text-sm">
                      <span className="font-medium text-gray-700">Reason:</span>{' '}
                      <span className="text-gray-600">{appointment.reason}</span>
                    </p>
                    {appointment.notes && (
                      <p className="text-sm mt-1">
                        <span className="font-medium text-gray-700">Notes:</span>{' '}
                        <span className="text-gray-600">{appointment.notes}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* Meeting Link for Confirmed */}
                {appointment.status === 'confirmed' && appointment.meetingLink && (
                  <div className="mt-4 p-3 bg-green-50 rounded-lg flex items-center justify-between">
                    <span className="flex items-center gap-2 text-green-700 text-sm">
                      <Video size={16} />
                      Meeting scheduled
                    </span>
                    <a
                      href={appointment.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary-600 hover:underline flex items-center gap-1"
                    >
                      Open Link <ExternalLink size={12} />
                    </a>
                  </div>
                )}

                {/* Actions */}
                <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end gap-3">
                  {appointment.status === 'pending' && (
                    <>
                      <button
                        onClick={() => openModal(appointment, 'reject')}
                        className="btn-secondary text-red-600 hover:bg-red-50 flex items-center gap-1"
                      >
                        <XCircle size={16} />
                        Reject
                      </button>
                      <button
                        onClick={() => openModal(appointment, 'confirm')}
                        className="btn-primary flex items-center gap-1"
                      >
                        <CheckCircle size={16} />
                        Confirm
                      </button>
                    </>
                  )}
                  {appointment.status === 'confirmed' && (
                    <button
                      onClick={() => openModal(appointment, 'complete')}
                      className="btn-primary flex items-center gap-1"
                    >
                      <CheckCircle size={16} />
                      Mark Complete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <Calendar className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No {activeTab} appointments
            </h3>
            <p className="text-gray-500">
              {activeTab === 'pending'
                ? 'No pending appointment requests at the moment.'
                : activeTab === 'confirmed'
                ? 'No confirmed appointments scheduled.'
                : 'No appointment history yet.'}
            </p>
          </div>
        )}
      </main>

      {/* Action Modal */}
      {actionModal.open && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6">
              {actionModal.action === 'confirm' && (
                <>
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    Confirm Appointment
                  </h2>
                  <p className="text-gray-600 mb-4">
                    Provide a meeting link for the video consultation:
                  </p>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Meeting Link (Zoom/Google Meet) *
                    </label>
                    <input
                      type="url"
                      value={meetingLink}
                      onChange={(e) => setMeetingLink(e.target.value)}
                      placeholder="https://zoom.us/j/..."
                      className="input-field"
                    />
                  </div>
                </>
              )}

              {actionModal.action === 'reject' && (
                <>
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    Reject Appointment
                  </h2>
                  <p className="text-gray-600">
                    Are you sure you want to reject this appointment request?
                  </p>
                </>
              )}

              {actionModal.action === 'complete' && (
                <>
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    Complete Appointment
                  </h2>
                  <p className="text-gray-600 mb-4">
                    Add any notes from the consultation:
                  </p>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Doctor's Notes (Optional)
                    </label>
                    <textarea
                      value={doctorNotes}
                      onChange={(e) => setDoctorNotes(e.target.value)}
                      placeholder="Notes from the consultation..."
                      rows={3}
                      className="input-field"
                    />
                  </div>
                </>
              )}

              {/* Actions */}
              <div className="flex gap-3 mt-6">
                <button
                  onClick={closeModal}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                {actionModal.action === 'confirm' && (
                  <button
                    onClick={handleConfirm}
                    disabled={processing}
                    className="flex-1 btn-primary"
                  >
                    {processing ? <div className="spinner"></div> : 'Confirm'}
                  </button>
                )}
                {actionModal.action === 'reject' && (
                  <button
                    onClick={handleReject}
                    disabled={processing}
                    className="flex-1 bg-red-600 text-white rounded-lg px-4 py-2 hover:bg-red-700"
                  >
                    {processing ? <div className="spinner"></div> : 'Reject'}
                  </button>
                )}
                {actionModal.action === 'complete' && (
                  <button
                    onClick={handleComplete}
                    disabled={processing}
                    className="flex-1 btn-primary"
                  >
                    {processing ? <div className="spinner"></div> : 'Complete'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentRequests;
