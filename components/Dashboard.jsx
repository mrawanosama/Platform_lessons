'use client';
import { active, attendanceRate, balanceOf, byId } from '../lib/rules';
import { isoDate } from '../lib/seed';
import { Page, Table, Badge, useApp, money, niceDate, niceTime } from './ui';

export default function Dashboard() {
  const { data, role, me } = useApp();
  const today = isoDate(new Date());
  const mine = active(data).filter((s) =>
    role === 'teacher' ? s.teacherId === me.id : role === 'student' ? s.studentIds.includes(me.id) : true);
  const upcoming = mine.filter((s) => s.date >= today).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 6);
  const news = data.announcements.filter((a) => role === 'admin' || a.audience === 'all' || a.audience === role).slice(0, 3);

  let stats;
  if (role === 'admin') {
    const paid = data.payments.reduce((n, p) => n + p.amount, 0);
    const owed = data.students.reduce((n, s) => n + Math.max(0, balanceOf(data, s.id).rest), 0);
    stats = [['الطلبة', data.students.length], ['المدرسين', data.teachers.length], ['حصص النهارده', mine.filter((s) => s.date === today).length], ['المحصّل', money(paid)], ['المتأخرات', money(owed)]];
  } else if (role === 'teacher') {
    stats = [['حصصي الجاية', mine.filter((s) => s.date >= today).length], ['طلبتي', new Set(mine.flatMap((s) => s.studentIds)).size], ['موادي', data.courses.filter((c) => c.teacherId === me.id).length]];
  } else {
    const rate = attendanceRate(data, me.id);
    stats = [['حصصي الجاية', mine.filter((s) => s.date >= today).length], ['نسبة الحضور', rate == null ? '—' : rate + '%'], ['المطلوب دفعه', money(Math.max(0, balanceOf(data, me.id).rest))]];
  }

  return (
    <Page title={role === 'admin' ? 'لوحة التحكم' : `أهلاً ${me.name}`}>
      <div className="stats">{stats.map(([k, v]) => <div className="stat" key={k}><span>{k}</span><strong>{v}</strong></div>)}</div>
      <h2>الحصص الجاية</h2>
      <Table head={['المادة', 'المدرس', 'اليوم', 'الساعة', 'المكان', 'العدد']} empty="مفيش حصص جاية"
        rows={upcoming.map((s) => ({ key: s.id, cells: [
          byId(data.courses, s.courseId)?.name, byId(data.teachers, s.teacherId)?.name,
          s.date === today ? <Badge tone="ok">النهارده</Badge> : niceDate(s.date), niceTime(s.start), s.room, `${s.studentIds.length} / ${s.capacity}`] }))} />
      <h2>آخر الإعلانات</h2>
      {news.length ? news.map((a) => <article className="card" key={a.id}><h3>{a.title}</h3><p>{a.body}</p></article>) : <p className="empty">مفيش إعلانات</p>}
    </Page>
  );
}
