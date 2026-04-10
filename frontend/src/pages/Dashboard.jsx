import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { predictionsAPI, patientsAPI } from '../services/api';
import {
  Upload,
  Users,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowRight,
  Activity
} from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentPredictions, setRecentPredictions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, historyRes] = await Promise.all([
        predictionsAPI.getStats(),
        predictionsAPI.getHistory({ limit: 5 })
      ]);

      setStats(statsRes.data.stats);
      setRecentPredictions(historyRes.data.predictions);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const predictionChartData = {
    labels: ['Benign', 'Malignant', 'Normal'],
    datasets: [{
      data: stats ? [stats.benign, stats.malignant, stats.normal] : [0, 0, 0],
      backgroundColor: ['#22c55e', '#ef4444', '#3b82f6'],
      borderWidth: 0
    }]
  };

  const chartOptions = {
    plugins: {
      legend: {
        position: 'bottom'
      }
    },
    cutout: '60%'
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, Dr. {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-gray-600">Here's an overview of your diagnostic activity</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Link to="/upload" className="card-hover flex items-center space-x-4 group">
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center group-hover:bg-primary-200 transition-colors">
              <Upload className="text-primary-600" size={24} />
            </div>
            <div>
              <p className="font-medium text-gray-900">New Scan</p>
              <p className="text-sm text-gray-500">Upload & analyze</p>
            </div>
          </Link>

          <Link to="/patients" className="card-hover flex items-center space-x-4 group">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
              <Users className="text-blue-600" size={24} />
            </div>
            <div>
              <p className="font-medium text-gray-900">Patients</p>
              <p className="text-sm text-gray-500">Manage records</p>
            </div>
          </Link>

          <Link to="/history" className="card-hover flex items-center space-x-4 group">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center group-hover:bg-green-200 transition-colors">
              <Clock className="text-green-600" size={24} />
            </div>
            <div>
              <p className="font-medium text-gray-900">History</p>
              <p className="text-sm text-gray-500">Past predictions</p>
            </div>
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Predictions</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.total || 0}</p>
              </div>
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                <Activity className="text-gray-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Benign Cases</p>
                <p className="text-2xl font-bold text-green-600">{stats?.benign || 0}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="text-green-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Malignant Cases</p>
                <p className="text-2xl font-bold text-red-600">{stats?.malignant || 0}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="text-red-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Avg. Confidence</p>
                <p className="text-2xl font-bold text-blue-600">
                  {stats?.avgConfidence ? `${(stats.avgConfidence * 100).toFixed(1)}%` : 'N/A'}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <TrendingUp className="text-blue-600" size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Charts and Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Prediction Distribution */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Prediction Distribution</h3>
            <div className="h-64 flex items-center justify-center">
              {stats?.total > 0 ? (
                <Doughnut data={predictionChartData} options={chartOptions} />
              ) : (
                <p className="text-gray-500">No predictions yet</p>
              )}
            </div>
          </div>

          {/* Recent Predictions */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Recent Predictions</h3>
              <Link to="/history" className="text-sm text-primary-600 hover:text-primary-700 flex items-center">
                View all <ArrowRight size={16} className="ml-1" />
              </Link>
            </div>

            {recentPredictions.length > 0 ? (
              <div className="space-y-3">
                {recentPredictions.map((pred) => (
                  <Link
                    key={pred._id}
                    to={`/predictions/${pred._id}`}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-2 h-2 rounded-full ${
                        pred.prediction.toLowerCase() === 'malignant' ? 'bg-red-500' :
                        pred.prediction.toLowerCase() === 'benign' ? 'bg-green-500' : 'bg-blue-500'
                      }`}></div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {pred.patientId?.name || 'Unknown Patient'}
                        </p>
                        <p className="text-sm text-gray-500">
                          {new Date(pred.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`text-sm font-medium ${
                        pred.prediction.toLowerCase() === 'malignant' ? 'text-red-600' :
                        pred.prediction.toLowerCase() === 'benign' ? 'text-green-600' : 'text-blue-600'
                      }`}>
                        {pred.prediction}
                      </span>
                      <p className="text-xs text-gray-500">
                        {(pred.confidence * 100).toFixed(1)}%
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">No predictions yet</p>
                <Link to="/upload" className="btn-primary inline-flex items-center">
                  <Upload size={18} className="mr-2" />
                  Make First Prediction
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
