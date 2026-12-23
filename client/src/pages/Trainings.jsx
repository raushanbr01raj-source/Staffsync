import { useEffect, useState, useCallback } from 'react';
import { Plus, Users, Calendar, UserCheck, Trash2, GraduationCap } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { Avatar } from '../components/Avatar';

const EMPTY_TRAINING = {
  title: '',
  description: '',
  instructor: '',
  category: 'Technical',
  startDate: '',
  endDate: '',
  capacity: 25,
  status: 'upcoming',
};

export default function Trainings() {
  const { user } = useAuth();
  const canManage = user?.role === 'hr' || user?.role === 'manager';

  const [trainings, setTrainings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_TRAINING);
  const [saving, setSaving] = useState(false);
  const [participantsTarget, setParticipantsTarget] = useState(null);

  const fetchTrainings = useCallback(async () => {
    try {
      const { data } = await api.get('/trainings', { params: { status: statusFilter } });
      setTrainings(data.trainings);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchTrainings();
  }, [fetchTrainings]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/trainings', form);
      setModalOpen(false);
      setForm(EMPTY_TRAINING);
      fetchTrainings();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create training.');
    } finally {
      setSaving(false);
    }
  };

  const handleEnroll = async (id) => {
    try {
      await api.post(`/trainings/${id}/enroll`);
      fetchTrainings();
    } catch (err) {
      alert(err.response?.data?.message || 'Enrollment failed.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this training program?')) return;
    try {
      await api.delete(`/trainings/${id}`);
      fetchTrainings();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed.');
    }
  };

  const handleProgressUpdate = async (trainingId, userId, progress) => {
    try {
      const { data } = await api.patch(`/trainings/${trainingId}/participants/${userId}`, {
        progress: Number(progress),
      });
      setParticipantsTarget(data.training);
      fetchTrainings();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update progress.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {['all', 'upcoming', 'ongoing', 'completed'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition ${
                statusFilter === s
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        {canManage && (
          <button onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            New Program
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
        </div>
      ) : trainings.length === 0 ? (
        <div className="card p-12 text-center">
          <GraduationCap className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No training programs found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {trainings.map((t) => {
            const myEnrollment = t.participants?.find((p) => p.userId?._id === user._id);
            const enrolledCount = t.participants?.length || 0;
            const fillPct = Math.min(100, Math.round((enrolledCount / t.capacity) * 100));

            return (
              <div key={t._id} className="card flex flex-col justify-between p-6 transition hover:shadow-md">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                      {t.category}
                    </span>
                    <Badge value={t.status} />
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900">{t.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{t.description}</p>

                  <div className="mt-4 space-y-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        Instructor: <strong className="text-slate-800">{t.instructor}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        {new Date(t.startDate).toLocaleDateString()} –{' '}
                        {new Date(t.endDate).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        {enrolledCount} / {t.capacity} seats filled
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>

                  {myEnrollment && (
                    <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                      You are enrolled · Progress: {myEnrollment.progress}%
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <button
                    onClick={() => handleEnroll(t._id)}
                    className={
                      myEnrollment
                        ? 'btn-secondary flex-1 py-2 text-xs text-rose-600 hover:bg-rose-50'
                        : 'btn-primary flex-1 py-2 text-xs'
                    }
                  >
                    {myEnrollment ? 'Unenroll' : 'Enroll Now'}
                  </button>

                  {canManage && (
                    <>
                      <button
                        onClick={() => setParticipantsTarget(t)}
                        className="btn-secondary px-3 py-2 text-xs"
                        title="Manage participants"
                      >
                        <Users className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(t._id)}
                        className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete program"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Training Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Training Program"
        subtitle="Launch a new learning & development program for your team."
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Program Title *</label>
            <input
              className="input"
              required
              placeholder="e.g. System Design Workshop"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Description *</label>
            <textarea
              rows={3}
              className="input"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Instructor *</label>
              <input
                className="input"
                required
                value={form.instructor}
                onChange={(e) => setForm({ ...form, instructor: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Category</label>
              <select
                className="input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option>Technical</option>
                <option>Leadership</option>
                <option>Security</option>
                <option>Compliance</option>
                <option>Soft Skills</option>
              </select>
            </div>
            <div>
              <label className="label">Start Date *</label>
              <input
                type="date"
                className="input"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="label">End Date *</label>
              <input
                type="date"
                className="input"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Capacity</label>
              <input
                type="number"
                min={1}
                className="input"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Status</label>
              <select
                className="input"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Creating...' : 'Create Program'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Participants Progress Modal */}
      <Modal
        open={Boolean(participantsTarget)}
        onClose={() => setParticipantsTarget(null)}
        title={participantsTarget?.title || 'Participants'}
        subtitle="Track and update participant progress."
      >
        {(participantsTarget?.participants || []).length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">No participants enrolled yet.</p>
        ) : (
          <div className="space-y-3">
            {participantsTarget.participants.map((p) => (
              <div
                key={p.userId?._id}
                className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <Avatar name={p.userId?.name} color={p.userId?.avatarColor} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{p.userId?.name}</p>
                    <p className="text-xs text-slate-500">{p.userId?.department}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <select
                    className="input w-auto py-1.5 text-xs"
                    value={p.progress}
                    onChange={(e) =>
                      handleProgressUpdate(participantsTarget._id, p.userId._id, e.target.value)
                    }
                  >
                    {[0, 25, 50, 75, 100].map((v) => (
                      <option key={v} value={v}>
                        {v}%
                      </option>
                    ))}
                  </select>
                  <Badge value={p.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
