import { useEffect, useState, useCallback } from 'react';
import { Plus, Check, X, Trash2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';

export default function Leaves() {
  const { user, refreshUser } = useAuth();
  const canApprove = user?.role === 'hr' || user?.role === 'manager';

  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [scope, setScope] = useState(canApprove ? 'all' : 'mine');

  const [applyOpen, setApplyOpen] = useState(false);
  const [form, setForm] = useState({
    type: 'annual',
    startDate: '',
    endDate: '',
    reason: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('approved');
  const [reviewComment, setReviewComment] = useState('');

  const fetchLeaves = useCallback(async () => {
    try {
      const { data } = await api.get('/leaves', {
        params: { status: statusFilter, scope },
      });
      setLeaves(data.leaves);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, scope]);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const handleApply = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/leaves', form);
      setApplyOpen(false);
      setForm({ type: 'annual', startDate: '', endDate: '', reason: '' });
      fetchLeaves();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit leave.');
    } finally {
      setSaving(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/leaves/${reviewTarget._id}/status`, {
        status: reviewStatus,
        reviewComment,
      });
      setReviewTarget(null);
      setReviewComment('');
      fetchLeaves();
      refreshUser();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update leave status.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this leave request?')) return;
    try {
      await api.delete(`/leaves/${id}`);
      fetchLeaves();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel.');
    }
  };

  const balance = user?.leaveBalance || { annual: 0, sick: 0, casual: 0 };

  return (
    <div className="space-y-5">
      {/* Balance Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'Annual Leave', count: balance.annual, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
          { label: 'Sick Leave', count: balance.sick, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
          { label: 'Casual Leave', count: balance.casual, color: 'text-sky-600 bg-sky-50 border-sky-100' },
        ].map((item) => (
          <div key={item.label} className={`rounded-2xl border p-5 ${item.color}`}>
            <p className="text-xs font-semibold uppercase tracking-wide opacity-80">{item.label}</p>
            <p className="mt-1 text-3xl font-extrabold">
              {item.count} <span className="text-sm font-medium opacity-75">days left</span>
            </p>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {canApprove && (
            <div className="flex rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setScope('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  scope === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {user.role === 'hr' ? 'All Requests' : 'Team Requests'}
              </button>
              <button
                onClick={() => setScope('mine')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  scope === 'mine' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                My Requests
              </button>
            </div>
          )}
          <select
            className="input w-auto"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <button onClick={() => setApplyOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Apply for Leave
        </button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          </div>
        ) : leaves.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-400">No leave requests found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Dates</th>
                  <th className="px-5 py-3">Days</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaves.map((leave) => {
                  const isOwn = leave.employeeId?._id === user._id;
                  const canReviewThis =
                    canApprove && leave.status === 'pending' && (!isOwn || user.role === 'hr');
                  return (
                    <tr key={leave._id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            name={leave.employeeId?.name}
                            color={leave.employeeId?.avatarColor}
                            size="sm"
                          />
                          <div>
                            <p className="font-semibold text-slate-900">{leave.employeeId?.name}</p>
                            <p className="text-xs text-slate-400">{leave.employeeId?.department}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 capitalize text-slate-700">{leave.type}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {new Date(leave.startDate).toLocaleDateString()} –{' '}
                        {new Date(leave.endDate).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-800">{leave.days}</td>
                      <td className="max-w-xs px-5 py-3.5 text-xs text-slate-500">
                        <p className="truncate">{leave.reason}</p>
                        {leave.reviewComment && (
                          <p className="mt-0.5 text-[11px] italic text-indigo-600">
                            Note: {leave.reviewComment}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge value={leave.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {canReviewThis && (
                            <>
                              <button
                                onClick={() => {
                                  setReviewTarget(leave);
                                  setReviewStatus('approved');
                                  setReviewComment('');
                                }}
                                className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                                title="Approve"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => {
                                  setReviewTarget(leave);
                                  setReviewStatus('rejected');
                                  setReviewComment('');
                                }}
                                className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                                title="Reject"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </>
                          )}
                          {(isOwn && leave.status === 'pending') && (
                            <button
                              onClick={() => handleCancel(leave._id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Cancel"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Apply Leave Modal */}
      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title="Apply for Leave"
        subtitle="Submit a new leave request for manager or HR approval."
      >
        <form onSubmit={handleApply} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}
          <div>
            <label className="label">Leave Type</label>
            <select
              className="input"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="annual">Annual Leave ({balance.annual} left)</option>
              <option value="sick">Sick Leave ({balance.sick} left)</option>
              <option value="casual">Casual Leave ({balance.casual} left)</option>
              <option value="unpaid">Unpaid Leave</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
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
          </div>
          <div>
            <label className="label">Reason *</label>
            <textarea
              rows={3}
              className="input"
              required
              placeholder="Briefly describe the reason for your leave..."
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApplyOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Leave Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewStatus === 'approved' ? 'Approve Leave Request' : 'Reject Leave Request'}
        subtitle={
          reviewTarget
            ? `${reviewTarget.employeeId?.name} · ${reviewTarget.type} (${reviewTarget.days} day(s))`
            : ''
        }
        size="sm"
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div>
            <label className="label">Comment (Optional)</label>
            <textarea
              rows={3}
              className="input"
              placeholder="Add a note for the employee..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReviewTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={
                reviewStatus === 'approved'
                  ? 'btn-primary bg-emerald-600 hover:bg-emerald-700'
                  : 'btn-primary bg-rose-600 hover:bg-rose-700'
              }
            >
              {saving ? 'Updating...' : `Confirm ${reviewStatus === 'approved' ? 'Approval' : 'Rejection'}`}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
