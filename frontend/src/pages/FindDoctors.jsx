import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { availabilityAPI, chatsAPI } from '../services/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import {
  Search,
  Stethoscope,
  Clock,
  Calendar,
  ArrowRight,
  MessageSquare
} from 'lucide-react';

const FindDoctors = () => {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [chatModal, setChatModal] = useState({ open: false, doctor: null });
  const [chatNote, setChatNote] = useState('');
  const [sendingChatRequest, setSendingChatRequest] = useState(false);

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

  const openChatModal = (doctor) => {
    setChatModal({ open: true, doctor });
    setChatNote('');
  };

  const closeChatModal = () => {
    setChatModal({ open: false, doctor: null });
    setChatNote('');
  };

  const handleRequestChat = async () => {
    if (!chatModal.doctor?._id) return;
    setSendingChatRequest(true);
    try {
      await chatsAPI.requestChat({
        doctorId: chatModal.doctor._id,
        note: chatNote.trim() || undefined
      });
      toast.success('Chat request sent');
      closeChatModal();
    } catch (error) {
      console.error('Error sending chat request:', error);
      toast.error(error.response?.data?.error || 'Failed to send chat request');
    } finally {
      setSendingChatRequest(false);
    }
  };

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
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => navigate(`/book-appointment/${doctor._id}`)}
                      className="w-full btn-primary flex items-center justify-center"
                    >
                      Book Appointment
                      <ArrowRight size={16} className="ml-2" />
                    </button>
                    <button
                      onClick={() => openChatModal(doctor)}
                      className="w-full btn-secondary flex items-center justify-center"
                    >
                      <MessageSquare size={16} className="mr-2" />
                      Request Chat
                    </button>
                  </div>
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

      {chatModal.open && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900">Request Chat</h2>
              <p className="text-gray-600 text-sm mt-1">
                Send a chat request to Dr. {chatModal.doctor?.name}
              </p>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message (optional)
                </label>
                <textarea
                  value={chatNote}
                  onChange={(e) => setChatNote(e.target.value)}
                  placeholder="Share a brief reason for the chat request..."
                  rows={3}
                  className="input-field"
                />
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={closeChatModal}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRequestChat}
                  disabled={sendingChatRequest}
                  className="flex-1 btn-primary"
                >
                  {sendingChatRequest ? <div className="spinner"></div> : 'Send Request'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FindDoctors;
