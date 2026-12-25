import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/800.css';
import './globals.css';

export const metadata = { title: 'منصة درسك التعليمية', description: 'نظام إدارة حصص ومدرسين وطلبة' };

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
