import { Link } from 'react-router-dom';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ElementType;
  to?: string;
  color?: string;
  onClick?: () => void;
}

function StatCardContent({ label, value, icon: Icon, color }: Omit<StatCardProps, 'to' | 'onClick'>) {
  return (
    <>
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${color || 'bg-sky-50'}`}>
        <Icon size={24} className={color ? undefined : 'text-sky-600'} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
      </div>
    </>
  );
}

export default function StatCard({ label, value, icon, to, color, onClick }: StatCardProps) {
  const content = (
    <div className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4">
      <StatCardContent label={label} value={value} icon={icon} color={color} />
      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium transition-colors group-hover:bg-sky-600 group-hover:text-white shrink-0">
        View
      </span>
    </div>
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="block group w-full text-left cursor-pointer">
        {content}
      </button>
    );
  }
  if (!to) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4">
        <StatCardContent label={label} value={value} icon={icon} color={color} />
      </div>
    );
  }
  return (
    <Link to={to} className="block group">
      {content}
    </Link>
  );
}
