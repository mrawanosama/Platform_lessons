'use client';
import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { Ctx, Modal } from './ui';
import Dashboard from './Dashboard';
import { Students, Teachers, Courses } from './People';
import Sessions from './Sessions';
import { Attendance, Grades, Payments, Announcements } from './Records';
import { Reports, Prefs } from './Admin';

// القائمة: key, الاسم, المكوّن, مين يشوفها
const PAGES = [
  ['home', 'الرئيسية', Dashboard, ['admin', 'teacher', 'student']],
  ['sessions', 'الحصص والتسجيل', Sessions, ['admin', 'teacher', 'student']],
  ['students', 'الطلبة', Students, ['admin']],
  ['teachers', 'المدرسين', Teachers, ['admin']],
  ['courses', 'المواد', Courses, ['admin']],
  ['attendance', 'الحضور والغياب', Attendance, ['admin', 'teacher']],
  ['grades', 'الدرجات', Grades, ['admin', 'teacher', 'student']],
  ['payments', 'المصاريف', Payments, ['admin', 'student']],
  ['news', 'الإعلانات', Announcements, ['admin', 'teacher', 'student']],
  ['reports', 'التقارير', Reports, ['admin']],
  ['prefs', 'الإعدادات', Prefs, ['admin']],
];

export default function App() {
  const [data, setData] = useStore();
  const [page, setPage] = useState('home');
  const [user, setUser] = useState({ role: 'admin', id: '' });
  const [menu, setMenu] = useState(false);
  const [ask, setAsk] = useState(null);
  const [toast, setToast] = useState('');
  const [theme, setTheme] = useState('');

  useEffect(() => {
    const read = () => setPage(location.hash.slice(1) || 'home');
    read(); addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);
  useEffect(() => { if (theme) document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2500); return () => clearTimeout(t); }, [toast]);

  if (!data) return <p className="empty">جاري التحميل…</p>;

  // لو المستخدم المختار اتمسح نرجع لأول واحد
  const people = user.role === 'teacher' ? data.teachers : user.role === 'student' ? data.students : [];
  const me = people.find((p) => p.id === user.id) || people[0];
  const role = user.role !== 'admin' && !me ? 'admin' : user.role;
  const allowed = PAGES.filter((p) => p[3].includes(role));
  const current = allowed.find((p) => p[0] === page) || allowed[0];
  const View = current[2];

  const ctx = {
    data, role, me,
    update: (fn, msg = 'تم الحفظ') => { setData((d) => fn(d)); setToast(msg); },
    confirm: (text, yes) => setAsk({ text, yes }),
    notify: setToast, setData,
  };
  const toggleTheme = () => {
    const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(dark ? 'light' : 'dark');
  };

  return (
    <Ctx.Provider value={ctx}>
      <div className="shell">
        <aside className={menu ? 'open' : ''}>
          <div className="brand"><b>{data.platform}</b><small>منصة إدارة الدروس</small></div>
          <nav>
            {allowed.map(([key, label]) => (
              <a key={key} href={'#' + key} className={current[0] === key ? 'on' : ''} onClick={() => setMenu(false)}>{label}</a>
            ))}
          </nav>
        </aside>
        {menu && <div className="shade" onClick={() => setMenu(false)} />}
        <div className="main">
          <div className="topbar">
            <button className="icon burger" onClick={() => setMenu(true)} aria-label="القائمة">☰</button>
            <select aria-label="نوع الحساب" value={role} onChange={(e) => setUser({ role: e.target.value, id: '' })}>
              <option value="admin">حساب الإدارة</option>
              <option value="teacher">حساب مدرس</option>
              <option value="student">حساب طالب</option>
            </select>
            {role !== 'admin' && (
              <select aria-label="الاسم" value={me.id} onChange={(e) => setUser({ role, id: e.target.value })}>
                {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            )}
            <button className="icon push" onClick={toggleTheme} aria-label="تغيير المظهر">◐</button>
          </div>
          <main><View key={role + (me?.id || '')} /></main>
        </div>
      </div>
      {ask && (
        <Modal title="تأكيد" onClose={() => setAsk(null)}>
          <p>{ask.text}</p>
          <div className="actions">
            <button className="btn danger" onClick={() => { ask.yes(); setAsk(null); }}>أيوه، متأكد</button>
            <button className="btn ghost" onClick={() => setAsk(null)}>إلغاء</button>
          </div>
        </Modal>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </Ctx.Provider>
  );
}
