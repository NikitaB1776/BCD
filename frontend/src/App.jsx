import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

// Patient Pages
import PatientDashboard from './pages/PatientDashboard';
import SelfTest from './pages/SelfTest';
import FindDoctors from './pages/FindDoctors';
import BookAppointment from './pages/BookAppointment';
import MyAppointments from './pages/MyAppointments';
import History from './pages/History';
import PredictionResult from './pages/PredictionResult';
import Chat from './pages/Chat';

// Doctor Pages
import DoctorDashboard from './pages/DoctorDashboard';
import ManageAvailability from './pages/ManageAvailability';
import AppointmentRequests from './pages/AppointmentRequests';
import DoctorProfile from './pages/DoctorProfile';
import ChatRequests from './pages/ChatRequests';

// Admin Pages
import AdminDashboard from './pages/AdminDashboard';

// Legacy pages (can be accessed by doctors for backward compatibility)
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import Patients from './pages/Patients';
import PatientDetail from './pages/PatientDetail';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#1f2937',
              color: '#fff',
              borderRadius: '12px',
              padding: '16px',
            },
            success: {
              style: {
                background: '#14b8a6',
              },
              iconTheme: {
                primary: '#fff',
                secondary: '#14b8a6',
              },
            },
            error: {
              style: {
                background: '#ef4444',
              },
            },
          }}
        />
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Patient routes */}
          <Route
            path="/patient/dashboard"
            element={
              <ProtectedRoute roles={['patient']}>
                <PatientDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/self-test"
            element={
              <ProtectedRoute roles={['patient']}>
                <SelfTest />
              </ProtectedRoute>
            }
          />
          <Route
            path="/find-doctors"
            element={
              <ProtectedRoute roles={['patient']}>
                <FindDoctors />
              </ProtectedRoute>
            }
          />
          <Route
            path="/book-appointment/:doctorId"
            element={
              <ProtectedRoute roles={['patient']}>
                <BookAppointment />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-appointments"
            element={
              <ProtectedRoute roles={['patient']}>
                <MyAppointments />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-history"
            element={
              <ProtectedRoute roles={['patient']}>
                <History />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat"
            element={
              <ProtectedRoute roles={['patient', 'doctor']}>
                <Chat />
              </ProtectedRoute>
            }
          />

          {/* Doctor routes */}
          <Route
            path="/doctor/dashboard"
            element={
              <ProtectedRoute roles={['doctor']}>
                <DoctorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/manage-availability"
            element={
              <ProtectedRoute roles={['doctor']}>
                <ManageAvailability />
              </ProtectedRoute>
            }
          />
          <Route
            path="/appointment-requests"
            element={
              <ProtectedRoute roles={['doctor']}>
                <AppointmentRequests />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor-profile"
            element={
              <ProtectedRoute roles={['doctor']}>
                <DoctorProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat-requests"
            element={
              <ProtectedRoute roles={['doctor']}>
                <ChatRequests />
              </ProtectedRoute>
            }
          />

          {/* Shared routes (patient and doctor) */}
          <Route
            path="/predictions/:id"
            element={
              <ProtectedRoute roles={['patient', 'doctor', 'admin']}>
                <PredictionResult />
              </ProtectedRoute>
            }
          />

          {/* Legacy doctor routes (backward compatibility) */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute roles={['doctor', 'admin']}>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/upload"
            element={
              <ProtectedRoute roles={['doctor', 'admin']}>
                <Upload />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute roles={['doctor', 'admin']}>
                <History />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patients"
            element={
              <ProtectedRoute roles={['doctor', 'admin']}>
                <Patients />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patients/:id"
            element={
              <ProtectedRoute roles={['doctor', 'admin']}>
                <PatientDetail />
              </ProtectedRoute>
            }
          />
          {/* Admin routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
