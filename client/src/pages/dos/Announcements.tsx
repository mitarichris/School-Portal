import { useState, useEffect } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import DayOffsPanel from '../../components/common/DayOffsPanel';
import { Megaphone, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import type { Announcement } from '../../types';
import { useLanguage } from '../../context/LanguageContext';

const priorityIcon = (p?: string) => {
  switch (p) {
    case 'HIGH': return <AlertCircle size={16} className="text-red-500" />;
    case 'MEDIUM': return <AlertTriangle size={16} className="text-amber-500" />;
    default: return <Info size={16} className="text-blue-500" />;
  }
};

const priorityColor = (p?: string) => {
  switch (p) {
    case 'HIGH': return 'border-l-red-500';
    case 'MEDIUM': return 'border-l-amber-500';
    default: return 'border-l-blue-500';
  }
};

export default function DosAnnouncements() {
  const { t } = useLanguage();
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

  if (loading) return <div className="p-6 text-slate-500">{t('common.loading')}</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader icon={Megaphone} title={t('nav.announcements')} subtitle={t('dashboard.overview')} />

      <DayOffsPanel />

      <div className="space-y-4">
        {announcements.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-6 text-center text-sm text-slate-500">No announcements yet</div>
        ) : (
          announcements.map((a) => (
            <div
              key={a.id}
              className={`bg-white rounded-xl shadow-sm p-6 border-l-4 ${priorityColor(a.priority)}`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  {priorityIcon(a.priority)}
                  <h3 className="text-lg font-semibold text-slate-900">{a.title}</h3>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  {a.target && (
                    <span className="px-2 py-1 bg-slate-100 rounded-full capitalize">{a.target.toLowerCase()}</span>
                  )}
                  <span>{new Date(a.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
              <p className="text-sm text-slate-600 whitespace-pre-wrap">{a.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
