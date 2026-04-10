import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { predictionsAPI, appointmentsAPI } from '../services/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import {
  Calendar,
  Clock,
  Users,
  FileText,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Video
} from 'lucide-react';

const DoctorDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    todayAppointments: 0,
    pendingAppointments: 0,
    totalPatients: 0,
    totalPredictions: 0
  });
  const [pendingAppointments, setPendingAppointments] = useState([]);
  const [todayAppointments, setTodayAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      const [predictionsRes, pendingRes, todayRes] = await Promise.allSettled([
        predictionsAPI.getStats(),
        appointmentsAPI.getPendingAppointments(),
        appointmentsAPI.getDoctorAppointments({ date: today })
      ]);

      const predictionStats = predictionsRes.status === 'fulfilled'
        ? (predictionsRes.value.data.stats || {})
        : {};
      const pendingData = pendingRes.status === 'fulfilled'
        ? pendingRes.value.data
        : {};
      const todayData = todayRes.status === 'fulfilled'
        ? todayRes.value.data
        : {};
      const todayCount = typeof todayData.count === 'number'
        ? todayData.count
        : (todayData.appointments || []).length;

      setPendingAppointments(pendingData.appointments || []);
      setTodayAppointments(todayData.appointments || []);
      setStats({
        todayAppointments: todayCount,
        pendingAppointments: pendingData.count || 0,
        totalPatients: predictionStats.total || 0,
        totalPredictions: predictionStats.total || 0
      });

      const failedCalls = [
        predictionsRes.status === 'rejected' ? 'prediction stats' : null,
        pendingRes.status === 'rejected' ? 'pending appointments' : null,
        todayRes.status === 'rejected' ? 'today appointments' : null
      ].filter(Boolean);

      if (failedCalls.length > 0) {
        toast.error(`Some dashboard data could not be loaded: ${failedCalls.join(', ')}`);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error(error.response?.data?.error || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
      completed: 'bg-blue-100 text-blue-800'
    };
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {status}
      </span>
    );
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
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome, Dr. {user?.name}</h1>
          <p className="text-gray-600 mt-1">Here's your practice overview for today</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Link
            to="/manage-availability"
            className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-xl p-6 text-white hover:from-primary-600 hover:to-primary-700 transition-all shadow-lg"
          >
            <Calendar className="w-8 h-8 mb-3" />
            <h3 className="text-lg font-semibold">Manage Availability</h3>
            <p className="text-primary-100 text-sm mt-1">Set your schedule</p>
          </Link>

          <Link
            to="/appointment-requests"
            className="bg-white rounded-xl p-6 border border-gray-200 hover:border-primary-300 hover:shadow-md transition-all relative"
          >
            <Clock className="w-8 h-8 mb-3 text-primary-600" />
            <h3 className="text-lg font-semibold text-gray-900">Appointments</h3>
            <p className="text-gray-500 text-sm mt-1">{stats.pendingAppointments} pending</p>
            {stats.pendingAppointments > 0 && (
              <span className="absolute top-4 right-4 w-3 h-3 bg-red-500 rounded-full"></span>
            )}
          </Link>

          <Link
            to="/doctor-profile"
            className="bg-white rounded-xl p-6 border border-gray-200 hover:border-primary-300 hover:shadow-md transition-all"
          >
            <Users className="w-8 h-8 mb-3 text-primary-600" />
            <h3 className="text-lg font-semibold text-gray-900">My Profile</h3>
            <p className="text-gray-500 text-sm mt-1">Update your info</p>
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Today's Appointments</p>
                <p className="text-2xl font-bold text-gray-900">{stats.todayAppointments}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Requests</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pendingAppointments}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Predictions</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalPredictions}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <FileText className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Patients Seen</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalPatients}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Pending Appointments */}
          <div className="bg-white rounded-xl shadow-sm">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Pending Appointments</h2>
                <Link to="/appointment-requests" className="text-sm text-primary-600 hover:text-primary-700 flex items-center">
                  View all <ArrowRight size={16} className="ml-1" />
                </Link>
              </div>
            </div>
            <div className="divide-y divide-gray-100">
              {pendingAppointments.length > 0 ? (
                pendingAppointments.slice(0, 4).map((apt) => (
                  <div key={apt._id} className="p-4 hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <Users className="w-5 h-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{apt.patientId?.name}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(apt.appointmentDate).toLocaleDateString()} at {apt.startTime}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button className="p-2 text-green-600 hover:bg-green-50 rounded-lg">
                          <CheckCircle className="w-5 h-5" />
                        </button>
                        <button className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                          <AlertCircle className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-gray-500">
                  <Clock className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No pending appointments</p>
                </div>
              )}
            </div>
          </div>

          {/* Today's Schedule */}
          <div className="bg-white rounded-xl shadow-sm">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Today's Schedule</h2>
                <span className="text-sm text-gray-500">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                </span>
              </div>
            </div>
            <div className="divide-y divide-gray-100">
              {todayAppointments.length > 0 ? (
                todayAppointments.map((apt) => (
                  <div key={apt._id} className="p-4 hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="text-center">
                          <p className="text-sm font-semibold text-primary-600">{apt.startTime}</p>
                          <p className="text-xs text-gray-400">{apt.endTime}</p>
                        </div>
                        <div className="h-10 w-px bg-gray-200"></div>
                        <div>
                          <p className="font-medium text-gray-900">{apt.patientId?.name}</p>
                          <p className="text-sm text-gray-500 capitalize">{apt.type}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(apt.status)}
                        {apt.meetingLink && (
                          <a
                            href={apt.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          >
                            <Video className="w-5 h-5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No appointments scheduled for today</p>
                  <Link to="/manage-availability" className="text-primary-600 hover:text-primary-700 text-sm">
                    Set your availability
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DoctorDashboard;
