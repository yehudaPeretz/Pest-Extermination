/* Administrator screens: operators, registry and monitoring, labels, restrictions. */
'use strict';
var ADMIN_TABS = { users: ['משתמשים והרשאות', 'Users and roles'], demo: ['נתוני דמה', 'Demo data'], engines: ['מנועי AI', 'AI engines'], monitor: ['מאגר ומעקב', 'Registry and monitoring'], labels: ['תוויות ומינון', 'Labels and doses'], images: ['תמונות תוויות', 'Label pictures'], knowledge: ['מקורות ידע', 'Knowledge sources'], restrictions: ['הגבלות', 'Restrictions'] };
function adminPage(root, tab) {
  if (App.me.role !== 'admin') { go('#/'); return; }
  tab = ADMIN_TABS[tab] ? tab : 'users';
  if (oldServer() && tab === 'demo') tab = 'users';
  var body = h('div', { class: 'col' }, loading());
  put(root, h('div', { class: 'col' }, h('h1', {}, L('ניהול', 'Administration')), h('nav', { class: 'tabs' }, Object.keys(ADMIN_TABS).filter(function (k) { return k !== 'demo' || !oldServer(); }).map(function (k) { return h('a', { href: '#/admin/' + k, class: k === tab ? 'on' : '' }, L(ADMIN_TABS[k])); })), body));
  ({ users: adminUsers, demo: adminDemo, engines: adminEngines, monitor: adminMonitor, labels: adminLabels, images: adminImages, knowledge: adminKnowledge, restrictions: adminRestrictions })[tab](body).catch(function (e) { if (!e.handled) put(body, empty(errText(e))); });
}
function adminUsers(el) {
  var draw = function (list) {
    var ops = list.slice().sort(function (a, b) { return (b.role === 'admin') - (a.role === 'admin'); }), st = { pending: ['warn', 'ממתין לאישור', 'Pending'], active: ['ok', 'פעיל', 'Active'], blocked: ['bad', 'חסום', 'Blocked'], rejected: ['', 'נדחה', 'Rejected'], new: ['', 'טרם מילא פרטים', 'No details yet'] };
    var set = function (u, s) { return function () { return api('admin.userSet', { id: u.id, status: s }).then(draw); }; };
    put(el, ops.length ? ops.map(function (u) {
      var p = u.profile || {}, c = u.verification, s = st[u.status];
      return h('div', { class: 'card col' }, h('div', { class: 'row between' }, h('h2', {}, p.name || u.email), h('div', { class: 'row' }, h('span', { class: 'tag info' }, L(META.roles[u.role] || [u.role, u.role])), h('span', { class: 'tag ' + s[0] }, L(s[1], s[2])))), h('p', { class: 'mute' }, [u.email, p.phone, p.licenseNo && L('רישיון ', 'Licence ') + p.licenseNo + ', ' + L(META.licenses[p.licenseType]), p.licenseExpires].filter(Boolean).join(' · ')),
        c && h('div', { class: 'note ' + (c.result === 'match' ? 'ok' : c.result === 'mismatch' ? 'bad' : 'warn') }, h('b', {}, L('בדיקה מול מאגר המשרד: ', 'Check against the Ministry list: ')), L(c.textHe, c.textEn), c.official && h('div', { class: 'small' }, L('רשום במאגר: ', 'On record: ') + [c.official.name, c.official.city, c.official.type, c.official.phone, c.official.expires].filter(Boolean).join(', '))),
        u.status === 'pending' && h('p', { class: 'small mute' }, L('התאמה מראה שהרישיון קיים, לא שהנרשם הוא בעליו. לפני אישור כדאי להתקשר לטלפון שרשום במאגר.', 'A match shows the licence exists, not that this person holds it. Before approving, call the phone number on the Ministry\'s record.')),
        u.role === 'admin' && !p.licenseNo && h('p', { class: 'note warn' }, L('עוד לא הוזן רישיון. הוא נדרש כדי להפיק יומן ביצוע.', 'No licence entered yet. It is needed to issue an execution log.')),
        h('div', { class: 'row' }, !oldServer() && btn(L('עריכת פרטים והרשאה', 'Edit details and role'), function () { userEdit(u, draw); }, 'sm'), u.role !== 'admin' && (p.licenseNo || u.role === 'surveyor') && [u.status !== 'active' && btn(L('אישור', 'Approve'), set(u, 'active'), 'go sm'), u.status === 'pending' && btn(L('דחייה', 'Reject'), set(u, 'rejected'), 'sm'), u.status === 'active' && btn(L('חסימה', 'Block'), set(u, 'blocked'), 'sm bad')],
          p.licenseNo && btn(L('בדיקת רישיון עכשיו', 'Check licence now'), function () { return openData(META.licensedResource, p.licenseNo).then(function (rows) { return api('admin.userVerify', { id: u.id, rows: rows }); }, function () { return api('admin.userVerify', { id: u.id }); }).then(draw); }, 'sm')));
    }) : empty(L('עוד אין מדבירים רשומים. מי שנכנס עם דוא"ל וממלא פרטי רישיון יופיע כאן.', 'No operators yet. Anyone who signs in and fills in licence details will appear here.')));
  };
  return api('admin.users').then(draw);
}
/* One row per paid engine. The server enforces the switches; this screen only shows and sets them. */
var GOOGLE_ENGINES = {
  analysis: { name: ['ניתוח ממצאים', 'Analysis of findings'], text: ['מנתח את הממצאים מול הידע, העונה והיישוב, ומחפש פרסומים של המשרד. בלי שם, טלפון וכתובת של הלקוח.', 'Weighs findings against the knowledge, season and town, and searches for Ministry publications. Without the client\'s name, phone or address.'] },
  analysisPhotos: { name: ['צירוף תמונות לניתוח', 'Photos in the analysis'], text: ['עד 5 תמונות מהביקור נשלחות עם הניתוח. בגרסת החינם גוגל רשאית להשתמש בהן לשיפור המוצרים שלה.', 'Up to 5 photos of the visit are sent with the analysis. On the free tier Google may use them to improve its products.'] },
  labels: { name: ['קריאת תוויות', 'Label reading'], text: ['קורא קובץ תווית ציבורי וממלא טיוטה לאישור שלך. פועל כשהקריאה בתשלום כבויה.', 'Reads a public label file and fills in a draft for your approval. Works when paid reading is off.'] }
};
var ENGINES = {
  photo: { name: ['זיהוי תמונות', 'Photo identification'], text: ['מופעל רק כשמדביר לוחץ "זיהוי" על תמונה. כל לחיצה היא פעולה בתשלום.', 'Runs only when an operator presses "Identify" on a photo. Each press is a paid action.'] },
  reading: { name: ['קריאת תוויות ועדכוני המשרד', 'Label reading and Ministry updates'], text: ['קריאה אוטומטית של תווית, חיפוש עדכונים בלחיצה, וקריאת קבצים מתיקיית Drive אם חוברה.', 'Automatic label reading, searching for updates on request, and reading files from a connected Drive folder.'] },
  weekly: { name: ['חיפוש עדכונים שבועי', 'Weekly search for updates'], text: ['רץ לבד בכל יום ראשון בבוקר, גם אם אף אחד לא נכנס לאתר.', 'Runs by itself every Sunday morning, even when nobody opens the site.'] }
};
function adminEngines(el) {
  var draw = function (s) {
    var toggle = function (k, e, on, model) {
      var b = btn(on ? L('דולק', 'On') : L('כבוי', 'Off'), function () { return api('admin.engineSet', { engine: k, on: !on }).then(function (n) { App.home = null; draw(n); var x = document.getElementById('eng-' + k); if (x) x.focus(); }); }, 'sm switch' + (on ? ' on' : ''));
      b.id = 'eng-' + k; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(on)); b.setAttribute('aria-label', L(e.name));
      return h('div', {}, h('div', { class: 'grow' }, h('b', {}, L(e.name)), h('div', { class: 'small' }, L(e.text)), h('div', { class: 'small mute' }, L('מודל: ', 'Model: '), h('span', { class: 'ltr' }, model))), b);
    };
    put(el, s.gemini && [h('h2', {}, L('Google AI, גרסת החינם', 'Google AI, free tier')), !s.gemini.ready && h('p', { class: 'note warn' }, L('עוד לא הוגדר GEMINI_API_KEY במאפייני הסקריפט. יוצרים מפתח חינם ב-Google AI Studio. עד אז הניתוח נעשה לפי כללים בלבד.', 'GEMINI_API_KEY is not set in the script properties. Create a free key in Google AI Studio. Until then the analysis uses fixed rules only.')),
      h('div', { class: 'list' }, Object.keys(GOOGLE_ENGINES).map(function (k) { return toggle(k, GOOGLE_ENGINES[k], s.gemini[k], s.gemini.model); })), h('h2', {}, L('Claude, בתשלום', 'Claude, paid'))],
      h('p', { class: 'mute' }, L('רק המנועים האלה עולים כסף. מנוע כבוי לא שולח דבר ל-Claude. כל שאר האתר עובד בלי תשלום.', 'Only these engines cost money. An engine that is off sends nothing to Claude. The rest of the site is free to run.')),
      !s.aiKey && h('p', { class: 'note warn' }, L('עוד לא הוגדר ANTHROPIC_API_KEY במאפייני הסקריפט. עד אז גם מנוע דולק לא יפעל ולא יחויב.', 'ANTHROPIC_API_KEY is not set in the script properties. Until then, even an engine that is on will not run or cost anything.')),
      h('div', { class: 'list' }, Object.keys(ENGINES).map(function (k) {
        return toggle(k, ENGINES[k], s.engines[k], k === 'photo' ? s.photoModel : s.model);
      })),
      h('p', { class: 'small mute' }, L('כיבוי עוצר פעולות חדשות. בקשה שכבר נשלחה תושלם ותחויב.', 'Turning an engine off stops new actions. A request already sent will finish and be charged.')));
  };
  return api('admin.status').then(draw);
}
function adminMonitor(el) {
  return Promise.all([api('admin.status'), api('admin.updates')]).then(function (r) {
    var s = r[0], pending = r[1].filter(function (u) { return u.status === 'pending'; }), again = function () { return adminMonitor(el); };
    var done = function (x) { App.home = null; toast(x.count + L(' תכשירים, ', ' products, ') + x.changes + L(' שינויים', ' changes')); return again(); };
    put(el, h('div', { class: 'card col' }, h('h2', {}, L('מאגר התכשירים', 'Product registry')), h('p', {}, s.registry.full ? L('עודכן ב-', 'Updated ') + when(s.registry.at, true) : L('המאגר המלא עוד לא נטען', 'The full registry has not been loaded')), h('p', { class: 'small mute' }, L('השרת מושך את המאגר מדי יום. אם האתר הממשלתי חוסם אותו, אפשר למשוך מהדפדפן הזה.', 'The server fetches the registry daily. If the government site blocks it, fetch it from this browser.')), h('div', { class: 'row' }, btn(L('עדכון עכשיו', 'Update now'), function () { return registryFromBrowser().then(done); }, 'go'), !DEMO && btn(L('בדיקת משיכה מהשרת', 'Test server fetch'), function () { return api('admin.registrySync').then(done); }))),
      !DEMO && h('p', { class: 'small mute' }, L('הודעות דוא"ל שנותרו היום: ', 'Emails left today: ') + s.mailLeft),
      pending.length ? [h('h2', {}, L('פריטים לבדיקה', 'Items to review')), h('div', { class: 'list' }, pending.map(function (u) { var set = function (p) { return function () { return api('admin.updateSet', { id: u.id, publish: p }).then(again); }; }; return updateItem(u, h('div', { class: 'row' }, btn(L('פרסום למדבירים', 'Publish'), set(true), 'go sm'), btn(L('התעלמות', 'Dismiss'), set(false), 'sm'), u.kind === 'restriction' && btn(L('יצירת הגבלה', 'Create a restriction'), function () { restrictionEdit({ title: u.title[0], titleEn: u.title[1], url: u.url }, again); }, 'sm'))); }))] : null,
      h('div', { class: 'row between' }, h('h2', {}, L('מקורות', 'Sources')), s.aiKey && s.engines.reading && btn(L('חיפוש עדכונים עכשיו', 'Search for updates now'), function () { return api('admin.monitorNow').then(function () { toast(L('החיפוש התחיל. התוצאות יופיעו כאן בתוך כמה שעות', 'Search started. Results will appear here within a few hours')); }); }, 'sm')),
      sourceRows(s.sources, function (x) { return x.auto ? null : btn(L('בדקתי היום', 'Checked today'), function () { return api('admin.sourceChecked', { id: x.id }).then(again); }, 'sm'); }));
  });
}
function adminLabels(el) {
  var st = { none: ['', 'חסר', 'Missing'], reading: ['info', 'בקריאה', 'Reading'], review: ['warn', 'לבדיקה', 'To review'], approved: ['ok', 'מאושר', 'Approved'], failed: ['bad', 'לא נקרא', 'Unreadable'] }, s = { f: '' };
  return Promise.all([api('admin.labels'), api('admin.status')]).then(function (r) {
    var list = r[0], ai = (r[1].aiKey && r[1].engines.reading) || (!!r[1].gemini && r[1].gemini.ready && r[1].gemini.labels), box = h('div', { class: 'col' }), n = function (k) { return list.filter(function (l) { return l.status === k; }).length; };
    var draw = function () { var f = list.filter(function (l) { return !s.f || l.status === s.f; }); put(box, f.length ? h('div', { class: 'list' }, f.map(function (l) { return h('div', {}, h('div', { class: 'grow' }, h('b', {}, l.name), h('div', { class: 'small mute' }, l.regNo + ' · ', h('span', { class: 'ltr' }, l.ingredients)), !l.labelUrl && h('div', { class: 'small', style: 'color:var(--amber)' }, L('אין תווית במאגר', 'No label in the registry'))), h('span', { class: 'tag ' + st[l.status][0] }, L(st[l.status][1], st[l.status][2])), btn(L('פתיחה', 'Open'), function () { labelEdit(l, ai, function () { adminLabels(el); }); }, 'sm')); })) : empty(L('אין תוויות במצב הזה.', 'No labels in this state.'))); }; draw();
    put(el, h('p', { class: 'mute' }, L('המינון מופיע רק בקובץ התווית. הוא מוצג למדבירים אחרי שהשוו אותו לתווית ואישרו.', 'Doses appear only in the label file. Operators see a dose only after someone compared it with the label and approved it.')), chips(s, 'f', L('מצב', 'Status'), Object.keys(st).reduce(function (o, k) { if (n(k)) o[k] = [st[k][1] + ' ' + n(k), st[k][2] + ' ' + n(k)]; return o; }, {}), { change: draw }), box);
  });
}
function labelEdit(l, ai, after) {
  var d = JSON.parse(JSON.stringify(l.data || {})); d.uses = d.uses && d.uses.length ? d.uses : [{ purposes: [] }]; d.warnText = (d.warnings || []).join('\n');
  modal(l.name, function (close) {
    var uses = h('div', { class: 'col' }), purp = {}; l.purposes.forEach(function (p) { purp[p] = [p, p]; });
    var draw = function () { put(uses, d.uses.map(function (u, i) { return h('div', { class: 'opt' }, chips(u, 'purposes', L('מזיקי יעד', 'Target pests'), purp, { multi: true }), field(u, 'dose', L('מינון, בדיוק כמו בתווית', 'Dose, exactly as on the label'), { area: true, max: 400 }), h('div', { class: 'grid' }, field(u, 'site', L('מקום', 'Site')), field(u, 'method', L('שיטה', 'Method')), field(u, 'mixAmount', L('כמות תכשיר', 'Product amount'), { type: 'number' }), field(u, 'mixUnit', L('יחידה', 'Unit'), { placeholder: 'מ"ל' }), field(u, 'perLiters', L('לכמה ליטר מים', 'In how many litres'), { type: 'number' }), field(u, 'm2PerLiter', L('מ"ר לכל ליטר תמיסה', 'm² per litre of mixture'), { type: 'number' })), h('p', { class: 'small mute' }, L('לתכשיר שלא מערבבים במים, כמו ג\'ל או גרגרים:', 'For a product not mixed with water, such as gel or granules:')), h('div', { class: 'grid' }, field(u, 'amount', L('כמות', 'Amount'), { type: 'number' }), field(u, 'amountUnit', L('יחידה', 'Unit'), { placeholder: 'גרם' }), field(u, 'amountPerM2', L('לכמה מ"ר', 'For how many m²'), { type: 'number' }), field(u, 'followUpDays', L('ביקור חוזר לפי התווית, בימים', 'Return visit by the label, days'), { type: 'number' })), field(u, 'notes', L('הערות', 'Notes')), d.uses.length > 1 && btn(L('הסרה', 'Remove'), function () { d.uses.splice(i, 1); draw(); }, 'link')); }), btn(L('שימוש נוסף', 'Another use'), function () { d.uses.push({ purposes: [] }); draw(); }, 'sm')); }; draw();
    var save = function (ok) { return function () { d.warnings = d.warnText.split('\n').filter(Boolean); return api('admin.labelSave', { regNo: l.regNo, data: d, approve: ok }).then(function () { close(); toast(ok ? L('המינון אושר', 'Dose approved') : L('הטיוטה נשמרה', 'Draft saved')); after(); }); }; };
    return [h('div', { class: 'row' }, l.labelUrl ? h('a', { class: 'btn sm', href: l.labelUrl, target: '_blank', rel: 'noopener' }, L('פתיחת התווית', 'Open the label')) : null, ai && l.labelUrl && l.status !== 'reading' && btn(L('קריאה אוטומטית', 'Read automatically'), function () { return api('admin.labelRead', { regNo: l.regNo }).then(function () { close(); toast(L('הקריאה התחילה, הטיוטה תופיע כאן בהמשך', 'Reading started, the draft will appear here later')); after(); }); }, 'sm')),
      l.by === 'ai' && l.status === 'review' && h('p', { class: 'note warn' }, L('הטיוטה נקראה אוטומטית. יש להשוות כל מספר לתווית לפני אישור.', 'This draft was read automatically. Compare every number with the label before approving.')), uses,
      field(d, 'allowedSites', L('היכן מותר ואסור', 'Permitted and forbidden sites'), { area: true, max: 500 }), field(d, 'reentry', L('כניסה חוזרת ואוורור', 'Re-entry and ventilation')), field(d, 'warnText', L('אזהרות, אחת בכל שורה', 'Warnings, one per line'), { area: true }), field(d, 'firstAid', L('עזרה ראשונה', 'First aid'), { area: true, max: 800 }),
      h('div', { class: 'row' }, btn(L('השוויתי לתווית, אישור', 'Compared with the label, approve'), save(true), 'go'), btn(L('שמירת טיוטה', 'Save draft'), save(false)))];
  });
}
function adminKnowledge(el) {
  var st = { queued: ['', 'ממתין לקריאה', 'Waiting'], reading: ['info', 'בקריאה', 'Reading'], review: ['warn', 'לבדיקה', 'To review'], approved: ['ok', 'בשימוש', 'In use'], empty: ['', 'אין תוכן רלוונטי', 'Nothing relevant'], failed: ['bad', 'לא נקרא', 'Not read'], unsupported: ['', 'לא נתמך', 'Not supported'] }, x = { link: '' };
  var draw = function (d) {
    put(el, h('p', { class: 'mute' }, L('הקבצים בתיקייה נקראים פעם אחת והופכים למשפטים קצרים לפי מזיק. אחרי אישור הם משמשים בזיהוי התמונות ובתוכנית הטיפול, עם שם הקובץ. מינונים לא נלקחים מכאן, רק מתוויות.', 'Files in the folder are read once into short statements per pest. Once approved, they are used in photo identification and in the plan, with the file name. Doses are never taken from here, only from labels.')),
      h('div', { class: 'card col' }, d.folder ? h('h2', {}, L('תיקייה: ', 'Folder: ') + d.folder) : h('h2', {}, L('חיבור תיקייה מ-Google Drive', 'Connect a Google Drive folder')), d.at && h('p', { class: 'small mute' }, d.files.length + L(' קבצים, נסרק ב-', ' files, scanned ') + when(d.at, true) + L('. קבצים חדשים נאספים מדי יום.', '. New files are picked up daily.')),
        field(x, 'link', d.folder ? L('החלפת תיקייה, קישור', 'Replace the folder, link') : L('קישור לתיקייה', 'Folder link'), { dir: 'ltr', max: 500 }), h('div', { class: 'row' }, btn(L('חיבור', 'Connect'), function () { return api('admin.knowledgeFolder', x).then(draw); }, d.folder ? '' : 'go'), d.folder && btn(L('סריקה וקריאה עכשיו', 'Scan and read now'), function () { return api('admin.knowledgeSync').then(draw); }, 'go'))),
      !d.ai && h('p', { class: 'note warn' }, L('קריאת הקבצים כבויה. מדליקים אותה בלשונית "מנועי AI", ונדרש מפתח Claude API.', 'File reading is off. Turn it on in the "AI engines" tab; it also needs a Claude API key.')), d.more && h('p', { class: 'note warn' }, L('נסרקו 400 הקבצים הראשונים בלבד.', 'Only the first 400 files were scanned.')),
      d.files.length ? h('div', { class: 'list' }, d.files.map(function (f) { var s = st[f.status]; return h('div', {}, h('div', { class: 'grow' }, h('b', {}, f.name), f.summary && h('div', { class: 'small' }, f.summary), f.note && h('div', { class: 'small', style: 'color:var(--amber)' }, L(f.note)), f.used ? h('div', { class: 'small mute' }, f.used + L(' משפטים בשימוש', ' statements in use')) : null), h('span', { class: 'tag ' + s[0] }, L(s[1], s[2])),
        f.status === 'review' || f.status === 'approved' ? btn(L('פתיחה', 'Open'), function () { return api('admin.knowledgeGet', { id: f.id }).then(function (k) { knowledgeEdit(k, draw); }); }, 'sm') : f.status === 'failed' ? btn(L('ניסיון חוזר', 'Retry'), function () { return api('admin.knowledgeRetry', { id: f.id }).then(draw); }, 'sm') : null); })) : null);
  };
  return api('admin.knowledge').then(draw);
}
function knowledgeEdit(k, after) {
  var kinds = { identify: ['זיהוי', 'Identification'], prevention: ['מניעה', 'Prevention'], treatment: ['טיפול ללא תכשיר', 'Non-chemical treatment'], chemical: ['שימוש בתכשיר', 'Product use'], safety: ['בטיחות', 'Safety'] };
  modal(k.name, function (close) {
    k.items.forEach(function (i) { i.keep = true; });
    return [h('p', { class: 'mute' }, L('יש להשוות לקובץ, לתקן או להוריד סימון ממה שלא נכון.', 'Compare with the file, and correct or untick anything wrong.')), k.items.map(function (i) { return h('div', { class: 'opt' }, check(i, 'keep', L(kinds[i.kind]) + ' · ' + i.pestIds.map(pestName).join(', ') + (i.where ? ' · ' + i.where : '')), field(i, 'he', L('נוסח', 'Hebrew text'), { area: true, max: 400 })); }),
      btn(L('אישור ושימוש במערכת', 'Approve and use'), function () { return api('admin.knowledgeApprove', { id: k.id, items: k.items.filter(function (i) { return i.keep; }) }).then(function (d) { close(); toast(L('הידע נכנס לשימוש', 'Now in use')); after(d); }); }, 'go')];
  });
}
function restrictionEdit(x, after) {
  x = Object.assign({ effect: 'ban', sites: [], forms: [], active: true }, x);
  if (Array.isArray(x.title)) { x.titleEn = x.title[1]; x.title = x.title[0]; }
  modal(L('הגבלה', 'Restriction'), function (close) {
    return [field(x, 'title', L('מה השתנה', 'What changed'), { req: true, max: 200 }), chips(x, 'effect', L('השפעה', 'Effect'), { ban: ['לא להמליץ', 'Do not recommend'], warn: ['להציג אזהרה', 'Show a warning'] }), h('div', { class: 'grid' }, field(x, 'regNo', L('מספר רישום', 'Registration number'), { mode: 'numeric' }), field(x, 'ingredient', L('או חומר פעיל, באנגלית', 'Or active ingredient'), { dir: 'ltr' })), chips(x, 'forms', L('רק בצורות האלה', 'Only these forms'), META.forms, { multi: true }), chips(x, 'sites', L('רק במקומות האלה. ריק: בכל מקום', 'Only these sites. Empty: everywhere'), META.sites, { multi: true }), field(x, 'url', L('קישור למקור', 'Link to source'), { dir: 'ltr' }), check(x, 'active', L('פעילה', 'Active')),
      btn(L('שמירה', 'Save'), function () { return api('admin.restrictionSave', { restriction: x }).then(function () { close(); return after(); }); }, 'go')];
  });
}
function adminRestrictions(el) {
  return api('admin.restrictions').then(function (d) {
    var again = function () { return adminRestrictions(el); }, tag = function (r) { return h('span', { class: 'tag ' + (r.effect === 'ban' ? 'bad' : 'warn') }, r.effect === 'ban' ? L('לא מומלץ', 'Not recommended') : L('אזהרה', 'Warning')); };
    put(el, h('p', { class: 'mute' }, L('המאגר הממשלתי לא מפרט הגבלות לפי סוג מקום. כשהמשרד משנה היתר, למשל משטח פתוח לדירות, מעדכנים כאן והתוכניות משתנות מיד.', 'The government registry does not list limits by type of site. When the Ministry changes a permit, for example from open areas to homes, update it here and plans change at once.')), h('div', {}, btn(L('הגבלה חדשה', 'New restriction'), function () { restrictionEdit({}, again); }, 'go', 'plus')),
      d.own.length ? h('div', { class: 'list' }, d.own.map(function (r) { return h('div', { style: r.active ? '' : 'opacity:.55' }, h('div', { class: 'grow' }, h('b', {}, L(r.title)), h('div', { class: 'small mute' }, [r.regNo, r.ingredient, r.sites.map(function (s) { return L(META.sites[s]); }).join(', ')].filter(Boolean).join(' · '))), tag(r), btn(L('עריכה', 'Edit'), function () { restrictionEdit(r, again); }, 'sm')); })) : null,
      h('h2', {}, L('הגבלות מובנות', 'Built-in restrictions')), h('div', { class: 'list' }, d.builtin.map(function (r) { return h('div', {}, h('span', { class: 'grow' }, L(r.title)), tag(r)); })));
  });
}
