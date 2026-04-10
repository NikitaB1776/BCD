import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { availabilityAPI } from '../services/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import {
  Search,
  Stethoscope,
  Star,
  MapPin,
  Clock,
  Calendar,
  ArrowRight,
  Filter
} from 'lucide-react';

const FindDoctors = () => {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    fetchDoctors();
  }, [specialization, selectedDate]);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const params = {};
      if (specialization) params.specialization = specialization;
      if (selectedDate) params.date = selectedDate;
      
      const response = await availabilityAPI.getAvailableDoctors(params);
      setDoctors(response.data.doctors || []);
    } catch (error) {
      console.error('Error fetching doctors:', error);
      toast.error('Failed to load doctors');
    } finally {
      setLoading(false);
    }
  };

  const filteredDoctors = doctors.filter(doctor =>
    doctor.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doctor.specialization?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const specializations = [
    'Oncology',
    'Radiology',
    'General Surgery',
    'Breast Surgery',
    'Internal Medicine',
    'Pathology'
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Find a Doctor</h1>
          <p className="text-gray-600 mt-1">
            Browse available doctors and book an appointment
          </p>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="md:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name or specialization..."
                  className="input-field pl-10"
                />
              </div>
            </div>

            {/* Specialization Filter */}
            <div>
              <select
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                className="input-field"
              >
                <option value="">All Specializations</option>
                {specializations.map((spec) => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>
            </div>

            {/* Date Filter */}
            <div>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="spinner"></div>
          </div>
        ) : filteredDoctors.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDoctors.map((doctor) => (
              <div
                key={doctor._id}
                className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                      {doctor.profileImage ? (
                        <img
                          src={doctor.profileImage}
                          alt={doctor.name}
                          className="w-16 h-16 rounded-full object-cover"
                        />
                      ) : (
                        <Stethoscope className="w-8 h-8 text-primary-600" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">Dr. {doctor.name}</h3>
                      <p className="text-primary-600 text-sm">{doctor.specialization || 'General'}</p>
                      {doctor.experience && (
                        <p className="text-gray-500 text-sm mt-1">
                          {doctor.experience} years experience
                        </p>
                      )}
                    </div>
                  </div>

                  {doctor.bio && (
                    <p className="text-gray-600 text-sm mt-4 line-clamp-2">
                      {doctor.bio}
                    </p>
                  )}

                  <div className="mt-4 flex items-center gap-4 text-sm text-gray-500">
                    {doctor.consultationFee && (
                      <span className="flex items-center gap-1">
                        <span className="font-medium text-gray-900">₹{doctor.consultationFee}</span>
                        /consultation
                      </span>
                    )}
                    {doctor.hasAvailability !== undefined && (
                      <span className={`flex items-center gap-1 ${doctor.hasAvailability ? 'text-green-600' : 'text-gray-400'}`}>
                        <Clock size={14} />
                        {doctor.hasAvailability ? `${doctor.availableSlots} slots` : 'No slots'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="px-6 py-4 bg-gradient-to-br from-blue-50 via-sky-50 to-white border-t border-gray-100">
                  <button
                    onClick={() => navigate(`/book-appointment/${doctor._id}`)}
                    className="w-full btn-primary flex items-center justify-center"
                  >
                    Book Appointment
                    <ArrowRight size={16} className="ml-2" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <Stethoscope className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No doctors found</h3>
            <p className="text-gray-500 mb-4">
              {searchTerm || specialization || selectedDate
                ? 'Try adjusting your search filters'
                : 'No doctors are currently available'}
            </p>
            {(searchTerm || specialization || selectedDate) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSpecialization('');
                  setSelectedDate('');
                }}
                className="btn-secondary"
              >
                Clear Filters
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default FindDoctors;
