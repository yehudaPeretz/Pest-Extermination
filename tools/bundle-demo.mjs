// Writes the demo as one HTML file that opens without a server: node tools/bundle-demo.mjs out.html
import { readFileSync, writeFileSync } from 'node:fs';
const f = p => readFileSync(new URL('../docs/' + p, import.meta.url)), t = p => f(p).toString('utf8');
const uri = (p, m) => `data:${m};base64,${f(p).toString('base64')}`;
const css = t('css/app.css').replace(/\.\.\/(fonts\/[\w-]+\.woff2)/g, (_, p) => uri(p, 'font/woff2'));
const js = ['js/meta.js', 'demo/shim.js', 'demo/server.js', 'demo/seed.js', 'js/ui.js', 'js/api.js', 'js/labels.js', 'js/extra.js', 'js/visit.js', 'js/pages.js', 'js/admin.js', 'js/app.js'].map(p => `<script>\n${t(p).replace(/<\/script/g, '<\\/script').replaceAll("'icon.svg'", JSON.stringify(uri('icon.svg', 'image/svg+xml')))}\n</script>`).join('\n');
writeFileSync(process.argv[2], `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>מערכת המדבירים, דמו</title><meta name="claude:search" content="הדמיה של אפליקציה למדבירים מורשים: ביקור אצל לקוח, תיעוד תמונות וממצאים, תוכנית הדברה משולבת עם תכשירים רשומים, המלצה על סוג רישיון ויומן ביצוע חתום. Demo of a Hebrew field app for licensed pest controllers."><style>${css}</style></head><body><div id="app"></div><script>window.CONFIG={API_URL:''}</script>${js}</body></html>`);
