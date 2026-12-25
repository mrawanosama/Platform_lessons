// قواعد النظام: منع التعارض، السعة، الحسابات
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const byId = (list, id) => list.find((x) => x.id === id);
export const toMin = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };

const overlap = (a, b) =>
  a.date === b.date && toMin(a.start) < toMin(b.start) + b.duration && toMin(b.start) < toMin(a.start) + a.duration;

export const active = (data) => data.sessions.filter((s) => s.status !== 'cancelled');

// بترجع رسالة الخطأ أو null لو الحصة سليمة
export function sessionConflict(data, s) {
  if (toMin(s.start) + s.duration > 24 * 60) return 'الحصة لازم تخلص في نفس اليوم';
  if (s.studentIds.length > s.capacity) return `السعة أقل من عدد المسجلين (${s.studentIds.length})`;
  for (const o of active(data)) {
    if (o.id === s.id || !overlap(o, s)) continue;
    if (o.teacherId === s.teacherId) return `المدرس عنده حصة تانية يوم ${o.date} الساعة ${o.start}`;
    if (o.room === s.room && s.room !== 'أونلاين') return `${s.room} محجوزة يوم ${o.date} الساعة ${o.start}`;
    const busy = s.studentIds.find((id) => o.studentIds.includes(id));
    if (busy) return `الطالب ${byId(data.students, busy)?.name} عنده حصة تانية في نفس الميعاد يوم ${o.date}`;
  }
  return null;
}

export function enrollError(data, session, studentId) {
  if (session.status === 'cancelled') return 'الحصة ملغية';
  if (session.studentIds.includes(studentId)) return 'الطالب مسجل بالفعل';
  if (session.studentIds.length >= session.capacity) return 'الحصة مكتملة العدد';
  const student = byId(data.students, studentId);
  const course = byId(data.courses, session.courseId);
  if (student.grade !== course.grade) return `الحصة دي خاصة بـ${course.grade}`;
  return sessionConflict(data, { ...session, studentIds: [...session.studentIds, studentId] });
}

// المستحق = سعر كل حصة مسجل فيها (غير الملغية) — والرصيد = المستحق - المدفوع
export function balanceOf(data, studentId) {
  const due = active(data).filter((s) => s.studentIds.includes(studentId))
    .reduce((n, s) => n + (byId(data.courses, s.courseId)?.price || 0), 0);
  const paid = data.payments.filter((p) => p.studentId === studentId).reduce((n, p) => n + p.amount, 0);
  return { due, paid, rest: due - paid };
}

export function attendanceRate(data, studentId) {
  const marks = active(data).map((s) => data.attendance[s.id]?.[studentId]).filter(Boolean);
  if (!marks.length) return null;
  return Math.round((marks.filter((m) => m !== 'absent').length / marks.length) * 100);
}

// حماية ملفات CSV من تنفيذ المعادلات في إكسل
export function toCSV(rows) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (typeof v === 'string' && /^[=+\-@]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
