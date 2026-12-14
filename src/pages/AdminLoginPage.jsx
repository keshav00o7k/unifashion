import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@wearnova.in');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch('/api/admin/me')
      .then(() => navigate('/admin/dashboard'))
      .catch(() => {});
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-white border border-[#E7E3DA] p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 mx-auto bg-[#111111] text-[#FAF9F6] flex items-center justify-center">
            <ShieldCheck size={20} />
          </div>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E8A82]">WearNova Atelier</p>
          <h1 className="font-editorial text-3xl">Admin Portal Sign In</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#5A5854] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D8D2C7] bg-[#FAF9F6] outline-none focus:border-[#111111]"
            />
          </div>

          {error && <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#111111] text-[#FAF9F6] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#262626] inline-flex items-center justify-center gap-2"
          >
            <Lock size={14} /> {loading ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="text-[11px] text-[#8E8A82] text-center border-t border-[#E7E3DA] pt-4">
          Default demo credentials: <span className="font-mono text-[#111111]">admin@wearnova.in</span> /{' '}
          <span className="font-mono text-[#111111]">WearNova@2026</span>
        </div>
      </div>
    </div>
  );
}

