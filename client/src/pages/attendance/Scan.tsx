import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import jsQR from 'jsqr';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { useAuth } from '../../context/useAuth';
import { QrCode, MapPin, Clock, CheckCircle2, RefreshCw, Camera, X } from 'lucide-react';

interface ScanRecord {
  workStatus?: string;
  clockInAt?: string;
  breakInAt?: string;
  breakOutAt?: string;
  clockOutAt?: string;
  status?: string;
  remarks?: string;
}

type ScanActionKey = 'CLOCK_IN' | 'BREAK_IN' | 'BREAK_OUT' | 'CLOCK_OUT';

interface MyStatus {
  record: ScanRecord | null;
  nextAction: ScanActionKey | 'DONE';
  isWeekend?: boolean;
  isDayOff: boolean;
  breakNeeded?: boolean;
  schedule?: { startTime: string; endTime: string; spanMinutes: number; sessionCount: number; breakNeeded: boolean } | null;
  allowed?: Record<ScanActionKey, boolean>;
}

const ACTION_LABEL: Record<string, string> = {
  CLOCK_IN: 'Clock In',
  BREAK_IN: 'Start Break',
  BREAK_OUT: 'End Break',
  CLOCK_OUT: 'Clock Out',
  DONE: 'Completed for today',
};

const ACTION_BUTTONS: { action: ScanActionKey; label: string; color: string; defaultHint: string }[] = [
  { action: 'CLOCK_IN', label: 'Clock In', color: 'bg-green-600 hover:bg-green-700 text-white focus-visible:ring-green-500', defaultHint: 'Start your work day' },
  { action: 'BREAK_IN', label: 'Start Break', color: 'bg-yellow-400 hover:bg-yellow-300 text-yellow-950 focus-visible:ring-yellow-500', defaultHint: 'Pause work for a break' },
  { action: 'BREAK_OUT', label: 'End Break', color: 'bg-blue-600 hover:bg-blue-700 text-white focus-visible:ring-blue-500', defaultHint: 'Resume work after break' },
  { action: 'CLOCK_OUT', label: 'Clock Out', color: 'bg-red-600 hover:bg-red-700 text-white focus-visible:ring-red-500', defaultHint: 'Finish work for today' },
];

