import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { adminAPI } from '../services/api';
import {
  Users,
  Activity,
  AlertTriangle,
  CheckCircle,
  Shield,
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  UserCheck,
  UserX,
  Stethoscope,
  Calendar
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [pendingDoctors, setPendingDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('users'); // users, doctors (removed overview)
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [processingDoctor, setProcessingDoctor] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'patient'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [usersRes, pendingRes] = await Promise.all([
        adminAPI.getUsers({ limit: 50 }),
        adminAPI.getPendingDoctors().catch(() => ({ data: { doctors: [] } }))
      ]);
      setUsers(usersRes.data.users);
      setPendingDoctors(pendingRes.data.doctors || []);
    } catch (error) {
      console.error('Error fetching admin data:', error);
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveDoctor = async (doctorId) => {
    setProcessingDoctor(doctorId);
    try {
      await adminAPI.approveDoctor(doctorId);
      toast.success('Doctor approved successfully');
      fetchData();
    } catch (error) {
      console.error('Error approving doctor:', error);
      toast.error('Failed to approve doctor');
    } finally {
      setProcessingDoctor(null);
    }
  };

  const handleRejectDoctor = async (doctorId) => {
    if (!confirm('Are you sure you want to reject this doctor registration?')) return;
    setProcessingDoctor(doctorId);
    try {
      await adminAPI.rejectDoctor(doctorId);
      toast.success('Doctor rejected');
      fetchData();
    } catch (error) {
      console.error('Error rejecting doctor:', error);
      toast.error('Failed to reject doctor');
    } finally {
      setProcessingDoctor(null);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await adminAPI.updateUser(editingUser._id, {
          name: userForm.name,
          role: userForm.role
        });
        toast.success('User updated');
      } else {
        await adminAPI.createUser(userForm);
        toast.success('User created');
      }
      setShowUserModal(false);
      resetUserForm();
      fetchData();
    } catch (error) {
      console.error('Error saving user:', error);
      toast.error(error.response?.data?.error || 'Failed to save user');
    }
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Are you sure you want to deactivate this user?')) return;
    try {
      await adminAPI.deleteUser(id);
      toast.success('User deactivated');
      fetchData();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Failed to delete user');
    }
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setUserForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role
    });
    setShowUserModal(true);
  };

  const resetUserForm = () => {
    setUserForm({ name: '', email: '', password: '', role: 'doctor' });
    setEditingUser(null);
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
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-600 mt-1">Manage users and approve doctors</p>
          </div>

          {/* Tab Buttons */}
          <div className="flex bg-white rounded-xl p-1.5 shadow-sm border border-gray-200">
            <button
              onClick={() => setActiveTab('users')}
              className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'users'
                  ? 'bg-gradient-to-r from-primary-500 to-primary-600 shadow-md text-white'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white'
              }`}
            >
              User Management
            </button>
            <button
              onClick={() => setActiveTab('doctors')}
              className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-all relative ${
                activeTab === 'doctors'
                  ? 'bg-gradient-to-r from-primary-500 to-primary-600 shadow-md text-white'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white'
              }`}
            >
              Doctor Approval
              {pendingDoctors.length > 0 && (
                <span className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-lg animate-pulse">
                  {pendingDoctors.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {activeTab === 'users' && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">User Management</h3>
              <button
                onClick={() => { resetUserForm(); setShowUserModal(true); }}
                className="btn-primary flex items-center"
              >
                <Plus size={18} className="mr-2" />
                Add User
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-br from-blue-50 via-sky-50 to-white border-b">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Joined</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user._id} className="hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white">
                      <td className="px-4 py-4">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                            <span className="text-primary-700 font-medium">
                              {user.name?.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="ml-3">
                            <p className="font-medium text-gray-900">{user.name}</p>
                            <p className="text-sm text-gray-500">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                          user.role === 'doctor' ? 'bg-blue-100 text-blue-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-500">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleEditUser(user)}
                            className="p-2 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-gray-100"
                          >
                            <Edit size={18} />
                          </button>
                          {user.role !== 'admin' && (
                            <button
                              onClick={() => handleDeleteUser(user._id)}
                              className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-100"
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'doctors' && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Pending Doctor Approvals
              </h3>
              <span className="text-sm text-gray-500">
                {pendingDoctors.length} pending
              </span>
            </div>

            {pendingDoctors.length > 0 ? (
              <div className="space-y-4">
                {pendingDoctors.map((doctor) => (
                  <div
                    key={doctor._id}
                    className="border rounded-lg p-4 hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <Stethoscope className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900">
                            Dr. {doctor.name}
                          </h4>
                          <p className="text-sm text-gray-500">{doctor.email}</p>
                          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                            <div>
                              <span className="text-gray-500">Specialization:</span>{' '}
                              <span className="font-medium">{doctor.specialization || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500">License:</span>{' '}
                              <span className="font-medium">{doctor.licenseNumber || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500">Experience:</span>{' '}
                              <span className="font-medium">{doctor.experience ? `${doctor.experience} years` : 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500">Applied:</span>{' '}
                              <span className="font-medium">
                                {new Date(doctor.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          {doctor.bio && (
                            <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                              {doctor.bio}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleRejectDoctor(doctor._id)}
                          disabled={processingDoctor === doctor._id}
                          className="px-3 py-1.5 text-sm border border-red-300 text-red-600 rounded-lg hover:bg-red-50 flex items-center gap-1"
                        >
                          <UserX size={16} />
                          Reject
                        </button>
                        <button
                          onClick={() => handleApproveDoctor(doctor._id)}
                          disabled={processingDoctor === doctor._id}
                          className="px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-1"
                        >
                          {processingDoctor === doctor._id ? (
                            <div className="spinner w-4 h-4"></div>
                          ) : (
                            <>
                              <UserCheck size={16} />
                              Approve
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <UserCheck className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No Pending Approvals
                </h3>
                <p className="text-gray-500">
                  All doctor registrations have been processed.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* User Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full animate-fade-in">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">
                {editingUser ? 'Edit User' : 'Add New User'}
              </h2>
              <button
                onClick={() => { setShowUserModal(false); resetUserForm(); }}
                className="p-1 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  className="input-field"
                  required
                />
              </div>

              {!editingUser && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={userForm.email}
                      onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                      className="input-field"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input
                      type="password"
                      value={userForm.password}
                      onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                      className="input-field"
                      required={!editingUser}
                      minLength={6}
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  className="input-field"
                >
                  <option value="patient">Patient</option>
                  <option value="doctor">Doctor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => { setShowUserModal(false); resetUserForm(); }}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1">
                  {editingUser ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
