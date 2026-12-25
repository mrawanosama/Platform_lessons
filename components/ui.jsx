'use client';
import { createContext, useContext, useEffect, useState } from 'react';

export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
export const money = (n) => `${n.toLocaleString('en-US')} ج.م`;
export const niceDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
export const niceTime = (hm) => { const [h, m] = hm.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`; };

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button className="icon" onClick={onClose} aria-label="إغلاق">✕</button></header>
        {children}
      </div>
    </div>
  );
}

// فورم عام: fields = [{name,label,type,options,required,min,max}]
export function FormModal({ title, fields, initial, onSave, onClose }) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const out = { ...v };
    for (const f of fields) {
      if (f.type === 'number') out[f.name] = Number(out[f.name]);
      else if (typeof out[f.name] === 'string') out[f.name] = out[f.name].trim();
      if (f.required !== false && (out[f.name] === '' || out[f.name] == null)) return setError(`اكتب ${f.label}`);
    }
    const msg = onSave(out);
    if (msg) setError(msg); else onClose();
  };
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="form">
        {fields.map((f) => {
          const props = {
            id: 'f-' + f.name, value: v[f.name] ?? '', required: f.required !== false,
            onChange: (e) => { setError(''); setV({ ...v, [f.name]: e.target.value, ...(f.patch?.(e.target.value) || {}) }); },
          };
          return (
            <label key={f.name} className={f.type === 'textarea' ? 'wide' : ''}>
              <span>{f.label}</span>
              {f.type === 'select' ? (
                <select {...props}>
                  <option value="">اختار…</option>
                  {f.options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
                </select>
              ) : f.type === 'textarea' ? <textarea rows="4" {...props} />
                : <input type={f.type || 'text'} min={f.min} max={f.max} step={f.step} {...props} />}
            </label>
          );
        })}
        {error && <p className="error wide" role="alert">{error}</p>}
        <div className="actions wide"><button className="btn">حفظ</button><button type="button" className="btn ghost" onClick={onClose}>إلغاء</button></div>
      </form>
    </Modal>
  );
}

export function Page({ title, actions, children }) {
  return (<><div className="page-head"><h1>{title}</h1><div className="actions">{actions}</div></div>{children}</>);
}

export function Table({ head, rows, empty = 'مفيش بيانات لسه' }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.key}>{r.cells.map((c, i) => <td key={i} data-label={head[i]}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export const Badge = ({ tone = '', children }) => <span className={'badge ' + tone}>{children}</span>;

// تصدير: تحميل ملف أو نسخ النص (بعض المتصفحات المضمّنة بتمنع التحميل)
export function ExportModal({ name, text, onClose }) {
  const [copied, setCopied] = useState('');
  const canDownload = typeof window !== 'undefined' && !window.claude;
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const copy = () => navigator.clipboard.writeText(text).then(() => setCopied('اتنسخ ✓'), () => setCopied('حدد النص وانسخه يدوي'));
  return (
    <Modal title={'تصدير ' + name} onClose={onClose}>
      <textarea className="export" readOnly rows="10" value={text} dir="ltr" />
      <div className="actions">
        {canDownload && <button className="btn" onClick={download}>تحميل الملف</button>}
        <button className="btn ghost" onClick={copy}>{copied || 'نسخ'}</button>
      </div>
    </Modal>
  );
}
