import { useState, useEffect } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { Phone, Mail, ShieldCheck, GraduationCap, ClipboardList, Wallet } from 'lucide-react';

interface Contact {
  id?: string;
  _id?: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  phone?: string;
}

const ROLE_META: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  ADMIN: { label: 'School Administrator', icon: ShieldCheck, color: 'bg-blue-50 text-blue-600' },
  DOS: { label: 'Dean of Studies', icon: GraduationCap, color: 'bg-purple-50 text-purple-600' },
  DOD: { label: 'Dean of Discipline', icon: ClipboardList, color: 'bg-rose-50 text-rose-600' },
  BURSAR: { label: 'School Bursar', icon: Wallet, color: 'bg-teal-50 text-teal-600' },
};

export default function SchoolContacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/users/school-contacts');
        if (!cancelled) setContacts(res.data.contacts || []);
      } catch {
        if (!cancelled) setError('Failed to load school contacts');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div className="p-6 text-slate-500">Loading contacts...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <PageHeader icon={Phone} title="School Contacts" subtitle="Reach school leadership whenever you need help" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {contacts.map((c) => {
          const meta = ROLE_META[c.role] || { label: c.role, icon: ShieldCheck, color: 'bg-slate-50 text-slate-600' };
          const Icon = meta.icon;
          return (
            <div key={c._id || c.id} className="bg-white rounded-xl shadow-sm p-6 flex items-start gap-4">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${meta.color}`}>
                <Icon size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-slate-900">{c.firstName} {c.lastName}</h3>
                <p className="text-sm text-slate-500">{meta.label}</p>
                <div className="mt-3 space-y-1.5">
                  {c.phone ? (
                    <a href={`tel:${c.phone}`} className="flex items-center gap-2 text-sm font-medium text-sky-600 hover:text-sky-800">
                      <Phone size={15} /> {c.phone}
                    </a>
                  ) : (
                    <p className="text-sm text-slate-400">No phone available</p>
                  )}
                  <a href={`mailto:${c.email}`} className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 break-all">
                    <Mail size={15} className="shrink-0" /> {c.email}
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {contacts.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6 text-center text-sm text-slate-500">No contacts available</div>
      )}
    </div>
  );
}
