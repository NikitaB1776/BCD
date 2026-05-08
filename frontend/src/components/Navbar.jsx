import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Home,
  Upload,
  History,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Shield,
  Calendar,
  Stethoscope,
  Activity,
  User,
  Clock,
  MessageSquare
} from 'lucide-react';
import { useState } from 'react';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // Patient navigation links
  const patientLinks = [
    { path: '/patient/dashboard', label: 'Dashboard', icon: Home },
    { path: '/self-test', label: 'Self Test', icon: Activity },
    { path: '/find-doctors', label: 'Find Doctors', icon: Stethoscope },
    { path: '/my-appointments', label: 'Appointments', icon: Calendar },
    { path: '/my-history', label: 'History', icon: History },
    { path: '/chat', label: 'Chat', icon: MessageSquare },
  ];

  // Doctor navigation links
  const doctorLinks = [
    { path: '/doctor/dashboard', label: 'Dashboard', icon: Home },
    { path: '/manage-availability', label: 'Availability', icon: Clock },
    { path: '/appointment-requests', label: 'Appointments', icon: Calendar },
    { path: '/chat-requests', label: 'Chat Requests', icon: MessageSquare },
    { path: '/chat', label: 'Chat', icon: MessageSquare },
    { path: '/doctor-profile', label: 'Profile', icon: User },
  ];

  // Admin navigation links
  const adminLinks = [
    { path: '/admin', label: 'Dashboard', icon: Shield },
  ];

  // Get links based on user role
  const getNavLinks = () => {
    if (!user) return [];
    switch (user.role) {
      case 'patient':
        return patientLinks;
      case 'doctor':
        return doctorLinks;
      case 'admin':
        return adminLinks;
      default:
        return [];
    }
  };

  const navLinks = getNavLinks();

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white/90 backdrop-blur-md shadow-md border-b border-blue-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2 group">
              <div className="w-11 h-11 bg-gradient-to-br from-primary-600 to-accent-500 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all group-hover:scale-105">
                <span className="text-white font-extrabold text-lg">BC</span>
              </div>
              <span className="text-xl font-extrabold text-gray-900 hidden sm:block">
                Breast<span className="gradient-text">Care</span>AI
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          {isAuthenticated && (
            <div className="hidden md:flex items-center space-x-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`flex items-center space-x-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                      isActive(link.path)
                        ? 'bg-gradient-to-r from-primary-100 to-accent-100 text-primary-700 shadow-sm'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <Icon size={18} />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </div>
          )}

          {/* User Menu */}
          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <div className="hidden md:flex items-center space-x-3">
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900">{user?.name}</p>
                    <p className="text-xs text-gray-500 capitalize font-medium">{user?.role}</p>
                  </div>
                  <div className="w-11 h-11 bg-gradient-to-br from-primary-200 to-accent-200 rounded-xl flex items-center justify-center shadow-md">
                    <span className="text-primary-700 font-bold text-lg">
                      {user?.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="hidden md:flex items-center space-x-1 text-gray-600 hover:text-red-600 transition-colors px-3 py-2 rounded-lg hover:bg-red-50"
                >
                  <LogOut size={18} />
                  <span className="text-sm font-medium">Logout</span>
                </button>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="text-gray-700 hover:text-primary-700 text-sm font-semibold transition-colors"
                >
                  Login
                </Link>
                <Link to="/register" className="btn-primary text-sm !py-2.5 !px-5">
                  Get Started
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            {isAuthenticated && (
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
              >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isAuthenticated && mobileMenuOpen && (
        <div className="md:hidden border-t border-blue-100 bg-white/95 backdrop-blur-md">
          <div className="px-4 py-3 space-y-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                    isActive(link.path)
                      ? 'bg-gradient-to-r from-primary-100 to-accent-100 text-primary-700 shadow-sm'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Icon size={18} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
            <hr className="my-2" />
            <div className="flex items-center justify-between px-3 py-2">
              <div>
                <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-1 text-red-600 hover:text-red-700"
              >
                <LogOut size={18} />
                <span className="text-sm">Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
