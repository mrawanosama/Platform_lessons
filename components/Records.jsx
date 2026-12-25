'use client';
import { useState } from 'react';
import { METHODS, isoDate } from '../lib/seed';
import { active, balanceOf, byId, uid } from '../lib/rules';
import { Page, Table, FormModal, Badge, useApp, money, niceDate } from './ui';

const STATES = [['present', 'حاضر'], ['late', 'متأخر'], ['absent', 'غايب']];

export function Attendance() {
  const { data, role, me, update } = useApp();
  const today = isoDate(new Date());
  const list = active(data).filter((s) => s.date <= today && (role !== 'teacher' || s.teacherId === me.id))
    .sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
  const [sel, setSel] = useState('');
  const s = byId(list, sel) || list[0];
  const marks = (s && data.attendance[s.id]) || {};
  const mark = (obj) => update((d) => ({ ...d, attendance: { ...d.attendance, [s.id]: { ...d.attendance[s.id], ...obj } } }), 'تم تسجيل الحضور');
  if (!s) return <Page title="الحضور والغياب"><p className="empty">مفيش حصص بدأت لسه</p></Page>;
  return (
    <Page title="الحضور والغياب" actions={<button className="btn" onClick={() => mark(Object.fromEntries(s.studentIds.map((i) => [i, 'present'])))}>الكل حاضر</button>}>
      <select className="search" aria-label="الحصة" value={s.id} onChange={(e) => setSel(e.target.value)}>
        {list.map((h) => <option key={h.id} value={h.id}>{byId(data.courses, h.courseId).name} — {h.date} — {h.start}</option>)}
      </select>
      <Table head={['الطالب', 'الحالة']} empty="مفيش طلبة في الحصة دي"
        rows={s.studentIds.map((id) => ({ key: id, cells: [byId(data.students, id)?.name,
          <div className="actions" key="m">{STATES.map(([k, l]) => <button key={k} aria-pressed={marks[id] === k} className={'chip ' + k + (marks[id] === k ? ' on' : '')} onClick={() => mark({ [id]: k })}>{l}</button>)}</div>] }))} />
    </Page>
  );
}

export function Grades() {
  const { data, role, me, update, confirm } = useApp();
  const [edit, setEdit] = useState(null);
  const courses = data.courses.filter((c) => role !== 'teacher' || c.teacherId === me.id);
  const list = data.grades
    .filter((g) => (role === 'student' ? g.studentId === me.id : courses.some((c) => c.id === g.courseId)))
    .sort((a, b) => b.date.localeCompare(a.date));
  const options = courses.flatMap((c) => data.students.filter((p) => p.grade === c.grade)
    .map((p) => ({ value: `${p.id}|${c.id}`, label: `${p.name} — ${c.name}` })));
  const save = ({ who, ...v }) => {
    if (v.max <= 0 || v.score < 0 || v.score > v.max) return 'الدرجة لازم تكون بين صفر والنهاية العظمى';
    const [studentId, courseId] = who.split('|');
    const g = { ...v, studentId, courseId, id: v.id || uid() };
    update((d) => ({ ...d, grades: v.id ? d.grades.map((x) => (x.id === g.id ? g : x)) : [...d.grades, g] }));
  };
  const canEdit = role !== 'student';
  return (
    <Page title="الدرجات والامتحانات" actions={canEdit && <button className="btn" onClick={() => setEdit({ who: '', title: '', score: '', max: 30, date: isoDate(new Date()) })}>+ درجة جديدة</button>}>
      <Table head={['الطالب', 'المادة', 'الامتحان', 'الدرجة', 'التقدير', ...(canEdit ? ['إجراءات'] : [])]}
        rows={list.map((g) => {
          const p = Math.round((g.score / g.max) * 100);
          return { key: g.id, cells: [byId(data.students, g.studentId)?.name, byId(data.courses, g.courseId)?.name, g.title, `${g.score} / ${g.max}`,
            <Badge key="b" tone={p >= 75 ? 'ok' : p >= 50 ? 'warn' : 'bad'}>{p}%</Badge>,
            ...(canEdit ? [<div className="actions" key="a">
              <button className="btn small ghost" onClick={() => setEdit({ ...g, who: `${g.studentId}|${g.courseId}` })}>تعديل</button>
              <button className="btn small danger" onClick={() => confirm('حذف الدرجة؟', () => update((d) => ({ ...d, grades: d.grades.filter((x) => x.id !== g.id) }), 'تم الحذف'))}>حذف</button>
            </div>] : [])] };
        })} />
      {edit && <FormModal title="درجة امتحان" initial={edit} onSave={save} onClose={() => setEdit(null)} fields={[
        { name: 'who', label: 'الطالب والمادة', type: 'select', options }, { name: 'title', label: 'اسم الامتحان' },
        { name: 'score', label: 'الدرجة', type: 'number', min: 0, step: 0.5 }, { name: 'max', label: 'من', type: 'number', min: 1 },
        { name: 'date', label: 'التاريخ', type: 'date' }]} />}
    </Page>
  );
}

