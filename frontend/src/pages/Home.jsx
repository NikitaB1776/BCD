import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import {
  Brain,
  Shield,
  Zap,
  FileText,
  Users,
  BarChart3,
  ChevronRight,
  CheckCircle,
  ArrowRight
} from 'lucide-react';

const Home = () => {
  const heroPatternUrl = `url("data:image/svg+xml,%3Csvg%20width='80'%20height='80'%20viewBox='0%200%2080%2080'%20xmlns='http://www.w3.org/2000/svg'%3E%3Cg%20fill='none'%20fill-rule='evenodd'%3E%3Cg%20fill='%23ffffff'%20fill-opacity='0.08'%3E%3Cpath%20d='M0%200h40v40H0V0zm40%2040h40v40H40V40z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`;

  const features = [
    {
      icon: Brain,
      title: 'AI-Powered Analysis',
      description: 'Advanced deep learning models analyze ultrasound images with high accuracy for early detection.'
    },
    {
      icon: Zap,
      title: 'Multimodal Fusion',
      description: 'Combines image analysis with clinical data for comprehensive and accurate predictions.'
    },
    {
      icon: Shield,
      title: 'Explainable AI',
      description: 'Grad-CAM visualizations and feature importance help understand AI decisions.'
    },
    {
      icon: FileText,
      title: 'Automated Reports',
      description: 'Generate professional PDF reports with findings and recommendations instantly.'
    },
    {
      icon: Users,
      title: 'Patient Management',
      description: 'Comprehensive patient records and prediction history at your fingertips.'
    },
    {
      icon: BarChart3,
      title: 'Analytics Dashboard',
      description: 'Track trends, monitor outcomes, and gain insights from your practice data.'
    }
  ];

  const stats = [
    { value: '95%+', label: 'Accuracy Rate' },
    { value: '3', label: 'AI Models' },
    { value: '< 5s', label: 'Analysis Time' },
    { value: '24/7', label: 'Availability' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-teal-50">
      <Navbar />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-700 via-primary-600 to-accent-500 text-white py-24 lg:py-32 overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: heroPatternUrl }}></div>
        <div className="absolute top-20 right-10 w-72 h-72 bg-white/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 left-10 w-96 h-96 bg-accent-400/10 rounded-full blur-3xl"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="animate-fade-in">
              <div className="inline-block mb-4 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full">
                <span className="text-sm font-semibold text-white">🎯 Trusted by Healthcare Professionals</span>
              </div>
              <h1 className="text-5xl lg:text-6xl xl:text-7xl font-extrabold leading-tight mb-6">
                Advanced <span className="text-accent-200">Breast Cancer</span> Detection
              </h1>
              <p className="text-lg lg:text-xl text-white/90 mb-8 leading-relaxed">
                Empowering healthcare with cutting-edge multimodal AI analysis. Combine ultrasound imaging with clinical intelligence for precise, early detection and comprehensive diagnosis support.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center bg-white text-primary-700 font-bold py-4 px-8 rounded-xl hover:bg-gray-100 transition-all shadow-xl hover:shadow-2xl transform hover:scale-105"
                >
                  Get Started Free
                  <ArrowRight size={22} className="ml-2" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center border-2 border-white/40 backdrop-blur-sm text-white font-bold py-4 px-8 rounded-xl hover:bg-white/15 transition-all"
                >
                  Sign In
                </Link>
              </div>
            </div>
            <div className="hidden lg:block">
              <div className="relative">
                <div className="absolute -inset-1 bg-gradient-to-r from-accent-400 to-primary-400 rounded-3xl blur opacity-25"></div>
                <div className="relative bg-white/15 rounded-3xl p-8 backdrop-blur-xl border border-white/30 shadow-2xl">
                  <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 text-left shadow-inner">
                    <div className="flex items-center space-x-2 mb-4">
                      <div className="w-3.5 h-3.5 rounded-full bg-red-500 shadow-lg"></div>
                      <div className="w-3.5 h-3.5 rounded-full bg-yellow-500 shadow-lg"></div>
                      <div className="w-3.5 h-3.5 rounded-full bg-green-500 shadow-lg"></div>
                    </div>
                    <div className="space-y-3 text-sm font-mono">
                      <p className="text-green-400 flex items-center">
                        <span className="mr-2">▸</span> Analyzing ultrasound image...
                      </p>
                      <p className="text-blue-400 flex items-center">
                        <span className="mr-2">▸</span> Running EfficientNetB0 model
                      </p>
                      <p className="text-yellow-400 flex items-center">
                        <span className="mr-2">▸</span> Processing clinical data...
                      </p>
                      <p className="text-purple-400 flex items-center">
                        <span className="mr-2">▸</span> Applying multimodal fusion
                      </p>
                      <div className="pt-2 border-t border-gray-700">
                        <p className="text-green-400 flex items-center text-base">
                          <span className="mr-2">✓</span> Result: <span className="text-white font-bold ml-2 bg-green-500/20 px-3 py-1 rounded-lg">BENIGN (96.7%)</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white/60 backdrop-blur-sm border-y border-blue-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center group">
                <div className="inline-block p-4 rounded-2xl bg-gradient-to-br from-primary-50 to-accent-50 mb-3 group-hover:scale-110 transition-transform">
                  <p className="text-4xl lg:text-5xl font-extrabold bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
                    {stat.value}
                  </p>
                </div>
                <p className="text-gray-700 font-semibold">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-gradient-to-b from-transparent to-white/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <span className="inline-block px-4 py-2 bg-primary-100 text-primary-700 rounded-full text-sm font-bold mb-4">
              ✨ FEATURES
            </span>
            <h2 className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-6">
              Powerful Tools for <span className="gradient-text">Modern Healthcare</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Our comprehensive platform combines cutting-edge AI with intuitive design to support clinical decision-making and improve patient outcomes.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="group bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-custom hover:shadow-custom-lg transition-all duration-300 border border-blue-100 hover:-translate-y-2"
                >
                  <div className="w-14 h-14 bg-gradient-to-br from-primary-100 to-accent-100 rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform shadow-md">
                    <Icon className="text-primary-600" size={28} />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-white/60 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <span className="inline-block px-4 py-2 bg-medical-100 text-medical-700 rounded-full text-sm font-bold mb-4">
              🚀 PROCESS
            </span>
            <h2 className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-6">
              How It Works
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Get AI-powered analysis in three simple, efficient steps
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-12 relative">
            {[
              {
                step: '01',
                title: 'Upload Data',
                description: 'Upload ultrasound images and/or enter clinical measurements.',
                icon: '📤'
              },
              {
                step: '02',
                title: 'AI Analysis',
                description: 'Our multimodal AI models analyze the data in seconds.',
                icon: '🤖'
              },
              {
                step: '03',
                title: 'Get Results',
                description: 'Receive detailed predictions with explainable visualizations.',
                icon: '📊'
              }
            ].map((item, index) => (
              <div key={index} className="relative">
                <div className="text-center group">
                  <div className="relative inline-block mb-6">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary-600 to-accent-600 rounded-full blur-xl opacity-30 group-hover:opacity-50 transition-opacity"></div>
                    <div className="relative w-20 h-20 bg-gradient-to-br from-primary-600 to-accent-600 text-white rounded-full flex items-center justify-center text-3xl font-extrabold mx-auto shadow-xl group-hover:scale-110 transition-transform">
                      {item.icon}
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">
                    {item.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">{item.description}</p>
                </div>
                {index < 2 && (
                  <ChevronRight
                    className="hidden md:block absolute top-10 -right-6 text-primary-300"
                    size={36}
                    strokeWidth={3}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-24 bg-gradient-to-br from-primary-700 via-primary-600 to-accent-500 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: heroPatternUrl }}></div>
        <div className="absolute top-10 left-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 right-20 w-80 h-80 bg-accent-400/10 rounded-full blur-3xl"></div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative">
          <h2 className="text-4xl lg:text-5xl font-extrabold mb-6">
            Ready to Transform Your Practice?
          </h2>
          <p className="text-xl text-white/90 mb-10 max-w-3xl mx-auto leading-relaxed">
            Join healthcare professionals worldwide who are leveraging AI for better patient outcomes and more accurate diagnoses.
          </p>
          <div className="flex flex-col sm:flex-row gap-5 justify-center">
            <Link
              to="/register"
              className="inline-flex items-center justify-center bg-white text-primary-700 font-bold py-4 px-10 rounded-xl hover:bg-gray-100 transition-all shadow-2xl hover:shadow-3xl transform hover:scale-105"
            >
              Start Free Trial
              <ArrowRight size={22} className="ml-2" />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center justify-center border-2 border-white/40 backdrop-blur-sm text-white font-bold py-4 px-10 rounded-xl hover:bg-white/15 transition-all"
            >
              Learn More
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Home;
