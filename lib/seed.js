// البيانات التجريبية — عدّلها زي ما تحب (كل الأسماء وهمية)
export const GRADES = ['الأول الإعدادي', 'الثاني الإعدادي', 'الثالث الإعدادي', 'الأول الثانوي', 'الثاني الثانوي', 'الثالث الثانوي'];
export const ROOMS = ['قاعة 1', 'قاعة 2', 'قاعة 3', 'أونلاين'];
export const METHODS = ['كاش', 'فودافون كاش', 'إنستاباي', 'تحويل بنكي'];

export const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDate(d); };

export function seedData() {
  const t = isoDate(new Date());
  const teachers = [
    { id: 't1', name: 'أ. محمود السيد', subject: 'رياضيات', phone: '01000000001' },
    { id: 't2', name: 'أ. سارة عادل', subject: 'لغة إنجليزية', phone: '01000000002' },
    { id: 't3', name: 'أ. أحمد فتحي', subject: 'فيزياء', phone: '01000000003' },
    { id: 't4', name: 'أ. منى حسن', subject: 'لغة عربية', phone: '01000000004' },
  ];
  const courses = [
    { id: 'c1', name: 'رياضيات', grade: GRADES[5], teacherId: 't1', price: 80 },
    { id: 'c2', name: 'لغة إنجليزية', grade: GRADES[5], teacherId: 't2', price: 70 },
    { id: 'c3', name: 'فيزياء', grade: GRADES[5], teacherId: 't3', price: 90 },
    { id: 'c4', name: 'لغة عربية', grade: GRADES[2], teacherId: 't4', price: 50 },
    { id: 'c5', name: 'رياضيات', grade: GRADES[2], teacherId: 't1', price: 60 },
  ];
  const names = ['يوسف محمد', 'مريم أحمد', 'عمر خالد', 'ملك إبراهيم', 'زياد طارق', 'حبيبة سامح', 'آدم وليد', 'جنى هشام', 'كريم أشرف', 'سلمى ياسر'];
  const students = names.map((name, i) => ({
    id: 's' + (i + 1), name, grade: i < 6 ? GRADES[5] : GRADES[2],
    phone: '011000000' + String(i).padStart(2, '0'), parentPhone: '012000000' + String(i).padStart(2, '0'),
  }));
  const se = (id, courseId, day, start, room, studentIds, capacity = 20) => ({
    id, courseId, teacherId: courses.find((c) => c.id === courseId).teacherId,
    date: addDays(t, day), start, duration: 90, room, capacity, studentIds, status: 'scheduled',
  });
  const sessions = [
    se('h1', 'c1', -7, '16:00', 'قاعة 1', ['s1', 's2', 's3', 's4']),
    se('h2', 'c2', -3, '18:00', 'قاعة 2', ['s1', 's2', 's5']),
    se('h3', 'c1', 0, '16:00', 'قاعة 1', ['s1', 's2', 's3', 's4', 's5']),
    se('h4', 'c4', 0, '18:00', 'قاعة 2', ['s7', 's8', 's9']),
    se('h5', 'c3', 1, '15:00', 'قاعة 3', ['s2', 's6'], 6),
    se('h6', 'c5', 2, '17:00', 'أونلاين', ['s7', 's10'], 30),
    se('h7', 'c2', 4, '18:00', 'قاعة 2', ['s3']),
  ];
  return {
    version: 1,
    platform: 'درسك',
    teachers, courses, students, sessions,
    attendance: {
      h1: { s1: 'present', s2: 'present', s3: 'late', s4: 'absent' },
      h2: { s1: 'present', s2: 'absent', s5: 'present' },
    },
    grades: [
      { id: 'g1', studentId: 's1', courseId: 'c1', title: 'امتحان التفاضل', score: 27, max: 30, date: addDays(t, -6) },
      { id: 'g2', studentId: 's2', courseId: 'c1', title: 'امتحان التفاضل', score: 29, max: 30, date: addDays(t, -6) },
      { id: 'g3', studentId: 's3', courseId: 'c1', title: 'امتحان التفاضل', score: 18, max: 30, date: addDays(t, -6) },
    ],
    payments: [
      { id: 'p1', studentId: 's1', courseId: 'c1', amount: 160, method: 'كاش', date: addDays(t, -7) },
      { id: 'p2', studentId: 's2', courseId: 'c1', amount: 200, method: 'إنستاباي', date: addDays(t, -5) },
      { id: 'p3', studentId: 's7', courseId: 'c4', amount: 50, method: 'فودافون كاش', date: addDays(t, -1) },
    ],
    announcements: [
      { id: 'a1', title: 'مراجعة ليلة الامتحان', body: 'هنحدد مواعيد المراجعة النهائية خلال الأسبوع. تابعوا الجدول.', audience: 'all', date: t },
    ],
  };
}
