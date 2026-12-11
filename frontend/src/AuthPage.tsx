import { FormEvent, useState } from 'react';
import { User, api } from './api';

export default function AuthPage({ onAuth }: { onAuth: (token: string, u: User) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', adminCode: '' });
  const [error, setError] = useState('');
  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const body = mode === 'login' ? { email: form.email, password: form.password } : form;
      const res = await api(`/auth/${mode}`, 'POST', body);
      onAuth(res.token, res.user);
    } catch (err: any) { setError(err.message); }
  }

  const field = 'w-full rounded-lg border border-slate/30 bg-white px-3 py-2.5';
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <section className="flex flex-col justify-end bg-ink p-8 text-white md:p-14">
        <p className="mb-4 inline-block w-fit rounded bg-stub px-2 py-1 text-sm font-bold text-ink">Admit one</p>
        <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl">Gatefold</h1>
        <p className="mt-4 max-w-sm text-lg text-white/70">Pick an event, choose your seats, get your ticket. Cancel any time before doors open.</p>
      </section>
      <section className="flex items-center p-6 md:p-14">
        <form onSubmit={submit} className="mx-auto w-full max-w-sm space-y-4">
          <h2 className="text-3xl font-extrabold">{mode === 'login' ? 'Log in' : 'Create your account'}</h2>
          {mode === 'register' && <label className="block text-sm font-semibold">Name<input required className={field} value={form.name} onChange={set('name')} /></label>}
          <label className="block text-sm font-semibold">Email<input required type="email" className={field} value={form.email} onChange={set('email')} /></label>
          <label className="block text-sm font-semibold">Password<input required type="password" minLength={6} className={field} value={form.password} onChange={set('password')} /></label>
          {mode === 'register' && <label className="block text-sm font-semibold">Admin code <span className="font-normal text-slate">(optional)</span><input className={field} value={form.adminCode} onChange={set('adminCode')} /></label>}
          {error && <p role="alert" className="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-800">{error}</p>}
          <button className="w-full rounded-lg bg-signal py-3 font-bold text-white hover:brightness-110">{mode === 'login' ? 'Log in' : 'Sign up'}</button>
          <button type="button" className="text-sm text-slate underline" onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login'); }}>
            {mode === 'login' ? 'New here? Create an account' : 'Have an account? Log in'}
          </button>
        </form>
      </section>
    </div>
  );
}
