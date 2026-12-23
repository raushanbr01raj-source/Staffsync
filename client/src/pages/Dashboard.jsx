import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Clock,
  CalendarDays,
  GraduationCap,
  CheckCircle2,
  LogIn,
  LogOut,
  Pin,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';

function StatCard({ label, value, icon: Icon, accent = 'indigo', hint }) {
  const styles = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    sky: 'bg-sky-50 text-sky-600',
  };
  return (
    <div className="card p-5 transition hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [clockBusy, setClockBusy] = useState(false);

  const loadDashboard = async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleClock = async (action) => {
    setClockBusy(true);
    try {
      await api.post(`/attendance/${action}`);
      await loadDashboard();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed.');
    } finally {
      setClockBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  const todayRec = data?.myTodayAttendance;
  const cards = data?.cards || {};
  const role = user?.role;

  const formatTime = (iso) =>
    iso ? new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '—';

  return (
    <div className="space-y-6">
      {/* Welcome Banner + Quick Attendance */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 p-6 text-white shadow-lg shadow-indigo-600/20 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200">
            {role === 'hr'
              ? 'HR Operations Center'
              : role === 'manager'
                ? 'Manager Workspace'
                : 'Employee Self-Service'}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold">Good to see you, {user?.name}!</h2>
          <p className="mt-1 text-sm text-indigo-100">
            {user?.designation} · {user?.department} · ID: {user?.employeeId}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white/10 p-3 backdrop-blur-sm">
          <div className="px-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-indigo-200">
              Today&apos;s Status
            </p>
            <p className="text-sm font-bold">
              {todayRec?.checkOut
                ? `Completed (${todayRec.workHours}h)`
                : todayRec?.checkIn
                  ? `Checked in at ${formatTime(todayRec.checkIn)}`
                  : 'Not checked in yet'}
            </p>
          </div>
          {!todayRec?.checkIn && (
            <button
              disabled={clockBusy}
              onClick={() => handleClock('check-in')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-indigo-700 shadow transition hover:bg-indigo-50"
            >
              <LogIn className="h-4 w-4" />
              Check In
            </button>
          )}
          {todayRec?.checkIn && !todayRec?.checkOut && (
            <button
              disabled={clockBusy}
              onClick={() => handleClock('check-out')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-900 shadow transition hover:bg-amber-300"
            >
              <LogOut className="h-4 w-4" />
              Check Out
            </button>
          )}
          {todayRec?.checkOut && (
            <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-400/20 px-3 py-1.5 text-xs font-semibold text-emerald-100">
              <CheckCircle2 className="h-4 w-4" /> Done
            </span>
          )}
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {role === 'hr' && (
          <>
            <StatCard label="Total Employees" value={cards.totalEmployees ?? 0} icon={Users} accent="indigo" hint="Active workforce" />
            <StatCard label="Present Today" value={cards.presentToday ?? 0} icon={Clock} accent="emerald" hint="Checked in today" />
            <StatCard label="Pending Leaves" value={cards.pendingLeaves ?? 0} icon={CalendarDays} accent="amber" hint="Awaiting approval" />
            <StatCard label="Active Trainings" value={cards.activeTrainings ?? 0} icon={GraduationCap} accent="sky" hint="Upcoming & ongoing" />
          </>
        )}
        {role === 'manager' && (
          <>
            <StatCard label="Team Members" value={cards.teamSize ?? 0} icon={Users} accent="indigo" hint={user?.department} />
            <StatCard label="Team Present" value={cards.presentTeamToday ?? 0} icon={Clock} accent="emerald" hint="Checked in today" />
            <StatCard label="Pending Requests" value={cards.pendingLeaves ?? 0} icon={CalendarDays} accent="amber" hint="Team leave approvals" />
            <StatCard label="Training Programs" value={cards.activeTrainings ?? 0} icon={GraduationCap} accent="sky" hint="Active cohorts" />
          </>
        )}
        {role === 'employee' && (
          <>
            <StatCard label="Leave Balance" value={cards.totalLeaveBalance ?? 0} icon={CalendarDays} accent="indigo" hint="Total days available" />
            <StatCard label="Pending Leaves" value={cards.myPendingLeaves ?? 0} icon={Clock} accent="amber" hint="Under review" />
            <StatCard label="Approved Leaves" value={cards.myApprovedLeaves ?? 0} icon={CheckCircle2} accent="emerald" hint="Approved requests" />
            <StatCard label="My Trainings" value={cards.enrolledTrainings ?? 0} icon={GraduationCap} accent="sky" hint="Enrolled programs" />
          </>
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Attendance Chart */}
        <div className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Weekly Attendance Trend</h3>
              <p className="text-xs text-slate-500">Organization check-ins over the last 7 days</p>
            </div>
            <Link
              to="/attendance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View logs <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.attendanceTrend || []} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                  }}
                />
                <Bar dataKey="present" name="Present" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="late" name="Late" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Announcements */}
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Announcements</h3>
            <Link
              to="/announcements"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              All <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {(data?.recentAnnouncements || []).length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">No announcements yet.</p>
            ) : (
              data.recentAnnouncements.map((item) => (
                <div
                  key={item._id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition hover:border-indigo-100 hover:bg-indigo-50/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge value={item.category} />
                    {item.pinned && <Pin className="h-3.5 w-3.5 text-indigo-500" />}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Pending Approvals (HR/Manager) OR Recent Leaves (Employee) */}
      <div className="card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {role === 'employee' ? 'My Recent Leave Requests' : 'Pending Leave Approvals'}
          </h3>
          <Link
            to="/leaves"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Manage leaves <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          {role === 'employee' ? (
            (data?.recentLeaves || []).length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                No leave requests submitted yet.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="py-2.5">Type</th>
                    <th className="py-2.5">Dates</th>
                    <th className="py-2.5">Days</th>
                    <th className="py-2.5">Reason</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentLeaves.map((leave) => (
                    <tr key={leave._id}>
                      <td className="py-3 font-medium capitalize text-slate-800">{leave.type}</td>
                      <td className="py-3 text-slate-600">
                        {new Date(leave.startDate).toLocaleDateString()} –{' '}
                        {new Date(leave.endDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-slate-600">{leave.days}</td>
                      <td className="max-w-xs truncate py-3 text-slate-500">{leave.reason}</td>
                      <td className="py-3">
                        <Badge value={leave.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : (data?.pendingLeaves || []).length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              All caught up! No pending leave requests.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {data.pendingLeaves.map((leave) => (
                <div
                  key={leave._id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      name={leave.employeeId?.name}
                      color={leave.employeeId?.avatarColor}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {leave.employeeId?.name}
                      </p>
                      <p className="text-xs capitalize text-slate-500">
                        {leave.type} · {leave.days} day(s) ·{' '}
                        {new Date(leave.startDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Link to="/leaves" className="btn-secondary shrink-0 px-3 py-1.5 text-xs">
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
