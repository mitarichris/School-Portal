import { useState, useEffect } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { Megaphone } from 'lucide-react';
import DayOffsPanel from '../../components/common/DayOffsPanel';
import type { Announcement } from '../../types';

export default function Announcements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/announcements');
        if (!cancelled) setAnnouncements(res.data.announcements || []);
      } catch {
        if (!cancelled) setError('Failed to load announcements');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div className="p-6 text-slate-500">Loading announcements...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <PageHeader icon={Megaphone} title="Announcements" subtitle="School announcements and days off" />

      <DayOffsPanel />

      <div className="space-y-4">
        {announcements.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-6 text-center text-sm text-slate-500">No announcements yet</div>
        ) : (
          announcements.map((a) => (
            <div
              key={a.id}
              className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-l-blue-500"
            >
              <div className="flex items-start justify-between mb-2">
                <h3 className="text-lg font-semibold text-slate-900">{a.title}</h3>
                <span className="text-xs text-slate-400 shrink-0">
                  {new Date(a.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-sm text-slate-600 whitespace-pre-wrap">{a.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
