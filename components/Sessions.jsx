'use client';
import { useState } from 'react';
import { ROOMS, isoDate, addDays } from '../lib/seed';
import { byId, uid, sessionConflict, enrollError } from '../lib/rules';
import { Page, FormModal, Modal, Badge, useApp, money, niceDate, niceTime } from './ui';

export default function Sessions() {
  const { data, role, me, update, confirm, notify } = useApp();
  const today = isoDate(new Date());
  const [when, setWhen] = useState('next');
  const [teacher, setTeacher] = useState('');
  const [edit, setEdit] = useState(null);
  const [roster, setRoster] = useState(null);

  const list = data.sessions
    .filter((s) => (when === 'all' ? true : when === 'next' ? s.date >= today : s.date < today))
    .filter((s) => (role === 'teacher' ? s.teacherId === me.id : !teacher || s.teacherId === teacher))
    .filter((s) => role !== 'student' || byId(data.courses, s.courseId).grade === me.grade)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const days = [...new Set(list.map((s) => s.date))];

  const courseOptions = data.courses.map((c) => ({ value: c.id, label: `${c.name} — ${c.grade} — ${byId(data.teachers, c.teacherId)?.name}` }));
  const fields = [
    { name: 'courseId', label: 'المادة', type: 'select', options: courseOptions },
    { name: 'date', label: 'التاريخ', type: 'date' },
    { name: 'start', label: 'ساعة البداية', type: 'time' },
    { name: 'duration', label: 'المدة (دقيقة)', type: 'number', min: 15, max: 300 },
    { name: 'room', label: 'المكان', type: 'select', options: ROOMS },
    { name: 'capacity', label: 'السعة', type: 'number', min: 1, max: 500 },
    ...(edit && !edit.id ? [{ name: 'weeks', label: 'تكرار أسبوعي (عدد الأسابيع)', type: 'number', min: 1, max: 20 }] : []),
  ];

  const save = ({ weeks = 1, ...v }) => {
    const course = byId(data.courses, v.courseId);
    if (v.studentIds.length && course.grade !== byId(data.courses, edit.courseId).grade) return 'في طلبة مسجلين من صف تاني';
    const made = [];
    for (let i = 0; i < (v.id ? 1 : weeks); i++) {
      const s = { ...v, id: v.id || uid(), teacherId: course.teacherId, date: addDays(v.date, i * 7) };
      const err = s.status !== 'cancelled' && sessionConflict({ ...data, sessions: [...data.sessions, ...made] }, s);
      if (err) return err;
      made.push(s);
    }
    update((d) => ({ ...d, sessions: v.id ? d.sessions.map((s) => (s.id === v.id ? made[0] : s)) : [...d.sessions, ...made] }),
      v.id ? 'تم التعديل' : `تم إضافة ${made.length} حصة`);
  };

  const setStudents = (s, ids, msg) => update((d) => ({
    ...d, sessions: d.sessions.map((x) => (x.id === s.id ? { ...x, studentIds: ids } : x)),
  }), msg);
  const enroll = (s, id) => {
    const err = enrollError(data, s, id);
    if (err) return notify(err);
    setStudents(s, [...s.studentIds, id], 'تم التسجيل');
  };
  const unenroll = (s, id) => {
    if (data.attendance[s.id]?.[id]) return notify('اتسجل حضور للطالب، مينفعش يتلغي تسجيله');
    setStudents(s, s.studentIds.filter((x) => x !== id), 'تم إلغاء التسجيل');
  };
  const toggleCancel = (s) => {
    const status = s.status === 'cancelled' ? 'scheduled' : 'cancelled';
    if (status === 'scheduled') { const err = sessionConflict(data, { ...s, status }); if (err) return notify(err); }
    update((d) => ({ ...d, sessions: d.sessions.map((x) => (x.id === s.id ? { ...x, status } : x)) }));
  };
  const remove = (s) => confirm('حذف الحصة نهائياً مع سجل حضورها؟', () => update((d) => {
    const { [s.id]: _, ...attendance } = d.attendance;
    return { ...d, attendance, sessions: d.sessions.filter((x) => x.id !== s.id) };
  }, 'تم الحذف'));

  const rs = roster && byId(data.sessions, roster);
  const available = rs ? data.students.filter((p) => p.grade === byId(data.courses, rs.courseId).grade && !rs.studentIds.includes(p.id)) : [];

  return (
    <Page title="الحصص والتسجيل" actions={role === 'admin' && (
      <button className="btn" onClick={() => setEdit({ courseId: '', date: today, start: '16:00', duration: 90, room: ROOMS[0], capacity: 25, weeks: 1, studentIds: [], status: 'scheduled' })}>+ حصة جديدة</button>)}>
      <div className="filters">
        {[['next', 'الجاية'], ['past', 'اللي فاتت'], ['all', 'الكل']].map(([k, l]) => <button key={k} className={'chip' + (when === k ? ' on' : '')} onClick={() => setWhen(k)}>{l}</button>)}
        {role !== 'teacher' && (
          <select aria-label="المدرس" value={teacher} onChange={(e) => setTeacher(e.target.value)}>
            <option value="">كل المدرسين</option>
            {data.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>)}
      </div>
      {!days.length && <p className="empty">مفيش حصص هنا</p>}
      {days.map((day) => (
        <section key={day}>
          <h2>{niceDate(day)} {day === today && <Badge tone="ok">النهارده</Badge>}</h2>
          <div className="grid">
            {list.filter((s) => s.date === day).map((s) => {
              const c = byId(data.courses, s.courseId), full = s.studentIds.length >= s.capacity, off = s.status === 'cancelled';
              const joined = role === 'student' && s.studentIds.includes(me.id);
              return (
                <article className={'card session' + (off ? ' off' : '')} key={s.id}>
                  <div className="time">{niceTime(s.start)}<small>{s.duration} دقيقة</small></div>
                  <h3>{c.name}</h3>
                  <p>{byId(data.teachers, s.teacherId)?.name} · {s.room}</p>
                  <p>{c.grade} · {money(c.price)}</p>
                  <meter min="0" max={s.capacity} value={s.studentIds.length} />
                  <p>{s.studentIds.length} من {s.capacity} {off ? <Badge tone="bad">ملغية</Badge> : full && <Badge tone="warn">مكتملة</Badge>}</p>
                  <div className="actions">
                    {role === 'student' ? (joined
                      ? <><Badge tone="ok">مسجل ✓</Badge>{s.date >= today && <button className="btn small ghost" onClick={() => unenroll(s, me.id)}>إلغاء التسجيل</button>}</>
                      : !off && s.date >= today && <button className="btn small" disabled={full} onClick={() => enroll(s, me.id)}>احجز مكاني</button>)
                      : <button className="btn small" onClick={() => setRoster(s.id)}>الطلبة</button>}
                    {role === 'admin' && <>
                      <button className="btn small ghost" onClick={() => setEdit(s)}>تعديل</button>
                      <button className="btn small ghost" onClick={() => toggleCancel(s)}>{off ? 'تفعيل' : 'إلغاء'}</button>
                      <button className="btn small danger" onClick={() => remove(s)}>حذف</button>
                    </>}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
      {edit && <FormModal title={edit.id ? 'تعديل الحصة' : 'حصة جديدة'} fields={fields} initial={edit} onSave={save} onClose={() => setEdit(null)} />}
      {rs && (
        <Modal title="طلبة الحصة" onClose={() => setRoster(null)}>
          {role === 'admin' && rs.status !== 'cancelled' && (
            <select aria-label="تسجيل طالب" value="" onChange={(e) => enroll(rs, e.target.value)}>
              <option value="">+ سجّل طالب…</option>
              {available.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>)}
          <ul className="roster">
            {rs.studentIds.map((id) => <li key={id}><span>{byId(data.students, id)?.name}</span>{role === 'admin' && <button className="btn small ghost" onClick={() => unenroll(rs, id)}>إلغاء</button>}</li>)}
          </ul>
          {!rs.studentIds.length && <p className="empty">لسه مفيش طلبة</p>}
        </Modal>
      )}
    </Page>
  );
}
