import { useState } from 'react';
import { User, setToken } from './api';
import AuthPage from './AuthPage';
import EventsPage from './EventsPage';
import BookingsPage from './BookingsPage';
import AdminPage from './AdminPage';

type Tab = 'events' | 'bookings' | 'manage';

export default function App() {
  const [user, setUser] = useState<User | null>(() => JSON.parse(localStorage.getItem('user') ?? 'null'));
  const [tab, setTab] = useState<Tab>('events');

  const signIn = (token: string, u: User) => { setToken(token); localStorage.setItem('user', JSON.stringify(u)); setUser(u); };
  const signOut = () => { setToken(''); localStorage.removeItem('user'); setUser(null); setTab('events'); };

  if (!user) return <AuthPage onAuth={signIn} />;

  const tabs: [Tab, string][] = [['events', 'Events'], ['bookings', 'My bookings'], ...(user.role === 'admin' ? [['manage', 'Manage'] as [Tab, string]] : [])];

  return (
    <div className="min-h-screen">
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <h1 className="text-2xl font-extrabold tracking-tight">Gatefold</h1>
          <nav className="flex gap-1" aria-label="Main">
            {tabs.map(([key, label]) => (
              <button key={key} onClick={() => setTab(key)} aria-current={tab === key}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === key ? 'bg-stub text-ink' : 'text-white/80 hover:bg-white/10'}`}>
                {label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-white/70">{user.name}{user.role === 'admin' && ' (admin)'}</span>
            <button onClick={signOut} className="rounded-full border border-white/30 px-3 py-1 hover:bg-white/10">Log out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        {tab === 'events' && <EventsPage />}
        {tab === 'bookings' && <BookingsPage />}
        {tab === 'manage' && user.role === 'admin' && <AdminPage />}
      </main>
    </div>
  );
}
