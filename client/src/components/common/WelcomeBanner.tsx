import { useAuth } from '../../context/useAuth';
import { useLanguage } from '../../context/LanguageContext';

function getGreeting(t: (key: string) => string): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function WelcomeBanner({ subtitle, name }: { subtitle?: string; name?: string }) {
  const { user } = useAuth();
  const { t } = useLanguage();

  return (
    <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-sky-800 rounded-xl shadow-sm p-4 sm:p-6 md:p-8 text-white">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold truncate">
            {getGreeting(t)}, {name ?? (user?.role === 'TEACHER' ? 'Teacher' : user?.firstName)}!
          </h2>
          {subtitle && <p className="text-blue-200 text-sm mt-1">{subtitle}</p>}
        </div>
        <p className="text-sm text-blue-200 shrink-0">{formatDate(new Date())}</p>
      </div>
    </div>
  );
}
