import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { availabilityAPI, appointmentsAPI } from '../services/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Stethoscope,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

const BookAppointment = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchDoctorAvailability();
  }, [doctorId]);

  const fetchDoctorAvailability = async () => {
    try {
      setLoading(true);
      if (!doctorId) {
        throw new Error('Missing doctor ID');
      }
      const response = await availabilityAPI.getDoctorAvailability(doctorId);
      setDoctor(response.data.doctor);
      setAvailability(response.data.availability || []);
    } catch (error) {
      console.error('Error fetching availability:', error);
      toast.error(error.response?.data?.error || error.message || 'Failed to load doctor availability');
    } finally {
      setLoading(false);
    }
  };

  const getAvailableDates = () => {
    const dates = [];
    availability.forEach(avail => {
      const slots = avail.slots || avail.timeSlots || [];
      if (slots.some(slot => !slot.isBooked)) {
        dates.push(avail.date);
      }
    });
    return [...new Set(dates)].sort();
  };

  const getAvailableSlots = () => {
    if (!selectedDate) return [];
    const dateAvail = availability.find(
      a => new Date(a.date).toISOString().split('T')[0] === selectedDate
    );
    if (!dateAvail) return [];
    const slots = dateAvail.slots || dateAvail.timeSlots || [];
    return slots.filter(slot => !slot.isBooked);
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleBooking = async () => {
    if (!selectedSlot) {
      toast.error('Please select a time slot');
      return;
    }

    if (!reason.trim()) {
      toast.error('Please provide a reason for the appointment');
      return;
    }

    setBooking(true);

    try {
      const dateAvail = availability.find(
        a => new Date(a.date).toISOString().split('T')[0] === selectedDate
      );

      await appointmentsAPI.create({
        doctorId,
        availabilityId: dateAvail._id,
        slotId: selectedSlot._id,
        reason: reason.trim(),
        notes: notes.trim()
      });

      setSuccess(true);
      toast.success('Appointment booked successfully!');
    } catch (error) {
      console.error('Booking error:', error);
      toast.error(error.response?.data?.error || 'Failed to book appointment');
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
        <Navbar />
        <div className="flex items-center justify-center h-[60vh]">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
        <Navbar />
        <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Appointment Booked!
            </h2>
            <p className="text-gray-600 mb-6">
              Your appointment with Dr. {doctor?.name} has been confirmed for{' '}
              {formatDate(selectedDate)} at {selectedSlot?.startTime}.
            </p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => navigate('/my-appointments')}
                className="btn-primary"
              >
                View My Appointments
              </button>
              <button
                onClick={() => navigate('/patient/dashboard')}
                className="btn-secondary"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const availableDates = getAvailableDates();
  const availableSlots = getAvailableSlots();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate('/find-doctors')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft size={20} className="mr-2" />
          Back to Doctors
        </button>

        {/* Doctor Info */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center">
              <Stethoscope className="w-10 h-10 text-primary-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dr. {doctor?.name}</h1>
              <p className="text-primary-600">{doctor?.specialization || 'General'}</p>
              {doctor?.experience && (
                <p className="text-gray-500 text-sm">{doctor.experience} years experience</p>
              )}
            </div>
            {doctor?.consultationFee && (
              <div className="ml-auto text-right">
                <p className="text-sm text-gray-500">Consultation Fee</p>
                <p className="text-2xl font-bold text-gray-900">₹{doctor.consultationFee}</p>
              </div>
            )}
          </div>
          {doctor?.bio && (
            <p className="mt-4 text-gray-600">{doctor.bio}</p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Date Selection */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-primary-600" />
              Select Date
            </h2>

            {availableDates.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {availableDates.slice(0, 14).map((date) => {
                  const dateStr = new Date(date).toISOString().split('T')[0];
                  const isSelected = selectedDate === dateStr;
                  return (
                    <button
                      key={date}
                      onClick={() => {
                        setSelectedDate(dateStr);
                        setSelectedSlot(null);
                      }}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        isSelected
                          ? 'border-primary-500 bg-primary-50 text-primary-700'
                          : 'border-gray-200 hover:border-primary-300'
                      }`}
                    >
                      <p className="font-medium">
                        {new Date(date).toLocaleDateString('en-US', { weekday: 'short' })}
                      </p>
                      <p className={`text-sm ${isSelected ? 'text-primary-600' : 'text-gray-500'}`}>
                        {new Date(date).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500">No available dates</p>
              </div>
            )}
          </div>

          {/* Time Slot Selection */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2 text-primary-600" />
              Select Time
            </h2>

            {selectedDate ? (
              availableSlots.length > 0 ? (
                <div className="grid grid-cols-3 gap-3">
                  {availableSlots.map((slot) => {
                    const isSelected = selectedSlot?._id === slot._id;
                    return (
                      <button
                        key={slot._id}
                        onClick={() => setSelectedSlot(slot)}
                        className={`p-3 rounded-lg border text-center transition-colors ${
                          isSelected
                            ? 'border-primary-500 bg-primary-50 text-primary-700'
                            : 'border-gray-200 hover:border-primary-300'
                        }`}
                      >
                        <p className="font-medium">{slot.startTime}</p>
                        <p className={`text-xs ${isSelected ? 'text-primary-500' : 'text-gray-400'}`}>
                          to {slot.endTime}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Clock className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500">No available slots on this date</p>
                </div>
              )
            ) : (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500">Select a date first</p>
              </div>
            )}
          </div>
        </div>

        {/* Appointment Details */}
        <div className="bg-white rounded-xl shadow-sm p-6 mt-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Appointment Details</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reason for Visit *
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Consultation about test results, Follow-up visit"
                className="input-field"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Additional Notes (Optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any additional information for the doctor..."
                rows={3}
                className="input-field"
              />
            </div>
          </div>

          {/* Summary */}
          {selectedDate && selectedSlot && (
            <div className="mt-6 p-4 bg-gradient-to-br from-blue-50 via-sky-50 to-white rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2">Booking Summary</h3>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500">Doctor</dt>
                  <dd className="font-medium">Dr. {doctor?.name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Date</dt>
                  <dd className="font-medium">{formatDate(selectedDate)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Time</dt>
                  <dd className="font-medium">{selectedSlot.startTime} - {selectedSlot.endTime}</dd>
                </div>
                {doctor?.consultationFee && (
                  <div className="flex justify-between pt-2 border-t">
                    <dt className="text-gray-700 font-medium">Total Fee</dt>
                    <dd className="font-bold text-primary-600">₹{doctor.consultationFee}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          <button
            onClick={handleBooking}
            disabled={!selectedSlot || !reason.trim() || booking}
            className="w-full btn-primary mt-6 py-3 flex items-center justify-center"
          >
            {booking ? (
              <>
                <div className="spinner mr-2"></div>
                Booking...
              </>
            ) : (
              'Confirm Booking'
            )}
          </button>
        </div>
      </main>
    </div>
  );
};

export default BookAppointment;
