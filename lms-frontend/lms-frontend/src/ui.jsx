import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { imgUrl } from './api.js';

export const fmt = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

export function useLoad(fn, deps = []) {
  const [s, set] = useState({ data: null, loading: true, error: null });
  const load = useCallback(() => {
    set((p) => ({ ...p, loading: true, error: null }));
    fn()
      .then((data) => set({ data, loading: false, error: null }))
      .catch((error) => set({ data: null, loading: false, error }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { load(); }, [load]);
  return { ...s, reload: load };
}

export function useAct(reload) {
  const [msg, setMsg] = useState(null);
  const run = async (fn, ok) => {
    try {
      await fn();
      setMsg({ type: 'ok', text: ok });
      if (reload) reload();
      return true;
    } catch (e) {
      setMsg({ type: 'err', text: `That did not work (server said ${e.response?.status || 'nothing'}). Check the backend console.` });
      return false;
    }
  };
  return [msg, run];
}

export const Notice = ({ msg }) => (msg ? <p className={`notice ${msg.type}`} role="status">{msg.text}</p> : null);

export function Async({ s, emptyText, children }) {
  if (s.loading) return <p className="muted">Loading…</p>;
  if (s.error) return <p className="notice err">Could not load this. Check that the backend is running on port 8080.</p>;
  if (Array.isArray(s.data) && !s.data.length) return <p className="muted">{emptyText || 'Nothing here yet.'}</p>;
  return children(s.data);
}

export function Protected({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

export const Field = ({ label, children }) => (
  <label className="field"><span>{label}</span>{children}</label>
);

export function Cover({ course }) {
  if (course.image) return <img className="cover" src={imgUrl(course.image)} alt="" />;
  const hue = (course.id * 47) % 360;
  return <div className="cover ph" style={{ background: `hsl(${hue} 32% 36%)` }}>{(course.name || '?')[0]}</div>;
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map(([k, label]) => (
        <button key={k} role="tab" aria-selected={value === k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{label}</button>
      ))}
    </div>
  );
}
