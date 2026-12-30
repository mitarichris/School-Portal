import type { ReactNode } from 'react';

interface PageHeaderProps {
  icon: React.ElementType;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  /** Hide title/subtitle when the page is embedded inside a tabbed page, keeping actions */
  compact?: boolean;
}

export default function PageHeader({ icon: Icon, title, subtitle, actions, compact = false }: PageHeaderProps) {
  if (compact) return actions ? <div className="flex justify-end">{actions}</div> : null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 sm:w-11 sm:h-11 bg-sky-600 rounded-xl flex items-center justify-center shrink-0 shadow-sm">
          <Icon size={20} className="text-white sm:hidden" />
          <Icon size={22} className="text-white hidden sm:block" />
        </div>
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-slate-900 truncate">{title}</h1>
          {subtitle && <p className="text-xs sm:text-sm text-slate-500 truncate">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
