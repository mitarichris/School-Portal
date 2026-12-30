import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from './PageHeader';

export interface TabItem {
  key: string;
  label: string;
  icon: React.ElementType;
  /** Rendered lazily so only the active tab loads data */
  content: () => ReactNode;
}

interface TabbedPageProps {
  icon: React.ElementType;
  title: string;
  subtitle?: string | ((tabKey: string) => string);
  tabs: readonly TabItem[];
}

/** Combines several pages into one menu entry, with tabs synced to the `view` query param. */
export default function TabbedPage({ icon, title, subtitle, tabs }: TabbedPageProps) {
  const [params, setParams] = useSearchParams();
  const raw = params.get('view');
  const activeTab = tabs.find((t) => t.key === raw) || tabs[0];
  const activeSubtitle = typeof subtitle === 'function' ? subtitle(activeTab.key) : subtitle;

  const selectTab = (key: string) => {
    const next = new URLSearchParams(params);
    if (key === tabs[0].key) next.delete('view');
    else next.set('view', key);
    setParams(next);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader icon={icon} title={title} subtitle={activeSubtitle} />

      <div className="bg-white rounded-xl shadow-sm p-2 flex flex-wrap gap-1">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => selectTab(key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab.key === key ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {activeTab.content()}
    </div>
  );
}
