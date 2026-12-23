import { useEffect, useState, useCallback } from 'react';
import { Plus, Pin, Trash2, Megaphone } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/Badge';
import { Avatar } from '../components/Avatar';
import { Modal } from '../components/Modal';

const EMPTY_FORM = {
  title: '',
  content: '',
  category: 'general',
  audience: 'all',
  pinned: false,
};

export default function Announcements() {
  const { user } = useAuth();
  const isHR = user?.role === 'hr';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchAnnouncements = useCallback(async () => {
    try {
      const { data } = await api.get('/announcements', { params: { category: categoryFilter } });
      setItems(data.announcements);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/announcements', form);
      setModalOpen(false);
      setForm(EMPTY_FORM);
      fetchAnnouncements();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to publish announcement.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (id) => {
    try {
      await api.patch(`/announcements/${id}/pin`);
      fetchAnnouncements();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to pin.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await api.delete(`/announcements/${id}`);
      fetchAnnouncements();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {['all', 'general', 'policy', 'event', 'urgent'].map((c) => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition ${
                categoryFilter === c
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        {isHR && (
          <button onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            Post Announcement
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center">
          <Megaphone className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No announcements published yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item._id}
              className={`card p-6 transition hover:shadow-md ${
                item.pinned ? 'border-indigo-200 bg-indigo-50/20' : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Badge value={item.category} />
                  {item.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      <Pin className="h-3 w-3" /> Pinned
                    </span>
                  )}
                  <span className="text-xs text-slate-400 capitalize">
                    Audience: {item.audience}
                  </span>
                </div>

                {isHR && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleTogglePin(item._id)}
                      className={`rounded-lg p-1.5 transition ${
                        item.pinned
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                      }`}
                      title={item.pinned ? 'Unpin' : 'Pin to top'}
                    >
                      <Pin className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item._id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <h3 className="mt-3 text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {item.content}
              </p>

              <div className="mt-4 flex items-center gap-2.5 border-t border-slate-100 pt-3">
                <Avatar
                  name={item.authorId?.name}
                  color={item.authorId?.avatarColor}
                  size="sm"
                />
                <div className="text-xs">
                  <p className="font-semibold text-slate-800">{item.authorId?.name}</p>
                  <p className="text-slate-400">
                    {new Date(item.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Post Announcement Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Post Company Announcement"
        subtitle="Share updates, policies, or urgent notices with your organization."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Title *</label>
            <input
              className="input"
              required
              placeholder="e.g. Q1 All-Hands Meeting"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Message *</label>
            <textarea
              rows={4}
              className="input"
              required
              placeholder="Write your announcement..."
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Category</label>
              <select
                className="input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="general">General</option>
                <option value="policy">Policy</option>
                <option value="event">Event</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="label">Audience</label>
              <select
                className="input"
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
              >
                <option value="all">Everyone</option>
                <option value="employee">Employees Only</option>
                <option value="manager">Managers Only</option>
                <option value="hr">HR Only</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              checked={form.pinned}
              onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
            />
            Pin this announcement to the top
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
