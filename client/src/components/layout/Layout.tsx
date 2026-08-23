import { Outlet } from 'react-router-dom';
import { TopNav } from './TopNav';

export function Layout() {
  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav />
      <main className="p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
