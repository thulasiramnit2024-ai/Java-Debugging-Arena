import { useState } from 'react';
import { Code2, Eye, EyeOff } from 'lucide-react';
import api from '../api';

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { data } = await api.post(`/auth/${mode}`, form);
      onLogin(data);
    } catch (e) { setError(e.response?.data?.message || 'Unable to connect to the server'); }
    finally { setLoading(false); }
  }
  return (
    <div className="login-page">
      <div className="login-art"><div className="login-grid" /><div className="login-brand"><div className="brand-mark large">J</div><div><h1>JAVA</h1><p>DEBUGGING ARENA</p></div></div><div className="code-window"><div><i /><i /><i /></div><code><span>public class</span> DebugMaster {'{'}<br />&nbsp;&nbsp;void solve() {'{' }<br />&nbsp;&nbsp;&nbsp;&nbsp;<b>debug.withPrecision();</b><br />&nbsp;&nbsp;{'}'}<br />{'}'}</code></div></div>
      <div className="login-form-wrap">
        <form className="login-form" onSubmit={submit}>
          <div className="login-icon"><Code2 /></div><h2>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2><p>{mode === 'login' ? 'Enter the arena and continue your run.' : 'Join the next Java debugging competition.'}</p>
          {mode === 'register' && <label>Full name<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Alex Morgan" /></label>}
          <label>Email address<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></label>
          <label>Password<div className="password"><input required type={show ? 'text' : 'password'} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="••••••••" /><button type="button" onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</button></div></label>
          {error && <div className="error">{error}</div>}
          <button className="primary" disabled={loading}>{loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
          <div className="mode-switch">{mode === 'login' ? 'New participant?' : 'Already registered?' } <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></div>
        </form>
      </div>
    </div>
  );
}