export function Payments() {
  const { data, role, me, update, confirm } = useApp();
  const [edit, setEdit] = useState(null);
  const admin = role === 'admin';
  const list = data.payments.filter((p) => admin || p.studentId === me.id).sort((a, b) => b.date.localeCompare(a.date));
  const bal = !admin && balanceOf(data, me.id);
  const save = ({ who, ...v }) => {
    if (v.amount <= 0) return 'المبلغ لازم أكبر من صفر';
    const [studentId, courseId] = who.split('|');
    update((d) => ({ ...d, payments: [...d.payments, { ...v, studentId, courseId, id: uid() }] }), 'تم تسجيل الدفعة');
  };
  const options = data.students.flatMap((p) => data.courses.filter((c) => c.grade === p.grade)
    .map((c) => ({ value: `${p.id}|${c.id}`, label: `${p.name} — ${c.name}` })));
  return (
    <Page title="المصاريف" actions={admin && <button className="btn" onClick={() => setEdit({ who: '', amount: '', method: METHODS[0], date: isoDate(new Date()) })}>+ دفعة جديدة</button>}>
      {bal && <div className="stats">{[['المستحق', bal.due], ['المدفوع', bal.paid], ['الباقي', bal.rest]].map(([k, v]) => <div className="stat" key={k}><span>{k}</span><strong>{money(v)}</strong></div>)}</div>}
      <Table head={['الطالب', 'المادة', 'المبلغ', 'الطريقة', 'التاريخ', ...(admin ? ['إجراءات'] : [])]} empty="مفيش مدفوعات"
        rows={list.map((p) => ({ key: p.id, cells: [byId(data.students, p.studentId)?.name, byId(data.courses, p.courseId)?.name, money(p.amount), p.method, niceDate(p.date),
          ...(admin ? [<button key="d" className="btn small danger" onClick={() => confirm('حذف الدفعة؟', () => update((d) => ({ ...d, payments: d.payments.filter((x) => x.id !== p.id) }), 'تم الحذف'))}>حذف</button>] : [])] }))} />
      {edit && <FormModal title="تسجيل دفعة" initial={edit} onSave={save} onClose={() => setEdit(null)} fields={[
        { name: 'who', label: 'الطالب والمادة', type: 'select', options }, { name: 'amount', label: 'المبلغ (ج.م)', type: 'number', min: 1 },
        { name: 'method', label: 'طريقة الدفع', type: 'select', options: METHODS }, { name: 'date', label: 'التاريخ', type: 'date' }]} />}
    </Page>
  );
}

const AUDIENCE = [{ value: 'all', label: 'الكل' }, { value: 'student', label: 'الطلبة' }, { value: 'teacher', label: 'المدرسين' }];

export function Announcements() {
  const { data, role, update, confirm } = useApp();
  const [edit, setEdit] = useState(null);
  const list = data.announcements.filter((a) => role === 'admin' || a.audience === 'all' || a.audience === role);
  return (
    <Page title="الإعلانات" actions={role === 'admin' && <button className="btn" onClick={() => setEdit({ title: '', body: '', audience: 'all' })}>+ إعلان جديد</button>}>
      {!list.length && <p className="empty">مفيش إعلانات</p>}
      {list.map((a) => (
        <article className="card" key={a.id}>
          <h3>{a.title}</h3><p>{a.body}</p>
          <p className="muted">{niceDate(a.date)} · {AUDIENCE.find((x) => x.value === a.audience)?.label}</p>
          {role === 'admin' && <button className="btn small danger" onClick={() => confirm('حذف الإعلان؟', () => update((d) => ({ ...d, announcements: d.announcements.filter((x) => x.id !== a.id) }), 'تم الحذف'))}>حذف</button>}
        </article>
      ))}
      {edit && <FormModal title="إعلان جديد" initial={edit} onClose={() => setEdit(null)}
        onSave={(v) => update((d) => ({ ...d, announcements: [{ ...v, id: uid(), date: isoDate(new Date()) }, ...d.announcements] }), 'تم النشر')}
        fields={[{ name: 'title', label: 'العنوان' }, { name: 'audience', label: 'لمين', type: 'select', options: AUDIENCE }, { name: 'body', label: 'نص الإعلان', type: 'textarea' }]} />}
    </Page>
  );
}
