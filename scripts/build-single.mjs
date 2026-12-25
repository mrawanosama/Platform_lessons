// بيجمع المشروع كله في ملف HTML واحد يفتح بدبل كليك: npm run single
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';

const r = await build({
  entryPoints: ['scripts/entry.jsx'], bundle: true, minify: true, write: false, outdir: 'tmp',
  jsx: 'automatic', format: 'iife', define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.js': 'jsx', '.woff2': 'dataurl', '.woff': 'empty' },
});
const js = r.outputFiles.find((f) => f.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script');
const css = r.outputFiles.find((f) => f.path.endsWith('.css')).text;
writeFileSync('darsak.html', `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>منصة درسك التعليمية</title>
<meta name="claude:search" content="منصة تعليمية عربية لإدارة الحصص والمدرسين والطلبة: تسجيل الحصص، الحضور، الدرجات، المصاريف والتقارير، بواجهة من اليمين لليسار. Arabic tutoring center management system.">
<style>${css}</style>
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>
`);
