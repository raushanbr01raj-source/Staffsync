import { useEffect, useState, useCallback } from 'react';
import { LogIn, LogOut, Clock, CheckCircle2, AlertTriangle, Timer } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';

export default function Attendance() {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'hr' || user?.role === 'manager';

  const [todayRecord, setTodayRecord] = useState(null);
  const [summary, setSummary] = useState({ present: 0, late: 0, halfDay: 0, totalHours: 0, daysLogged: 0 });
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clockBusy, setClockBusy] = useState(false);

  const [scope, setScope] = useState(isSupervisor ? 'all' : 'mine');
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  const loadData = useCallback(async () => {
    try {
      const [todayRes, sumRes, logsRes] = await Promise.all([
        api.get('/attendance/today'),
        api.get('/attendance/summary', { params: { month } }),
        api.get('/attendance', { params: { scope, month } }),
      ]);
      setTodayRecord(todayRes.data.record);
      setSummary(sumRes.data.summary);
      setRecords(logsRes.data.records);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [scope, month]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleClock = async (action) => {
    setClockBusy(true);
    try {
      await api.post(`/attendance/${action}`);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed.');
    } finally {
      setClockBusy(false);
    }
  };

  const formatTime = (iso) =>
    iso ? new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '—';

  return (
    <div className="space-y-5">
      {/* Today Check-in Card + Monthly Summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card flex flex-col justify-between p-6 lg:col-span-1">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Today&apos;s Attendance
              </p>
              {todayRecord && <Badge value={todayRecord.status} />}
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
              <div>
                <p className="text-slate-400">Check In</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {formatTime(todayRecord?.checkIn)}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Check Out</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {formatTime(todayRecord?.checkOut)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4">
            {!todayRecord?.checkIn && (
              <button
                disabled={clockBusy}
                onClick={() => handleClock('check-in')}
                className="btn-primary w-full"
              >
                <LogIn className="h-4 w-4" />
                {clockBusy ? 'Recording...' : 'Check In Now'}
              </button>
            )}
            {todayRecord?.checkIn && !todayRecord?.checkOut && (
              <button
                disabled={clockBusy}
                onClick={() => handleClock('check-out')}
                className="btn-primary w-full bg-amber-500 text-slate-900 hover:bg-amber-600"
              >
                <LogOut className="h-4 w-4" />
                {clockBusy ? 'Recording...' : 'Check Out'}
              </button>
            )}
            {todayRecord?.checkOut && (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 py-2.5 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Shift complete ({todayRecord.workHours} hrs)
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:col-span-2">
          <div className="card p-5">
            <div className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase text-slate-500">Present Days</span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">{summary.present}</p>
            <p className="mt-1 text-xs text-slate-400">On-time check-ins in {month}</p>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-2 text-amber-500">
              <AlertTriangle className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase text-slate-500">Late Arrivals</span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">{summary.late}</p>
            <p className="mt-1 text-xs text-slate-400">After 9:30 AM</p>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-2 text-indigo-600">
              <Timer className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase text-slate-500">Total Hours</span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">{summary.totalHours}h</p>
            <p className="mt-1 text-xs text-slate-400">Logged work hours</p>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-2 text-sky-600">
              <Clock className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase text-slate-500">Days Logged</span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">{summary.daysLogged}</p>
            <p className="mt-1 text-xs text-slate-400">Recorded entries</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {isSupervisor && (
            <div className="flex rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setScope('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  scope === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {user.role === 'hr' ? 'All Employees' : 'Team Logs'}
              </button>
              <button
                onClick={() => setScope('mine')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  scope === 'mine' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                My Logs
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold uppercase text-slate-500">Month:</label>
          <input
            type="month"
            className="input w-auto"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          </div>
        ) : records.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-400">
            No attendance records found for {month}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Check In</th>
                  <th className="px-5 py-3">Check Out</th>
                  <th className="px-5 py-3">Hours</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-medium text-slate-800">{rec.date}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          name={rec.employeeId?.name}
                          color={rec.employeeId?.avatarColor}
                          size="sm"
                        />
                        <div>
                          <p className="font-semibold text-slate-900">{rec.employeeId?.name}</p>
                          <p className="text-xs text-slate-400">{rec.employeeId?.department}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{formatTime(rec.checkIn)}</td>
                    <td className="px-5 py-3 text-slate-600">{formatTime(rec.checkOut)}</td>
                    <td className="px-5 py-3 font-semibold text-slate-800">
                      {rec.workHours ? `${rec.workHours}h` : '—'}
                    </td>
                    <td className="px-5 py-3">
                      <Badge value={rec.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
