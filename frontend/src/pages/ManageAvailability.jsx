import { useState, useEffect } from 'react';
import { availabilityAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import {
  Calendar,
  Clock,
  Plus,
  Trash2,
  Copy,
  Save,
  AlertCircle
} from 'lucide-react';

const ManageAvailability = () => {
  const { user } = useAuth();
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSlot, setNewSlot] = useState({
    date: '',
    startTime: '09:00',
    endTime: '10:00',
    slotDuration: 30,
    isRecurring: false,
    recurringDays: [],
    recurringEndDate: ''
  });

  useEffect(() => {
    fetchAvailability();
  }, []);

  const fetchAvailability = async () => {
    try {
      setLoading(true);
      const response = await availabilityAPI.getMyAvailability();
      setAvailability(response.data.availability || []);
    } catch (error) {
      console.error('Error fetching availability:', error);
      toast.error('Failed to load availability');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSlot = async () => {
    if (!newSlot.date) {
      toast.error('Please select a date');
      return;
    }

    const slots = generateTimeSlots(newSlot.startTime, newSlot.endTime, newSlot.slotDuration);
    if (slots.length === 0) {
      toast.error('Please choose a valid time range and slot duration');
      return;
    }

    setSaving(true);
    try {
      if (newSlot.isRecurring) {
        if (!newSlot.recurringEndDate) {
          toast.error('Please select a recurring end date');
          return;
        }

        if (!newSlot.recurringDays || newSlot.recurringDays.length === 0) {
          toast.error('Please select at least one weekday for recurrence');
          return;
        }

        // UI uses Monday-first indexes [0..6], backend expects JS day indexes [0=Sun..6=Sat].
        const uiToJsDayMap = [1, 2, 3, 4, 5, 6, 0];
        const weeklySchedule = {};
        newSlot.recurringDays.forEach((uiDay) => {
          const jsDay = uiToJsDayMap[uiDay];
          weeklySchedule[jsDay] = { slots };
        });

        await availabilityAPI.createRecurring({
          weeklySchedule,
          startDate: newSlot.date,
          endDate: newSlot.recurringEndDate
        });
      } else {
        await availabilityAPI.create({
          date: newSlot.date,
          slots
        });
      }
      
      toast.success('Availability added successfully');
      setShowAddModal(false);
      setNewSlot({
        date: '',
        startTime: '09:00',
        endTime: '10:00',
        slotDuration: 30,
        isRecurring: false,
        recurringDays: [],
        recurringEndDate: ''
      });
      fetchAvailability();
    } catch (error) {
      console.error('Error adding availability:', error);
      toast.error(error.response?.data?.error || 'Failed to add availability');
    } finally {
      setSaving(false);
    }
  };

  const generateTimeSlots = (start, end, duration) => {
    const slots = [];
    let current = timeToMinutes(start);
    const endMin = timeToMinutes(end);

    while (current < endMin) {
      const slotEnd = current + duration;
      if (slotEnd <= endMin) {
        slots.push({
          startTime: minutesToTime(current),
          endTime: minutesToTime(slotEnd)
        });
      }
      current = slotEnd;
    }
    return slots;
  };

  const timeToMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const minutesToTime = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  const handleDelete = async (availabilityId) => {
    if (!confirm('Delete this availability slot?')) return;

    try {
      await availabilityAPI.delete(availabilityId);
      toast.success('Availability deleted');
      fetchAvailability();
    } catch (error) {
      console.error('Error deleting:', error);
      toast.error('Failed to delete availability');
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const groupByDate = () => {
    const grouped = {};
    availability.forEach(avail => {
      const dateKey = new Date(avail.date).toISOString().split('T')[0];
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(avail);
    });
    return Object.entries(grouped).sort(([a], [b]) => new Date(a) - new Date(b));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Manage Availability</h1>
            <p className="text-gray-600 mt-1">
              Set your available time slots for patient appointments
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus size={20} />
            Add Availability
          </button>
        </div>

        {/* Availability List */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="spinner"></div>
          </div>
        ) : groupByDate().length > 0 ? (
          <div className="space-y-6">
            {groupByDate().map(([date, slots]) => (
              <div key={date} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="bg-gradient-to-br from-blue-50 via-sky-50 to-white px-6 py-4 border-b border-gray-100">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    <Calendar size={18} className="text-primary-600" />
                    {formatDate(date)}
                  </h3>
                </div>
                <div className="p-6">
                  {slots.map((avail) => (
                    <div key={avail._id} className="mb-4 last:mb-0">
                      <div className="flex flex-wrap gap-2">
                        {(avail.slots || avail.timeSlots || []).map((slot, idx) => (
                          <div
                            key={idx}
                            className={`px-3 py-2 rounded-lg border text-sm flex items-center gap-2 ${
                              slot.isBooked
                                ? 'bg-gray-100 border-gray-200 text-gray-500'
                                : 'bg-green-50 border-green-200 text-green-700'
                            }`}
                          >
                            <Clock size={14} />
                            {slot.startTime} - {slot.endTime}
                            {slot.isBooked && (
                              <span className="text-xs bg-gray-200 px-1.5 py-0.5 rounded">
                                Booked
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex justify-end">
                        <button
                          onClick={() => handleDelete(avail._id)}
                          className="text-red-600 hover:text-red-700 text-sm flex items-center gap-1"
                        >
                          <Trash2 size={14} />
                          Delete Day
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <Calendar className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No availability set</h3>
            <p className="text-gray-500 mb-4">
              Add your available time slots so patients can book appointments with you.
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="btn-primary"
            >
              Add Availability
            </button>
          </div>
        )}
      </main>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Add Availability</h2>

              <div className="space-y-4">
                {/* Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={newSlot.date}
                    onChange={(e) => setNewSlot({ ...newSlot, date: e.target.value })}
                    min={new Date().toISOString().split('T')[0]}
                    className="input-field"
                  />
                </div>

                {/* Time Range */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={newSlot.startTime}
                      onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      value={newSlot.endTime}
                      onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                {/* Slot Duration */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Slot Duration (minutes)
                  </label>
                  <select
                    value={newSlot.slotDuration}
                    onChange={(e) => setNewSlot({ ...newSlot, slotDuration: parseInt(e.target.value) })}
                    className="input-field"
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>1 hour</option>
                  </select>
                </div>

                {/* Recurring */}
                <div className="pt-4 border-t">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newSlot.isRecurring}
                      onChange={(e) => setNewSlot({ ...newSlot, isRecurring: e.target.checked })}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">
                      Recurring schedule
                    </span>
                  </label>
                </div>

                {newSlot.isRecurring && (
                  <>
                    {/* Days of Week */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Repeat on
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {weekDays.map((day, idx) => (
                          <button
                            key={day}
                            type="button"
                            onClick={() => {
                              const days = newSlot.recurringDays.includes(idx)
                                ? newSlot.recurringDays.filter(d => d !== idx)
                                : [...newSlot.recurringDays, idx];
                              setNewSlot({ ...newSlot, recurringDays: days });
                            }}
                            className={`px-3 py-1 rounded-full text-sm ${
                              newSlot.recurringDays.includes(idx)
                                ? 'bg-primary-100 text-primary-700 border-primary-300'
                                : 'bg-gray-100 text-gray-600 border-gray-200'
                            } border`}
                          >
                            {day.slice(0, 3)}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* End Date */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Repeat until
                      </label>
                      <input
                        type="date"
                        value={newSlot.recurringEndDate}
                        onChange={(e) => setNewSlot({ ...newSlot, recurringEndDate: e.target.value })}
                        min={newSlot.date || new Date().toISOString().split('T')[0]}
                        className="input-field"
                      />
                    </div>
                  </>
                )}

                {/* Preview */}
                {newSlot.date && newSlot.startTime && newSlot.endTime && (
                  <div className="mt-4 p-3 bg-gradient-to-br from-blue-50 via-sky-50 to-white rounded-lg">
                    <p className="text-sm text-gray-600">
                      <strong>Preview:</strong>{' '}
                      {generateTimeSlots(newSlot.startTime, newSlot.endTime, newSlot.slotDuration).length} slots
                      of {newSlot.slotDuration} minutes each
                    </p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddSlot}
                  disabled={saving || !newSlot.date}
                  className="flex-1 btn-primary flex items-center justify-center"
                >
                  {saving ? (
                    <div className="spinner"></div>
                  ) : (
                    <>
                      <Save size={18} className="mr-2" />
                      Save
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageAvailability;
