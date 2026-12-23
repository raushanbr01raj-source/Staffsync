import { useState } from 'react';
import { Save, Lock, CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    emergencyContact: {
      name: user?.emergencyContact?.name || '',
      phone: user?.emergencyContact?.phone || '',
      relation: user?.emergencyContact?.relation || '',
    },
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await api.put(`/employees/${user._id}`, form);
      await refreshUser();
      setSavedMsg('Personal records updated successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwSaving(true);
    setPwMsg('');
    setPwError('');
    try {
      await api.put('/auth/change-password', pwForm);
      setPwMsg('Password updated successfully.');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setPwError(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Summary Card */}
      <div className="card p-6 lg:col-span-1">
        <div className="flex flex-col items-center text-center">
          <Avatar name={user?.name} color={user?.avatarColor} size="xl" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">{user?.name}</h2>
          <p className="text-sm text-slate-500">{user?.designation}</p>
          <div className="mt-2">
            <Badge value={user?.role} />
          </div>
        </div>

        <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-400">Employee ID</span>
            <span className="font-semibold text-slate-800">{user?.employeeId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Department</span>
            <span className="font-semibold text-slate-800">{user?.department}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Email</span>
            <span className="font-semibold text-slate-800">{user?.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Joined</span>
            <span className="font-semibold text-slate-800">
              {user?.dateOfJoining ? new Date(user.dateOfJoining).toLocaleDateString() : '—'}
            </span>
          </div>
          {user?.managerId?.name && (
            <div className="flex justify-between">
              <span className="text-slate-400">Reports To</span>
              <span className="font-semibold text-slate-800">{user.managerId.name}</span>
            </div>
          )}
        </div>
      </div>

      {/* Edit Personal Info + Password */}
      <div className="space-y-6 lg:col-span-2">
        <form onSubmit={handleSaveProfile} className="card space-y-4 p-6">
          <h3 className="text-base font-bold text-slate-900">Personal Records</h3>
          {savedMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {savedMsg}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Full Name</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Phone Number</label>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label">Address</label>
            <input
              className="input"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
              Emergency Contact
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="label">Contact Name</label>
                <input
                  className="input"
                  value={form.emergencyContact.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      emergencyContact: { ...form.emergencyContact, name: e.target.value },
                    })
                  }
                />
              </div>
              <div>
                <label className="label">Contact Phone</label>
                <input
                  className="input"
                  value={form.emergencyContact.phone}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      emergencyContact: { ...form.emergencyContact, phone: e.target.value },
                    })
                  }
                />
              </div>
              <div>
                <label className="label">Relationship</label>
                <input
                  className="input"
                  value={form.emergencyContact.relation}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      emergencyContact: { ...form.emergencyContact, relation: e.target.value },
                    })
                  }
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        <form onSubmit={handlePasswordChange} className="card space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-slate-400" />
            <h3 className="text-base font-bold text-slate-900">Change Password</h3>
          </div>
          {pwMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
              {pwMsg}
            </div>
          )}
          {pwError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {pwError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Current Password</label>
              <input
                type="password"
                className="input"
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              />
            </div>
            <div>
              <label className="label">New Password</label>
              <input
                type="password"
                className="input"
                required
                minLength={6}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={pwSaving} className="btn-secondary">
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
