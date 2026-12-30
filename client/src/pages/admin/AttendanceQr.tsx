import { useEffect, useState, useCallback } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { QrCode, RefreshCw, MapPin, Save, Clock } from 'lucide-react';
import { generateQrMatrix, qrMatrixToSvg } from '../../utils/qr';

interface QrData {
  token: string;
  tokenExpiresAt: string;
  schoolLat?: number;
  schoolLng?: number;
  radiusMeters: number;
  scanPath: string;
}

export default function AttendanceQr({ embedded = false }: { embedded?: boolean }) {
  const [data, setData] = useState<QrData | null>(null);
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [radius, setRadius] = useState('150');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await api.get('/attendance-scan/qr');
    const d = res.data as QrData;
    setData(d);
    setLat(d.schoolLat != null ? String(d.schoolLat) : '');
    setLng(d.schoolLng != null ? String(d.schoolLng) : '');
    setRadius(String(d.radiusMeters || 150));
  }, []);

  useEffect(() => {
    let cancelled = false;
    load().catch(() => { if (!cancelled) setError('Failed to load attendance QR'); });
    return () => { cancelled = true; };
  }, [load]);

  useEffect(() => {
    if (!data?.tokenExpiresAt) return;
    const tick = () => {
      const diff = Math.max(0, Math.ceil((new Date(data.tokenExpiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) {
        load().catch(() => {});
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [data?.tokenExpiresAt, load]);

  const refresh = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await api.post('/attendance-scan/qr/refresh');
      setData(res.data);
      setMessage('New QR code generated. Previous code is no longer valid.');
    } catch {
      setError('Failed to refresh QR code');
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await api.put('/attendance-scan/qr/settings', {
        schoolLat: lat === '' ? null : Number(lat),
        schoolLng: lng === '' ? null : Number(lng),
        radiusMeters: Number(radius),
      });
      setData(res.data);
      setMessage('School location settings saved and QR code refreshed.');
    } catch {
      setError('Failed to save settings');
    } finally {
      setBusy(false);
    }
  };

  const scanUrl = data ? `${window.location.origin}${data.scanPath}` : '';
  const svg = scanUrl ? qrMatrixToSvg(generateQrMatrix(scanUrl), 260) : '';

  return (
    <div className="space-y-6">
      <PageHeader icon={QrCode} title="Attendance QR Code" subtitle="Display at the school entrance for staff and teachers to scan" compact={embedded} />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
      {message && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{message}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 flex flex-col items-center">
          <h2 className="text-lg font-semibold text-slate-900 mb-1">Current QR Code</h2>
          <p className="text-xs text-slate-500 mb-4">Valid for{' '}
            <span className="font-semibold text-sky-700">
              {String(Math.floor(secondsLeft / 3600)).padStart(2, '0')}:{String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0')}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>{' '}
            or until you generate a new code
          </p>
          {svg ? (
            <div className="p-4 border border-slate-200 rounded-xl bg-white" dangerouslySetInnerHTML={{ __html: svg }} />
          ) : (
            <div className="p-10 text-sm text-slate-500">Loading QR...</div>
          )}
          <p className="text-xs text-slate-500 mt-4 text-center max-w-xs">
            Staff must be logged in, scan this code, and allow location access while at school.
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <button onClick={refresh} disabled={busy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50">
              <RefreshCw size={16} /> {busy ? 'Working...' : 'Generate New QR'}
            </button>
            {svg && (
              <button onClick={() => {
                const w = window.open('', '_blank');
                if (w) {
                  w.document.write(`<html><body style="text-align:center;font-family:sans-serif"><h2>School Attendance Scan</h2>${svg}<p>Scan with your phone camera to clock in / break / clock out</p></body></html>`);
                  w.document.close();
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200">
                <QrCode size={16} /> Print / Display
              </button>
            )}
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
            <Clock size={14} /> Changes take effect immediately; old codes stop working
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin size={20} className="text-sky-600" />
            <h2 className="text-lg font-semibold text-slate-900">School Location &amp; Geofence</h2>
          </div>
          <p className="text-sm text-slate-500">
            Set the school's GPS coordinates and allowed radius. Scans from outside this area are rejected.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">School Latitude</label>
              <input type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)}
                placeholder="e.g. -24.6535"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">School Longitude</label>
              <input type="number" step="any" value={lng} onChange={(e) => setLng(e.target.value)}
                placeholder="e.g. 25.9086"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Allowed Radius (meters)</label>
            <input type="number" min={20} value={radius} onChange={(e) => setRadius(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 outline-none" />
          </div>
          <button onClick={() => {
            if (!navigator.geolocation) { setError('Geolocation is not supported on this device'); return; }
            navigator.geolocation.getCurrentPosition(
              (p) => { setLat(p.coords.latitude.toFixed(6)); setLng(p.coords.longitude.toFixed(6)); setMessage('Picked up current location. Click Save to apply.'); },
              () => setError('Could not get your location. Enter coordinates manually.'),
              { enableHighAccuracy: true }
            );
          }}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200">
            <MapPin size={15} /> Use My Current Location
          </button>
          <div>
            <button onClick={saveSettings} disabled={busy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50">
              <Save size={16} /> {busy ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
          <div className="text-xs text-slate-400 space-y-1">
            <p>How it works: morning scan = Clock In, lunch scan = Break In, next scan = Break Out, end-of-day scan = Clock Out.</p>
            <p>Admin can regenerate the QR at any time to invalidate old codes.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
