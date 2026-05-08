import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { predictionsAPI, appointmentsAPI } from '../services/api';
import Navbar from '../components/Navbar';
import { 
  Activity, 
  Calendar, 
  FileText, 
  ArrowRight,
  Stethoscope,
  Upload
} from 'lucide-react';

const PatientDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalTests: 0,
    upcomingAppointments: 0,
    recentPrediction: null
  });
  const [recentTests, setRecentTests] = useState([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [predictionsRes, appointmentsRes] = await Promise.all([
        predictionsAPI.getHistory({ limit: 5 }),
        appointmentsAPI.getMyAppointments({ upcoming: 'true', limit: 3 })
      ]);

      setRecentTests(predictionsRes.data.predictions || []);
      setUpcomingAppointments(appointmentsRes.data.appointments || []);
      setStats({
        totalTests: predictionsRes.data.total || 0,
        upcomingAppointments: appointmentsRes.data.total || 0,
        recentPrediction: predictionsRes.data.predictions?.[0] || null
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRiskBadge = (prediction) => {
    const pred = prediction?.toLowerCase();
    if (pred === 'malignant') {
      return <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">High Risk</span>;
    }
    if (pred === 'benign') {
      return <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">Low Risk</span>;
    }
    return <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">Normal</span>;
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
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.name}!</h1>
          <p className="text-gray-600 mt-1">Here's an overview of your health journey</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Link
            to="/self-test"
            className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-xl p-6 text-white hover:from-primary-600 hover:to-primary-700 transition-all shadow-lg"
          >
            <Upload className="w-8 h-8 mb-3" />
            <h3 className="text-lg font-semibold">Take Self Test</h3>
            <p className="text-primary-100 text-sm mt-1">Enter clinical data for AI analysis</p>
            <ArrowRight className="w-5 h-5 mt-3" />
          </Link>

          <Link
            to="/find-doctors"
            className="bg-white rounded-xl p-6 border border-gray-200 hover:border-primary-300 hover:shadow-md transition-all"
          >
            <Stethoscope className="w-8 h-8 mb-3 text-primary-600" />
            <h3 className="text-lg font-semibold text-gray-900">Find Doctors</h3>
            <p className="text-gray-500 text-sm mt-1">Browse and book appointments</p>
            <ArrowRight className="w-5 h-5 mt-3 text-gray-400" />
          </Link>

          <Link
            to="/my-appointments"
            className="bg-white rounded-xl p-6 border border-gray-200 hover:border-primary-300 hover:shadow-md transition-all"
          >
            <Calendar className="w-8 h-8 mb-3 text-primary-600" />
            <h3 className="text-lg font-semibold text-gray-900">My Appointments</h3>
            <p className="text-gray-500 text-sm mt-1">{stats.upcomingAppointments} upcoming</p>
            <ArrowRight className="w-5 h-5 mt-3 text-gray-400" />
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Tests</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalTests}</p>
              </div>
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                <FileText className="w-6 h-6 text-primary-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Upcoming Appointments</p>
                <p className="text-2xl font-bold text-gray-900">{stats.upcomingAppointments}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Latest Test Result</p>
                {stats.recentPrediction ? (
                  <div className="flex items-center gap-3 mt-1">
                    <p className="text-lg font-semibold text-gray-900 capitalize">
                      {stats.recentPrediction.prediction}
                    </p>
                    {getRiskBadge(stats.recentPrediction.prediction)}
                  </div>
                ) : (
                  <p className="text-gray-400">No tests yet</p>
                )}
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Activity className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Tests */}
          <div className="bg-white rounded-xl shadow-sm">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Recent Tests</h2>
                <Link to="/my-history" className="text-sm text-primary-600 hover:text-primary-700">
                  View all
                </Link>
              </div>
            </div>
            <div className="divide-y divide-gray-100">
              {recentTests.length > 0 ? (
                recentTests.map((test) => (
                  <Link key={test._id} to={`/predictions/${test._id}`} className="block p-4 hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 capitalize">{test.prediction}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(test.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-gray-500">
                          {Math.round(test.confidence * 100)}% confidence
                        </span>
                        {getRiskBadge(test.prediction)}
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="p-8 text-center text-gray-500">
                  <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No tests yet</p>
                  <Link to="/self-test" className="text-primary-600 hover:text-primary-700 text-sm">
                    Take your first test
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Upcoming Appointments */}
          <div className="bg-white rounded-xl shadow-sm">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Upcoming Appointments</h2>
                <Link to="/my-appointments" className="text-sm text-primary-600 hover:text-primary-700">
                  View all
                </Link>
              </div>
            </div>
            <div className="divide-y divide-gray-100">
              {upcomingAppointments.length > 0 ? (
                upcomingAppointments.map((apt) => (
                  <div key={apt._id} className="p-4 hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <Stethoscope className="w-5 h-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Dr. {apt.doctorId?.name}</p>
                          <p className="text-sm text-gray-500">{apt.doctorId?.specialization}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          {new Date(apt.appointmentDate).toLocaleDateString()}
                        </p>
                        <p className="text-sm text-gray-500">
                          {apt.startTime} - {apt.endTime}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No upcoming appointments</p>
                  <Link to="/find-doctors" className="text-primary-600 hover:text-primary-700 text-sm">
                    Find a doctor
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

export default PatientDashboard;