const fmt = (v?: string) => (v ? new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-');

const extractToken = (raw: string): string => {
  const value = raw.trim();
  try {
    const url = new URL(value);
    const t = url.searchParams.get('token');
    if (t) return t;
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  } catch {
    return value;
  }
  return value;
};

export default function AttendanceScan() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [status, setStatus] = useState<MyStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [chosenAction, setChosenAction] = useState<ScanActionKey | null>(null);
  const autoRan = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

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

  const blockedDay = !!(status?.isWeekend || status?.isDayOff);
  const allowed: Record<ScanActionKey, boolean> = status?.allowed || {
    CLOCK_IN: !status?.record?.clockInAt,
    BREAK_IN: !!status?.record?.clockInAt && !status?.record?.breakInAt && !status?.record?.clockOutAt && status?.breakNeeded !== false,
    BREAK_OUT: !!status?.record?.breakInAt && !status?.record?.breakOutAt && !status?.record?.clockOutAt,
    CLOCK_OUT: !!status?.record?.clockInAt && !status?.record?.clockOutAt && (!status?.record?.breakInAt || !!status?.record?.breakOutAt),
  };
  const smartNext: ScanActionKey = status?.nextAction && status.nextAction !== 'DONE' ? status.nextAction : 'CLOCK_IN';
  const activeAction: ScanActionKey = chosenAction && allowed[chosenAction] ? chosenAction : smartNext;
  const activeActionRef = useRef<ScanActionKey>(activeAction);
  activeActionRef.current = activeAction;

  const submitScan = useCallback(async (code: string, actionOverride?: ScanActionKey | null) => {
    if (!code.trim()) { setError('Scan or enter the QR code token first'); return; }
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const { lat, lng } = await getLocation();
      const action = actionOverride === null ? undefined : (actionOverride || activeActionRef.current);
      const res = await api.post('/attendance-scan/scan', { token: code.trim(), lat, lng, ...(action ? { action } : {}) });
      setMessage(res.data.message || 'Attendance recorded');
      setChosenAction(null);
      await loadStatus();
    } catch (err: unknown) {
      const e = err as { message?: string; response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || e?.message || 'Scan failed');
    } finally {
      setSubmitting(false);
    }
  }, [loadStatus]);

  const handleActionButton = (action: ScanActionKey) => {
    if (submitting || blockedDay || status?.nextAction === 'DONE' || !allowed[action]) return;
    setChosenAction(action);
    activeActionRef.current = action;
    setError('');
    setMessage('');
    setCameraOpen(true);
  };

  useEffect(() => {
    const code = params.get('token');
    if (code && !autoRan.current && !loading) {
      autoRan.current = true;
      setToken(code);
      submitScan(code, null);
    }
  }, [params, loading, submitScan]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }, []);

  useEffect(() => () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  useEffect(() => {
    if (!cameraOpen) return;
    let cancelled = false;

    const start = async () => {
      setError('');
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraOpen(false);
        setError('Camera access is not available. Use a secure (https) connection or enter the QR token manually.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const scanFrame = () => {
          if (cancelled) return;
          const canvas = canvasRef.current;
          if (canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
            const w = video.videoWidth;
            const h = video.videoHeight;
            if (w > 0 && h > 0) {
              // Crop to the centre square shown in the viewfinder so only a QR
              // inside the small rectangle is detected.
              const size = Math.min(w, h);
              const sx = (w - size) / 2;
              const sy = (h - size) / 2;
              canvas.width = size;
              canvas.height = size;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size);
                const image = ctx.getImageData(0, 0, size, size);
                const found = jsQR(image.data, size, size, { inversionAttempts: 'dontInvert' });
                if (found?.data) {
                  const code = extractToken(found.data);
                  setToken(code);
                  stopCamera();
                  submitScan(code);
                  return;
                }
              }
            }
          }
          rafRef.current = requestAnimationFrame(scanFrame);
        };
        rafRef.current = requestAnimationFrame(scanFrame);
      } catch {
        if (!cancelled) {
          setCameraOpen(false);
          setError('Camera permission was denied or no camera was found. Allow camera access or enter the QR token manually.');
        }
      }
    };
    start();
    return () => { cancelled = true; };
  }, [cameraOpen, stopCamera, submitScan]);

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
              <h2 className="text-lg font-semibold text-slate-900">Today's Attendance</h2>
              {status && status.nextAction !== 'DONE' && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-700">
                  Next: {ACTION_LABEL[status.nextAction]}
                </span>
              )}
            </div>

            {(status?.isWeekend || status?.isDayOff) && (
              <div className="p-3 bg-amber-50 text-amber-700 rounded-lg text-sm">
                {status.isWeekend ? 'Today is a weekend. No attendance required.' : 'Today is a day off. No attendance required.'}
              </div>
            )}

            {status?.schedule && (
              <div className={`p-3 rounded-lg text-sm border ${status.breakNeeded ? 'bg-sky-50 border-sky-100 text-sky-800' : 'bg-emerald-50 border-emerald-100 text-emerald-800'}`}>
                <p className="font-medium">
                  Today's work schedule: {status.schedule.startTime} – {status.schedule.endTime}
                  <span className="font-normal text-xs ml-2">({(status.schedule.spanMinutes / 60).toFixed(status.schedule.spanMinutes % 60 ? 1 : 0)}h)</span>
                </p>
                <p className="text-xs mt-0.5">
                  {status.breakNeeded ? 'Long shift — you can record a break.' : 'Short shift — no break needed. Clock in, then clock out directly.'}
                </p>
              </div>
            )}

            {status?.record ? (
              <div className="grid grid-cols-2 gap-3 text-sm">
                {([
                  ['Clock In', status.record.clockInAt],
                  ['Start Break', status.record.breakInAt],
                  ['End Break', status.record.breakOutAt],
                  ['Clock Out', status.record.clockOutAt],
                ] as const).map(([label, value]) => (
                  <div key={label} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <p className="text-xs text-slate-500 flex items-center gap-1"><Clock size={12} /> {label}</p>
                    <p className="text-base font-semibold text-slate-900 mt-0.5">{fmt(value)}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">You haven't clocked in yet today.</p>
            )}

            {status?.nextAction === 'DONE' && (
              <div className="flex items-center gap-2 p-3 bg-green-50 text-green-700 rounded-lg text-sm">
                <CheckCircle2 size={18} /> You have clocked out for today. See you tomorrow!
              </div>
            )}

            <div className="space-y-3">
              <p className="text-sm font-medium text-slate-700">Tap an action, then scan the school QR code</p>
              <div className="grid grid-cols-2 gap-3">
                {ACTION_BUTTONS.map((b) => {
                  const enabled = !submitting && !blockedDay && status?.nextAction !== 'DONE' && allowed[b.action];
                  const hint = b.action === 'BREAK_IN' && status?.breakNeeded === false
                    ? 'No break needed today'
                    : b.defaultHint;
                  return (
                    <button
                      key={b.action}
                      type="button"
                      onClick={() => handleActionButton(b.action)}
                      disabled={!enabled}
                      title={hint}
                      className={`rounded-xl px-4 py-4 text-left shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-opacity-100 ${b.color} ${
                        enabled && activeAction === b.action ? 'ring-2 ring-offset-2 ring-slate-800' : ''
                      }`}
                    >
                      <span className="block text-base font-bold">{b.label}</span>
                      <span className={`block text-[11px] mt-0.5 ${b.action === 'BREAK_IN' ? 'text-yellow-900' : 'text-white/85'}`}>{hint}</span>
                    </button>
                  );
                })}
              </div>
              {!status?.breakNeeded && !status?.record?.clockInAt && (
                <p className="text-xs text-emerald-700">No break is needed for your shift today — use Clock In and Clock Out.</p>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-3">
              <p className="text-sm font-medium text-slate-700">Selected action: <span className="text-sky-700">{ACTION_LABEL[activeAction]}</span></p>
              <p className="text-xs text-slate-500 flex items-start gap-1.5">
                <MapPin size={14} className="mt-0.5 shrink-0 text-sky-600" />
                Your device location must be enabled and you must be within the school area.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  disabled={submitting || status?.nextAction === 'DONE' || blockedDay || !allowed[activeAction]}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
                >
                  <Camera size={16} />
                  {submitting ? 'Verifying...' : `Scan QR: ${ACTION_LABEL[activeAction]}`}
                </button>
                <button
                  type="button"
                  onClick={() => loadStatus().catch(() => {})}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200"
                >
                  <RefreshCw size={15} /> Refresh
                </button>
              </div>
              <details className="text-xs text-slate-500">
                <summary className="cursor-pointer text-sky-700 font-medium">Enter QR token manually instead</summary>
                <div className="mt-2 space-y-2">
                  <input
                    type="text"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Token from scanned QR code"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => submitScan(token)}
                    disabled={submitting || status?.nextAction === 'DONE' || blockedDay || !allowed[activeAction]}
                    className="px-3 py-1.5 rounded-lg bg-slate-700 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50"
                  >
                    Submit Token ({ACTION_LABEL[activeAction]})
                  </button>
                </div>
              </details>
            </div>

            {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
            {message && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{message}</div>}
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">How It Works</h2>
            <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600">
              <li><strong>Clock In (green):</strong> tap Clock In and scan the school QR when you arrive.</li>
              <li><strong>Start Break (yellow):</strong> for longer shifts, tap Start Break when going on break.</li>
              <li><strong>End Break (blue):</strong> tap End Break when coming back from break.</li>
              <li><strong>Clock Out (red):</strong> tap Clock Out to finish work. Short shifts (4h or less, e.g. 2pm–4pm) don't need a break — go straight from Clock In to Clock Out.</li>
            </ol>
            <div className="p-3 rounded-lg bg-sky-50 text-sky-800 text-xs">
              Each button scans a valid, current school QR code plus checks your GPS location. You cannot record attendance from home.
            </div>
            <Link to={homePath} className="inline-block text-sm text-sky-600 hover:text-sky-800 mt-2">
              Back to dashboard
            </Link>
            <p className="text-[11px] text-slate-400 break-all">App URL: {origin}</p>
          </div>
        </div>
      )}

      {cameraOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center p-4">
          <button
            onClick={stopCamera}
            className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 text-white text-sm hover:bg-white/25"
          >
            <X size={16} /> Close
          </button>
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-2xl overflow-hidden border-2 border-sky-400 shadow-2xl bg-black">
            <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            <canvas ref={canvasRef} className="hidden" />
            {/* Corner guides marking the QR scan area */}
            <span className="pointer-events-none absolute top-2 left-2 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-md" />
            <span className="pointer-events-none absolute top-2 right-2 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-md" />
            <span className="pointer-events-none absolute bottom-2 left-2 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-md" />
            <span className="pointer-events-none absolute bottom-2 right-2 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-md" />
          </div>
          <p className="mt-4 px-3 py-1 rounded-full bg-white text-slate-900 text-xs font-semibold">
            Action: {ACTION_LABEL[activeAction]}
          </p>
          <p className="text-center text-white text-sm mt-2 max-w-xs">
            {submitting ? 'Verifying QR and location...' : `Place the school QR code inside the square frame to ${ACTION_LABEL[activeAction]}`}
          </p>
        </div>
      )}
    </div>
  );
}
