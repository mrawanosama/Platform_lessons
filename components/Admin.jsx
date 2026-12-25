'use client';
import { useState } from 'react';
import { seedData } from '../lib/seed';
import { isValidData } from '../lib/store';
import { active, attendanceRate, balanceOf, byId, toCSV } from '../lib/rules';
import { Page, Table, ExportModal, useApp, money } from './ui';

export function Reports() {
  const { data } = useApp();
  const [out, setOut] = useState(null);
  const students = data.students.map((s) => {
    const b = balanceOf(data, s.id), r = attendanceRate(data, s.id);
    return [s.name, s.grade, r == null ? '—' : r + '%', b.due, b.paid, b.rest];
  });
  const teachers = data.teachers.map((t) => {
    const hs = active(data).filter((h) => h.teacherId === t.id);
    return [t.name, hs.length, hs.reduce((n, h) => n + h.studentIds.length, 0),
      hs.reduce((n, h) => n + h.studentIds.length * byId(data.courses, h.courseId).price, 0)];
  });
  const sHead = ['الطالب', 'الصف', 'الحضور', 'المستحق', 'المدفوع', 'الباقي'];
  const tHead = ['المدرس', 'عدد الحصص', 'إجمالي الحجوزات', 'قيمة الحجوزات'];
  const btn = (name, head, rows) => <button className="btn ghost" onClick={() => setOut({ name, text: toCSV([head, ...rows]) })}>تصدير {name.replace('.csv', '') === 'students' ? 'الطلبة' : 'المدرسين'} (Excel)</button>;
  return (
    <Page title="التقارير" actions={<>{btn('students.csv', sHead, students)}{btn('teachers.csv', tHead, teachers)}</>}>
      <h2>تقرير الطلبة</h2>
      <Table head={sHead} rows={students.map((r, i) => ({ key: data.students[i].id, cells: [r[0], r[1], r[2], money(r[3]), money(r[4]), money(r[5])] }))} />
      <h2>تقرير المدرسين</h2>
      <Table head={tHead} rows={teachers.map((r, i) => ({ key: data.teachers[i].id, cells: [r[0], r[1], r[2], money(r[3])] }))} />
      {out && <ExportModal {...out} onClose={() => setOut(null)} />}
    </Page>
  );
}

export function Prefs() {
  const { data, update, confirm, notify, setData } = useApp();
  const [name, setName] = useState(data.platform);
  const [out, setOut] = useState(false);
  const restore = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const d = JSON.parse((await file.text()).replace(/^\ufeff/, ''));
      if (!isValidData(d)) throw new Error();
      confirm('استرجاع النسخة هيستبدل كل البيانات الحالية. متأكد؟', () => { setData(d); notify('تم الاسترجاع'); });
    } catch { notify('الملف مش نسخة احتياطية صحيحة'); }
  };
  return (
    <Page title="الإعدادات">
      <form className="card form" onSubmit={(e) => { e.preventDefault(); if (name.trim()) update((d) => ({ ...d, platform: name.trim() })); }}>
        <label><span>اسم المنصة</span><input id="pname" value={name} onChange={(e) => setName(e.target.value)} required /></label>
        <div className="actions"><button className="btn">حفظ الاسم</button></div>
      </form>
      <div className="card">
        <h3>النسخ الاحتياطي</h3>
        <p>البيانات محفوظة على المتصفح ده بس. خد نسخة كل فترة.</p>
        <div className="actions">
          <button className="btn" onClick={() => setOut(true)}>تصدير نسخة</button>
          <label className="btn ghost file">استرجاع نسخة<input type="file" accept=".json,application/json" onChange={restore} /></label>
        </div>
      </div>
      <div className="card">
        <h3>مسح وبداية من جديد</h3>
        <div className="actions">
          <button className="btn ghost" onClick={() => confirm('ترجيع البيانات التجريبية؟ بياناتك الحالية هتتمسح.', () => { setData(seedData()); notify('تم'); })}>البيانات التجريبية</button>
          <button className="btn danger" onClick={() => confirm('مسح كل البيانات والبدء بمنصة فاضية؟', () => update((d) => ({ ...d, teachers: [], courses: [], students: [], sessions: [], attendance: {}, grades: [], payments: [], announcements: [] }), 'المنصة فاضية وجاهزة'))}>منصة فاضية</button>
        </div>
      </div>
      {out && <ExportModal name="backup.json" text={JSON.stringify(data, null, 2)} onClose={() => setOut(false)} />}
    </Page>
  );
}
