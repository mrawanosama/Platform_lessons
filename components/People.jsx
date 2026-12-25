'use client';
import { useState } from 'react';
import { GRADES } from '../lib/seed';
import { attendanceRate, balanceOf, byId, uid } from '../lib/rules';
import { Page, Table, FormModal, Modal, Badge, useApp, money } from './ui';

// شاشة إضافة/تعديل/حذف عامة تستخدمها الطلبة والمدرسين والمواد
function Crud({ title, collection, addLabel, fields, blank, head, cells, searchText, validate, onDelete, extra }) {
  const { data, update, confirm, notify } = useApp();
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null);
  const list = data[collection].filter((x) => searchText(x, data).includes(q.trim()));
  const save = (v) => {
    const msg = validate?.(v, data);
    if (msg) return msg;
    update((d) => ({ ...d, [collection]: v.id ? d[collection].map((x) => (x.id === v.id ? v : x)) : [...d[collection], { ...v, id: uid() }] }));
  };
  const remove = (x) => {
    const { error, next, warn } = onDelete(data, x);
    if (error) return notify(error);
    confirm(warn || `حذف «${x.name}»؟`, () => update(next, 'تم الحذف'));
  };
  return (
    <Page title={title} actions={<button className="btn" onClick={() => setEdit(blank)}>+ {addLabel}</button>}>
      <input className="search" placeholder="بحث…" aria-label="بحث" value={q} onChange={(e) => setQ(e.target.value)} />
      <Table head={[...head, 'إجراءات']} rows={list.map((x) => ({ key: x.id, cells: [...cells(x, data),
        <div className="actions" key="a">
          {extra?.(x)}
          <button className="btn small ghost" onClick={() => setEdit(x)}>تعديل</button>
          <button className="btn small danger" onClick={() => remove(x)}>حذف</button>
        </div>] }))} />
      {edit && <FormModal title={edit.id ? 'تعديل' : addLabel} fields={fields(data, edit)} initial={edit} onSave={save} onClose={() => setEdit(null)} />}
    </Page>
  );
}

const phone = (v) => (/^01\d{9}$/.test(v) ? null : 'رقم الموبايل لازم 11 رقم ويبدأ بـ 01');

export function Students() {
  const { data } = useApp();
  const [file, setFile] = useState(null);
  const s = file && byId(data.students, file);
  return (
    <>
      <Crud title="الطلبة" collection="students" addLabel="طالب جديد"
        blank={{ name: '', grade: '', phone: '', parentPhone: '' }}
        fields={() => [
          { name: 'name', label: 'اسم الطالب' }, { name: 'grade', label: 'الصف', type: 'select', options: GRADES },
          { name: 'phone', label: 'موبايل الطالب' }, { name: 'parentPhone', label: 'موبايل ولي الأمر' }]}
        validate={(v, d) => phone(v.phone) || phone(v.parentPhone) ||
          (d.sessions.some((h) => h.studentIds.includes(v.id) && byId(d.courses, h.courseId).grade !== v.grade)
            ? 'الطالب مسجل في حصص لصفه الحالي، الغي تسجيله منها الأول' : null)}
        head={['الاسم', 'الصف', 'الموبايل', 'الحضور', 'الرصيد']}
        searchText={(x) => x.name + x.phone + x.grade}
        cells={(x, d) => {
          const rate = attendanceRate(d, x.id), { rest } = balanceOf(d, x.id);
          return [x.name, x.grade, x.phone, rate == null ? '—' : rate + '%',
            <Badge key="b" tone={rest > 0 ? 'bad' : 'ok'}>{rest > 0 ? 'عليه ' + money(rest) : rest < 0 ? 'له ' + money(-rest) : 'خالص'}</Badge>];
        }}
        extra={(x) => <button className="btn small" onClick={() => setFile(x.id)}>الملف</button>}
        onDelete={(d, x) => ({
          warn: `حذف «${x.name}» هيمسح تسجيلاته وحضوره ودرجاته ومدفوعاته. متأكد؟`,
          next: (d) => ({
            ...d, students: d.students.filter((p) => p.id !== x.id),
            sessions: d.sessions.map((h) => ({ ...h, studentIds: h.studentIds.filter((i) => i !== x.id) })),
            attendance: Object.fromEntries(Object.entries(d.attendance).map(([k, m]) => { const { [x.id]: _, ...rest } = m; return [k, rest]; })),
            grades: d.grades.filter((g) => g.studentId !== x.id), payments: d.payments.filter((p) => p.studentId !== x.id),
          }),
        })} />
      {s && (
        <Modal title={'ملف الطالب: ' + s.name} onClose={() => setFile(null)}>
          <p>{s.grade} — ولي الأمر: {s.parentPhone}</p>
          <h3>الحصص المسجلة</h3>
          <ul>{data.sessions.filter((h) => h.studentIds.includes(s.id)).map((h) => <li key={h.id}>{byId(data.courses, h.courseId).name} — {h.date} {h.status === 'cancelled' && '(ملغية)'}</li>)}</ul>
          <h3>الدرجات</h3>
          <ul>{data.grades.filter((g) => g.studentId === s.id).map((g) => <li key={g.id}>{g.title}: {g.score} من {g.max}</li>)}</ul>
          <h3>الحساب</h3>
          <p>المستحق {money(balanceOf(data, s.id).due)} — المدفوع {money(balanceOf(data, s.id).paid)}</p>
        </Modal>
      )}
    </>
  );
}

