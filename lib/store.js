// تخزين البيانات في المتصفح (localStorage). لو هتربط قاعدة بيانات حقيقية، غيّر الملف ده بس.
import { useEffect, useState } from 'react';
import { seedData } from './seed';

const KEY = 'darsak-data-v1';

export const isValidData = (d) =>
  d && typeof d.platform === 'string' && d.attendance &&
  ['teachers', 'courses', 'students', 'sessions', 'grades', 'payments', 'announcements'].every((k) => Array.isArray(d[k]));

export function useStore() {
  const [data, setData] = useState(null);
  useEffect(() => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
    setData(isValidData(saved) ? saved : seedData());
  }, []);
  useEffect(() => {
    if (data) try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
  }, [data]);
  return [data, setData];
}
