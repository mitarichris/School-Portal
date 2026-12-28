import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { useAuth } from '../../context/useAuth';
import { QrCode, MapPin, Clock, CheckCircle2, RefreshCw, Camera } from 'lucide-react';

interface ScanRecord {
  workStatus?: string;
  clockInAt?: string;
  breakInAt?: string;
  breakOutAt?: string;
  clockOutAt?: string;
  status?: string;
  remarks?: string;
}

interface MyStatus {
  record: ScanRecord | null;
  nextAction: 'CLOCK_IN' | 'BREAK_IN' | 'BREAK_OUT' | 'CLOCK_OUT' | 'DONE';
  isWeekend?: boolean;
  isDayOff: boolean;
}

const ACTION_LABEL: Record<string, string> = {
  CLOCK_IN: 'Clock In',
  BREAK_IN: 'Start Lunch Break',
  BREAK_OUT: 'End Lunch Break',
  CLOCK_OUT: 'Clock Out',
  DONE: 'Completed for today',
};

const fmt = (v?: string) => (v ? new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-');

export default function AttendanceScan() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [status, setStatus] = useState<MyStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const autoRan = useRef(false);

  const loadStatus = useCallback(async () => {
    const res = await api.get('/attendance-scan/scan/me');
    setStatus(res.data as MyStatus);
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadStatus()
      .catch(() => { if (!cancelled) setError('Failed to load your attendance status'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [loadStatus]);

  const getLocation = (): Promise<{ lat: number; lng: number }> => new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Location is not supported on this device')); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => reject(new Error('Location access is required. Please allow location permission and try again.')),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });

  const submitScan = useCallback(async (code: string) => {
    if (!code.trim()) { setError('Scan or enter the QR code token first'); return; }
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const { lat, lng } = await getLocation();
      const res = await api.post('/attendance-scan/scan', { token: code.trim(), lat, lng });
      setMessage(res.data.message || 'Attendance recorded');
      await loadStatus();
    } catch (err: unknown) {
      const e = err as { message?: string; response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || e?.message || 'Scan failed');
    } finally {
      setSubmitting(false);
    }
  }, [loadStatus]);

  useEffect(() => {
    const code = params.get('token');
    if (code && !autoRan.current && !loading) {
      autoRan.current = true;
      setToken(code);
      submitScan(code);
    }
  }, [params, loading, submitScan]);

  const origin = window.location.origin;
  const homePath = user ? `/${user.role.toLowerCase()}/dashboard` : '/login';

  return (
    <div className="space-y-6">
      <PageHeader icon={QrCode} title="QR Attendance Scan" subtitle="Scan the code displayed at school to record your work time" />

      {loading ? (
        <div className="p-6 text-slate-500 bg-white rounded-xl shadow-sm">Loading...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Next Action</h2>
              {status && status.nextAction !== 'DONE' && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-700">
                  {ACTION_LABEL[status.nextAction]}
                </span>
              )}
            </div>

            {(status?.isWeekend || status?.isDayOff) && (
              <div className="p-3 bg-amber-50 text-amber-700 rounded-lg text-sm">
                {status.isWeekend ? 'Today is a weekend. No attendance required.' : 'Today is a day off. No attendance required.'}
              </div>
            )}

            {status?.record ? (
              <div className="grid grid-cols-2 gap-3 text-sm">
                {([
                  ['Clock In', status.record.clockInAt],
                  ['Break In', status.record.breakInAt],
                  ['Break Out', status.record.breakOutAt],
                  ['Clock Out', status.record.clockOutAt],
                ] as const).map(([label, value]) => (
                  <div key={label} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <p className="text-xs text-slate-500 flex items-center gap-1"><Clock size={12} /> {label}</p>
                    <p className="text-base font-semibold text-slate-900 mt-0.5">{fmt(value)}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">You haven't scanned in yet today.</p>
            )}

            {status?.nextAction === 'DONE' && (
              <div className="flex items-center gap-2 p-3 bg-green-50 text-green-700 rounded-lg text-sm">
                <CheckCircle2 size={18} /> You have completed all attendance steps for today.
              </div>
            )}

            <div className="border-t border-slate-200 pt-4 space-y-3">
              <p className="text-sm font-medium text-slate-700">Scan the school QR code</p>
              <p className="text-xs text-slate-500 flex items-start gap-1.5">
                <MapPin size={14} className="mt-0.5 shrink-0 text-sky-600" />
                Your device location must be enabled and you must be within the school area.
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">QR Token</label>
                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Token from scanned QR code"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => submitScan(token)}
                  disabled={submitting || status?.nextAction === 'DONE' || status?.isWeekend || status?.isDayOff}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
                >
                  <Camera size={16} />
                  {submitting ? 'Verifying location...' : `Scan: ${ACTION_LABEL[status?.nextAction || 'CLOCK_IN']}`}
                </button>
                <button
                  onClick={() => loadStatus().catch(() => {})}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200"
                >
                  <RefreshCw size={15} /> Refresh
                </button>
              </div>
              <p className="text-xs text-slate-400">
                Tip: scan the posted code with your phone camera; it opens this page with the token filled in automatically.
              </p>
            </div>

            {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
            {message && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{message}</div>}
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">Daily Flow</h2>
            <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600">
              <li><strong>Morning arrival:</strong> scan the QR at the entrance to Clock In automatically.</li>
              <li><strong>Lunch:</strong> scan to start your break (Break In).</li>
              <li><strong>After lunch:</strong> scan again to end your break (Break Out).</li>
              <li><strong>End of day:</strong> scan to Clock Out.</li>
            </ol>
            <div className="p-3 rounded-lg bg-sky-50 text-sky-800 text-xs">
              Each scan checks a valid, current school QR code plus your GPS location. You cannot record attendance from home.
            </div>
            <Link to={homePath} className="inline-block text-sm text-sky-600 hover:text-sky-800 mt-2">
              Back to dashboard
            </Link>
            <p className="text-[11px] text-slate-400 break-all">App URL: {origin}</p>
          </div>
        </div>
      )}
    </div>
  );
}