export function Teachers() {
  return <Crud title="المدرسين" collection="teachers" addLabel="مدرس جديد"
    blank={{ name: '', subject: '', phone: '' }}
    fields={() => [{ name: 'name', label: 'اسم المدرس' }, { name: 'subject', label: 'التخصص' }, { name: 'phone', label: 'الموبايل' }]}
    validate={(v) => phone(v.phone)}
    head={['الاسم', 'التخصص', 'الموبايل', 'المواد', 'الحصص']}
    searchText={(x) => x.name + x.subject + x.phone}
    cells={(x, d) => [x.name, x.subject, x.phone, d.courses.filter((c) => c.teacherId === x.id).length, d.sessions.filter((h) => h.teacherId === x.id).length]}
    onDelete={(d, x) => d.courses.some((c) => c.teacherId === x.id) || d.sessions.some((h) => h.teacherId === x.id)
      ? { error: 'المدرس مرتبط بمواد أو حصص، انقلها أو امسحها الأول' }
      : { next: (d) => ({ ...d, teachers: d.teachers.filter((t) => t.id !== x.id) }) }} />;
}

export function Courses() {
  return <Crud title="المواد" collection="courses" addLabel="مادة جديدة"
    blank={{ name: '', grade: '', teacherId: '', price: 50 }}
    fields={(d) => [
      { name: 'name', label: 'اسم المادة' }, { name: 'grade', label: 'الصف', type: 'select', options: GRADES },
      { name: 'teacherId', label: 'المدرس', type: 'select', options: d.teachers.map((t) => ({ value: t.id, label: t.name })) },
      { name: 'price', label: 'سعر الحصة (ج.م)', type: 'number', min: 0 }]}
    validate={(v, d) => {
      const old = byId(d.courses, v.id);
      return old && old.grade !== v.grade && d.sessions.some((h) => h.courseId === v.id && h.studentIds.length)
        ? 'في طلبة مسجلين في حصص المادة، مينفعش تغير الصف' : null;
    }}
    head={['المادة', 'الصف', 'المدرس', 'سعر الحصة']}
    searchText={(x, d) => x.name + x.grade + (byId(d.teachers, x.teacherId)?.name || '')}
    cells={(x, d) => [x.name, x.grade, byId(d.teachers, x.teacherId)?.name, money(x.price)]}
    onDelete={(d, x) => d.sessions.some((h) => h.courseId === x.id) || d.grades.some((g) => g.courseId === x.id) || d.payments.some((p) => p.courseId === x.id)
      ? { error: 'المادة ليها حصص أو درجات أو مدفوعات، مينفعش تتمسح' }
      : { next: (d) => ({ ...d, courses: d.courses.filter((c) => c.id !== x.id) }) }} />;
}
