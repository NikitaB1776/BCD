import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { appointmentsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import {
  Calendar,
  Clock,
  Stethoscope,
  Video,
  X,
  ExternalLink,
  CheckCircle,
  AlertCircle,
  Search
} from 'lucide-react';

const MyAppointments = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    fetchAppointments();
  }, [activeTab]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const params = activeTab === 'upcoming'
        ? { upcoming: true }
        : { status: 'completed,cancelled,no-show' };
      const response = await appointmentsAPI.getPatientAppointments(params);
      setAppointments(response.data.appointments || []);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (appointmentId) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;

    setCancellingId(appointmentId);
    try {
      await appointmentsAPI.cancel(appointmentId, { reason: 'Cancelled by patient' });
      toast.success('Appointment cancelled');
      fetchAppointments();
    } catch (error) {
      console.error('Cancel error:', error);
      toast.error(error.response?.data?.error || 'Failed to cancel appointment');
    } finally {
      setCancellingId(null);
    }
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
      scheduled: 'bg-blue-100 text-blue-800',
      confirmed: 'bg-green-100 text-green-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800',
      'no-show': 'bg-yellow-100 text-yellow-800'
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || styles.scheduled}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Appointments</h1>
            <p className="text-gray-600 mt-1">
              View and manage your appointments
            </p>
          </div>
          <Link to="/find-doctors" className="btn-primary">
            Book New Appointment
          </Link>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              <button
                onClick={() => setActiveTab('upcoming')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'upcoming'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Upcoming
              </button>
              <button
                onClick={() => setActiveTab('past')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'past'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Past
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
                    <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Stethoscope className="w-6 h-6 text-primary-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        Dr. {appointment.doctorId?.name || 'Unknown'}
                      </h3>
                      <p className="text-primary-600 text-sm">
                        {appointment.doctorId?.specialization || 'General'}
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
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Reason:</span> {appointment.reason}
                    </p>
                  </div>
                )}

                {/* Meeting Link */}
                {appointment.meetingLink && appointment.status === 'confirmed' && (
                  <div className="mt-4 p-3 bg-green-50 rounded-lg flex items-center justify-between">
                    <span className="flex items-center gap-2 text-green-700">
                      <Video size={18} />
                      Video consultation available
                    </span>
                    <a
                      href={appointment.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary text-sm py-1 px-3 flex items-center gap-1"
                    >
                      Join Meeting <ExternalLink size={14} />
                    </a>
                  </div>
                )}

                {/* Actions */}
                {(appointment.status === 'pending' || appointment.status === 'confirmed') && (
                  <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
                    <button
                      onClick={() => handleCancel(appointment._id)}
                      disabled={cancellingId === appointment._id}
                      className="btn-secondary text-red-600 hover:bg-red-50 flex items-center gap-1"
                    >
                      {cancellingId === appointment._id ? (
                        <div className="spinner"></div>
                      ) : (
                        <>
                          <X size={16} />
                          Cancel Appointment
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Completion Notes */}
                {appointment.status === 'completed' && appointment.doctorNotes && (
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <span className="font-medium">Doctor's Notes:</span> {appointment.doctorNotes}
                    </p>
                  </div>
                )}

                {/* Cancellation Reason */}
                {appointment.status === 'cancelled' && appointment.cancellationReason && (
                  <div className="mt-4 p-3 bg-red-50 rounded-lg">
                    <p className="text-sm text-red-700">
                      <span className="font-medium">Cancelled:</span> {appointment.cancellationReason}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <Calendar className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No {activeTab} appointments
            </h3>
            <p className="text-gray-500 mb-4">
              {activeTab === 'upcoming'
                ? "You don't have any upcoming appointments scheduled."
                : "You don't have any past appointments yet."}
            </p>
            {activeTab === 'upcoming' && (
              <Link to="/find-doctors" className="btn-primary">
                Book an Appointment
              </Link>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyAppointments;
