import { Outlet } from 'react-router-dom';
import { TopNav } from './TopNav';
import AgentWidget from '../agent/AgentWidget';

export function Layout() {
  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav />
      <main className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto">
        <Outlet />
      </main>
      <AgentWidget />
    </div>
  );
}
