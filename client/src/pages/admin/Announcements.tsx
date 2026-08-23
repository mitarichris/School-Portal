import { useState, useEffect } from 'react';
import api from '../../api/client';
import { Megaphone, Send, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DayOffsPanel from '../../components/common/DayOffsPanel';
import type { Announcement } from '../../types';

export default function Announcements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [target, setTarget] = useState('ALL');
  const [priority, setPriority] = useState('NORMAL');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const fetchAnnouncements = async () => {
    try {
      const res = await api.get('/announcements');
      setAnnouncements(res.data.announcements || []);
    } catch {
      setError('Failed to load announcements');
    } finally {
      setLoading(false);
    }
  };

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      await api.post('/announcements', { title, content, target, priority });
      setTitle('');
      setContent('');
      setTarget('ALL');
      setPriority('NORMAL');
      fetchAnnouncements();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setSubmitError(error?.response?.data?.message || 'Failed to create announcement');
    } finally {
      setSubmitting(false);
    }
  };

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

  if (loading) return <div className="p-6 text-slate-500">Loading announcements...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <PageHeader icon={Megaphone} title="Announcements" subtitle="Communicate with the whole school" />

      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Create Announcement</h2>
        {submitError && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{submitError}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
            />
          </div>
          <div>
            <textarea
              placeholder="Content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              rows={4}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none resize-none"
            />
          </div>
          <div className="flex flex-wrap gap-4">
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            >
              <option value="ALL">All</option>
              <option value="STUDENT">Students</option>
              <option value="TEACHER">Teachers</option>
              <option value="PARENT">Parents</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            >
              <option value="NORMAL">Normal</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-4 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50 transition-colors"
          >
            <Send size={16} />
            {submitting ? 'Posting...' : 'Post Announcement'}
          </button>
        </form>
      </div>

      <DayOffsPanel admin />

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
