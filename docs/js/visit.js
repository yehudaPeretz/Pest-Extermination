/* The visit: seven steps from the client's door to the plan and the execution log. */
'use strict';
var ALL_STEPS = [['site', 'המקום', 'Site', stepSite], ['questions', 'תשאול', 'Questions', stepQuestions], ['photos', 'צילום', 'Photos', stepPhotos], ['findings', 'ממצאים', 'Findings', stepFindings], ['analysis', 'ניתוח', 'Analysis', stepAnalysis], ['plan', 'תוכנית', 'Plan', stepPlan], ['execute', 'ביצוע ויומן', 'Execution', stepExecute]];
/** A server from before the analysis step has six steps. A surveyor stops at the analysis. */
function steps() { return ALL_STEPS.filter(function (s) { return !(oldServer() && s[0] === 'analysis') && !(isRole('surveyor') && (s[0] === 'plan' || s[0] === 'execute')); }); }
function stepNo(key) { return steps().map(function (s) { return s[0]; }).indexOf(key) + 1; }
function stepName(s) { return L(s[1], s[2]); }
var V = null; // the open visit: {visit, client, photos, ai}

function visitPage(root, id, step) {
  if (V && V.visit.id === id) { visitDraw(root, step); return; }
  put(root, loading());
  api('visits.get', { id: id }).then(function (d) {
    V = d; V.busy = {}; V.state = 'saved';
    var draft = store.get('draft_' + id);
    if (draft) { // edits made with no reception
      draft = JSON.parse(draft);
      if (draft.rev === d.visit.rev && d.visit.status !== 'closed') { draft.plan = d.visit.plan; draft.analysis = d.visit.analysis; draft.owner = d.visit.owner; V.visit = draft; setTimeout(quietFlush, 0); toast(L('שוחזרו שינויים שלא נשמרו', 'Unsaved changes were restored')); }
      else store.del('draft_' + id);
    }
    if (location.hash.indexOf('#/visit/' + id) === 0) visitDraw(root, step);
  }).catch(function (e) { if (!e.handled) put(root, empty(errText(e), h('a', { class: 'btn', href: '#/visits' }, L('לרשימת הביקורים', 'All visits')))); });
}

/* ---- autosave ---- */
var saveTimer = null, saving = null;
function dirty() {
  if (V.visit.status === 'closed') return;
  V.state = 'dirty'; saveMark(); store.set('draft_' + V.visit.id, JSON.stringify(V.visit));
  clearTimeout(saveTimer); saveTimer = setTimeout(quietFlush, 1200);
}
/** Background save: no reception is shown by the status tag, anything else needs a message. */
function quietFlush() { visitFlush().catch(function (e) { if (e.handled) return; if (e.code !== 'offline') toast(errText(e), true); if (e.code === 'conflict') redraw(); }); }
function visitFlush() {
  clearTimeout(saveTimer);
  if (saving) return saving.then(function () { return V && V.state === 'dirty' ? visitFlush() : null; });
  if (!V || V.state === 'saved') return Promise.resolve();
  var cur = V, v = cur.visit;
  cur.state = 'saving'; saveMark();
  saving = api('visits.save', { visit: v }).then(function (r) {
    saving = null; v.rev = r.rev; App.home = null;
    if (cur.state === 'saving') { cur.state = 'saved'; store.del('draft_' + v.id); }
    else store.set('draft_' + v.id, JSON.stringify(v));
    saveMark();
  }, function (e) {
    saving = null; cur.state = 'failed'; saveMark();
    if (e.code === 'conflict') { store.del('draft_' + v.id); V = null; }
    throw e;
  });
  return saving;
}
window.addEventListener('online', function () { if (V && V.state === 'failed') quietFlush(); });
function saveMark() {
  var el = document.getElementById('save'); if (!el || !V) return;
  var m = { saved: ['ok', 'נשמר', 'Saved'], dirty: ['', 'שומר...', 'Saving...'], saving: ['', 'שומר...', 'Saving...'], failed: ['bad', 'לא נשמר בשרת, השינויים שמורים במכשיר', 'Not saved to the server, changes are kept on this device'] }[V.state];
  el.className = 'tag save ' + m[0]; el.textContent = L(m[1], m[2]);
}

function visitDraw(root, step) {
  var v = V.visit;
  if (v.status === 'closed') { visitClosed(root); return; }
  var list = steps(), last = list.length;
  step = Math.max(1, Math.min(last, Number(step) || v.step || 1));
  if (step > v.step) { v.step = step; dirty(); }
  var body = h('div', { class: 'col' }), nav = h('div', { class: 'steps' }, list.map(function (s, i) {
    return h('button', { type: 'button', class: (i + 1 === step ? 'on' : i + 1 < v.step ? 'done' : ''), 'aria-current': i + 1 === step ? 'step' : null, onclick: function () { go('#/visit/' + v.id + '/' + (i + 1)); } }, (i + 1) + '. ' + stepName(s));
  }));
  put(root, h('div', { class: 'col' },
    h('div', { class: 'row between' }, h('div', {}, h('h1', {}, v.clientName), h('p', { class: 'mute' }, v.property.address + (v.surveyor ? L(' · אבחון: ', ' · Diagnosis: ') + v.surveyor : ''))), h('span', { id: 'save', class: 'tag save', role: 'status' })),
    nav, body,
    h('div', { class: 'bar' },
      step > 1 ? h('a', { class: 'btn', href: '#/visit/' + v.id + '/' + (step - 1) }, L('חזרה', 'Back')) : btn(L('מחיקת הביקור', 'Delete visit'), visitDelete, 'bad'),
      isRole('admin') && !oldServer() && btn(L('העברה למדביר אחר', 'Move to another controller'), visitHand),
      step < last && !(list[step - 1][0] === 'analysis' && !(v.plan && v.analysis && v.analysis.approved)) && h('a', { class: 'btn go', href: '#/visit/' + v.id + '/' + (step + 1) }, L('המשך: ', 'Next: ') + stepName(list[step])))));
  saveMark();
  var on = nav.querySelector('.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  list[step - 1][3](body, v);
}
function redraw() { route(true); }
function visitDelete() {
  confirmBox(L('למחוק את הביקור?', 'Delete this visit?'), L('הביקור והתמונות שלו יימחקו.', 'The visit and its photos will be deleted.'), L('מחיקה', 'Delete'), function () {
    return api('visits.delete', { id: V.visit.id }).then(function () { store.del('draft_' + V.visit.id); V = null; App.home = null; go('#/visits'); });
  });
}
function visitClosed(root) {
  var v = V.visit;
  put(root, h('div', { class: 'col' }, h('h1', {}, v.clientName), h('p', { class: 'mute' }, v.property.address),
    h('div', { class: 'note ok' }, L('הביקור הסתיים ויומן ביצוע מס\' ' + v.logNo + ' הופק. הרשומה נעולה.', 'This visit is complete and execution log no. ' + v.logNo + ' was issued. The record is locked.')),
    h('div', { class: 'row' }, h('a', { class: 'btn go', href: '#/log/' + v.logId }, L('ליומן הביצוע', 'Open the log')), !oldServer() && btn(L('גבייה', 'Charge'), function () { return billingStart(v.clientId, v.id); })),
    h('h2', {}, L('תמונות וממצאים', 'Photos and findings')), v.areas.map(function (a) { return areaCard(a, true); })));
}

/* ---- 1 ---- */
function stepSite(el, v) {
  var p = v.property, extra = h('div', { class: 'grid' });
  var draw = function () {
    put(extra,
      p.siteType === 'office' && field(p, 'officeSqm', L('שטח המשרד במ"ר', 'Office area, m²'), { type: 'number', change: dirty, hint: L('עד 500 מ"ר מספיק רישיון לדירות', 'Up to 500 m² a home licence is enough') }),
      p.siteType === 'shared_building' && field(p, 'units', L('מספר הדירות או המשרדים בבניין', 'Units in the building'), { type: 'number', change: dirty, hint: L('עד 16 מספיק רישיון לדירות', 'Up to 16 a home licence is enough') }),
      p.siteType === 'open_area' && [field(p, 'authority', L('רשות מקומית', 'Local authority'), { change: dirty, req: true }), field(p, 'coords', L('נקודת ציון', 'Coordinates'), { change: dirty, req: true, dir: 'ltr' }), h('div', {}, btn(L('מיקום נוכחי', 'Use current location'), function () {
        return new Promise(function (ok, no) { navigator.geolocation.getCurrentPosition(function (g) { p.coords = g.coords.latitude.toFixed(5) + ', ' + g.coords.longitude.toFixed(5); dirty(); draw(); ok(); }, function () { no({ he: 'המיקום לא זמין', en: 'Location is unavailable' }); }); });
      }, 'sm'))]);
  };
  draw();
  put(el, h('div', { class: 'card col' }, chips(p, 'siteType', L('סוג המקום', 'Type of site'), META.sites, { req: true, change: function () { dirty(); draw(); } }), extra,
    h('div', { class: 'grid' }, field(p, 'address', L('כתובת הטיפול', 'Treatment address'), { change: dirty, req: true }), field(p, 'floor', L('קומה וכניסה', 'Floor and entrance'), { change: dirty }),
      field(p, 'totalSqm', L('שטח הבית או המבנה במ"ר', 'Size of the home or building, m²'), { type: 'number', change: dirty }), field(p, 'inspectedSqm', L('שטח שנבדק במ"ר', 'Inspected area, m²'), { type: 'number', change: dirty }), field(p, 'infestedSqm', L('השטח הנגוע במ"ר', 'Infested area, m²'), { type: 'number', change: dirty, hint: L('ישמש לחישוב הכמות אם לא הוזן שטח לכל אזור', 'Used for amounts when areas have no size of their own') })),
    field(p, 'notes', L('תיאור המקום', 'Site description'), { area: true, change: dirty })));
}

/* ---- 2 ---- */
function stepQuestions(el, v) {
  var q = v.questionnaire, c = { change: dirty }, m = { change: dirty, multi: true };
  put(el,
    h('div', { class: 'card col' }, h('h2', {}, L('מה הלקוח ראה', 'What the client saw')),
      chips(q, 'seen', L('סימנים', 'Signs'), { live: ['מזיקים חיים', 'Live pests'], droppings: ['גללים', 'Droppings'], damage: ['כרסום או נזק', 'Gnawing or damage'], smell: ['ריח', 'Smell'], noise: ['רעשים', 'Noises'], bites: ['עקיצות', 'Bites'], nest: ['קן', 'Nest'] }, m),
      field(q, 'complaint', L('התלונה במילים של הלקוח', 'The complaint in the client\'s words'), { area: true, change: dirty }),
      chips(q, 'since', L('ממתי', 'Since when'), { days: ['כמה ימים', 'A few days'], weeks: ['כמה שבועות', 'A few weeks'], months: ['חודשים', 'Months'], recurring: ['חוזר מדי תקופה', 'Keeps coming back'] }, c),
      chips(q, 'when', L('מתי רואים פעילות', 'When is it active'), { day: ['ביום', 'By day'], night: ['בלילה', 'By night'], both: ['גם וגם', 'Both'] }, c)),
    h('div', { class: 'card col' }, h('h2', {}, L('ההערכה שלך', 'Your assessment')),
      chips(q, 'severity', L('רמת נגיעות', 'Infestation level'), { low: ['נמוכה', 'Low'], medium: ['בינונית', 'Medium'], high: ['גבוהה', 'High'] }, { change: dirty, req: true }),
      chips(q, 'sanitation', L('מצב הניקיון', 'Sanitation'), { good: ['טוב', 'Good'], fair: ['סביר', 'Fair'], poor: ['דורש שיפור', 'Needs work'] }, c),
      chips(q, 'moisture', L('רטיבות או נזילה', 'Damp or leaks'), { yes: ['יש', 'Yes'], no: ['אין', 'No'] }, c),
      chips(q, 'neighbours', L('נגיעות אצל השכנים', 'Neighbours affected'), { yes: ['כן', 'Yes'], no: ['לא', 'No'], unknown: ['לא ידוע', 'Unknown'] }, c)),
    h('div', { class: 'card col' }, h('h2', {}, L('טיפול קודם ורגישויות', 'Earlier treatment and sensitivities')),
      chips(q, 'previous', L('טיפול קודם', 'Earlier treatment'), { none: ['לא היה', 'None'], self: ['הלקוח טיפל לבד', 'By the client'], pro: ['מדביר', 'By a professional'] }, c),
      field(q, 'previousProduct', L('התכשיר או החומר הפעיל שהיה בשימוש', 'Product or active ingredient used'), { change: dirty, hint: L('התוכנית תעדיף חומר אחר, כדי למנוע עמידות', 'The plan will prefer a different active, to avoid resistance') }),
      chips(q, 'sensitive', L('מי נמצא במקום', 'Who is on site'), { children: ['ילדים', 'Children'], pregnant: ['היריון או תינוק', 'Pregnancy or infant'], respiratory: ['אסתמה או אלרגיה', 'Asthma or allergy'], pets: ['חיות מחמד', 'Pets'], fish: ['אקווריום', 'Aquarium'], foodPrep: ['הכנת מזון', 'Food preparation'] }, m)),
    h('div', { class: 'card col tight' }, h('h2', {}, L('מצבים שמשנים את סוג הרישיון', 'Cases that change the licence needed')),
      check(q, 'processedGoods', L('המזיק נמצא בתוך עץ, מזון או מוצר מעובד אחר', 'The pest is inside wood, food or another processed product'), dirty),
      check(q, 'fumigation', L('נדרש איוד', 'Fumigation is needed'), dirty)));
}

/* ---- 3 ---- */
var ROOMS = [['מטבח', 'Kitchen'], ['סלון', 'Living room'], ['חדר שינה', 'Bedroom'], ['חדר אמבטיה', 'Bathroom'], ['מרפסת שירות', 'Utility balcony'], ['מחסן', 'Storage']];
var OUTSIDE = [['חזית הבניין', 'Building front'], ['חצר', 'Yard'], ['גג', 'Roof'], ['שוחות ביוב', 'Manholes'], ['חדר אשפה', 'Refuse room']];
function stepPhotos(el, v) {
  var own = { name: '' }, addArea = function (name, kind) { v.areas.push({ id: uid(), name: name, kind: kind, notes: '' }); dirty(); redraw(); };
  var quick = function (list, kind) { return h('div', { class: 'chips' }, list.filter(function (r) { return !v.areas.some(function (a) { return a.name === L(r); }); }).map(function (r) { return h('button', { type: 'button', class: 'chip', onclick: function () { addArea(L(r), kind); } }, '+ ' + L(r)); })); };
  put(el, !V.ai && h('div', { class: 'note' }, L('זיהוי אוטומטי כבוי. אפשר לצלם ולתעד, ולסמן את הממצאים ידנית.', 'Automatic identification is off. Take photos, and mark findings by hand.')),
    v.areas.map(function (a) { return areaCard(a); }),
    h('div', { class: 'card col' }, h('h2', {}, L('הוספת אזור', 'Add an area')), h('p', { class: 'small mute' }, L('בתוך הבית', 'Indoors')), quick(ROOMS, 'room'), h('p', { class: 'small mute' }, L('מחוץ לבית', 'Outdoors')), quick(OUTSIDE, 'exterior'),
      h('div', { class: 'row', style: 'align-items:flex-end' }, h('div', { class: 'grow' }, field(own, 'name', L('שם אחר', 'Another name'), { max: 60 })), btn(L('הוספה', 'Add'), function () { if (own.name.trim()) addArea(own.name.trim(), 'room'); }))));
}
function areaCard(a, locked) {
  var v = V.visit, box = h('div', { class: 'photos' }), status = h('div', { role: 'status' });
  var list = V.photos.filter(function (p) { return p.areaId === a.id; });
  var draw = function () { put(box, V.photos.filter(function (p) { return p.areaId === a.id; }).map(function (p) {
    var n = v.findings.filter(function (f) { return f.photoId === p.id && f.status !== 'rejected'; }).length;
    return h('button', { type: 'button', class: 'ph', 'aria-label': L('פתיחת תמונה מ', 'Open photo from ') + a.name, onclick: function () { photoOpen(p, a, locked); } }, h('img', { src: 'data:image/jpeg;base64,' + p.thumb, alt: '' }),
      h('span', {}, V.busy[p.id] ? L('מזהה...', 'Identifying...') : p.ai ? (n ? n + ' ' + L('ממצאים', 'findings') : L('ללא ממצאים', 'No findings')) : V.ai && !locked ? L('הקישו לזיהוי', 'Tap to identify') : L('לא נותחה', 'Not analysed')));
  })); };
  a._draw = null; Object.defineProperty(a, '_draw', { value: draw, writable: true, configurable: true, enumerable: false });
  draw();
  if (locked) return list.length || v.findings.some(function (f) { return f.areaId === a.id; }) ? h('div', { class: 'card col' }, h('h3', {}, a.name), box, v.findings.filter(function (f) { return f.areaId === a.id && f.status === 'confirmed'; }).map(function (f) { return h('p', {}, L(META.findingTypes[f.type]) + ': ' + pestName(f.pestId)); })) : null;
  var picker = function (camera) {
    var i = h('input', { type: 'file', accept: 'image/*', capture: camera ? 'environment' : null, multiple: !camera, hidden: true, onchange: function () { photosUpload(a, Array.prototype.slice.call(i.files), status, draw); i.value = ''; } });
    return h('label', { class: 'btn ' + (camera ? 'go' : '') + ' grow', tabindex: 0, role: 'button', onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); i.click(); } } }, icon(camera ? 'camera' : 'image'), camera ? L('צילום', 'Take photo') : L('מהגלריה', 'From gallery'), i);
  };
  return h('div', { class: 'card col' }, h('div', { class: 'row between' }, h('h3', {}, a.name), h('div', { class: 'row' }, a.kind === 'exterior' && h('span', { class: 'tag' }, L('חוץ', 'Outdoors')),
    !list.length && !v.findings.some(function (f) { return f.areaId === a.id; }) && btn(L('הסרה', 'Remove'), function () { if (V.photos.some(function (p) { return p.areaId === a.id; })) { toast(L('יש למחוק קודם את התמונות באזור הזה', 'Delete the photos in this area first'), true); return; } v.areas = v.areas.filter(function (x) { return x.id !== a.id; }); dirty(); redraw(); }, 'link'))),
    box, status, h('div', { class: 'row' }, picker(true), picker(false)), h('div', { class: 'sqm' }, field(a, 'sqm', L('שטח האזור במ"ר', 'Size of this area, m²'), { type: 'number', change: dirty })), h('div', {}, btn(L('סימון ממצא בלי תמונה', 'Add a finding without a photo'), function () { findingEdit(null, a.id, ''); }, 'link')));
}
function photosUpload(a, files, status, draw) {
  var failed = [], cur = V, i = 0;
  var next = function () {
    if (i >= files.length) {
      put(status, !!failed.length && h('div', { class: 'note bad row' }, h('span', { class: 'grow' }, failed.length + ' ' + L('תמונות לא הועלו. אל תסגרו את הדף לפני ניסיון חוזר.', 'photos were not uploaded. Do not close the page before retrying.')), btn(L('ניסיון חוזר', 'Retry'), function () { photosUpload(a, failed, status, draw); }, 'sm')));
      return;
    }
    var f = files[i++];
    put(status, h('p', { class: 'row small' }, h('span', { class: 'spin' }), L('מעלה תמונה ', 'Uploading photo ') + i + L(' מתוך ', ' of ') + files.length));
    // the server must know the area before it analyses the photo
    visitFlush().then(function () { return shrink(f); }).then(function (s) { return api('photos.add', { visitId: cur.visit.id, areaId: a.id, data: s.data, thumb: s.thumb, takenAt: f.lastModified }); })
      .then(function (p) { cur.photos.push(p); draw(); }, function (e) { failed.push(f); if (!e.handled) toast(errText(e), true); }).then(next);
  };
  next();
}
function photoAnalyze(cur, p) {
  var v = cur.visit, refresh = function () { var a = v.areas.filter(function (x) { return x.id === p.areaId; })[0]; if (a && a._draw) a._draw(); };
  cur.busy[p.id] = true; refresh();
  return api('photos.analyze', { id: p.id, lang: LANG }).then(function (r) {
    p.ai = r.ai;
    v.findings = v.findings.filter(function (f) { return !(f.photoId === p.id && f.source === 'ai' && f.status === 'suggested'); });
    r.ai.findings.forEach(function (f) { v.findings.push({ id: uid(), areaId: p.areaId, photoId: p.id, type: f.type, pestId: f.pestId, confidence: f.confidence, evidence: f.evidence, alternatives: f.alternatives, confirmBy: f.confirmBy, source: 'ai', note: '', status: 'suggested' }); });
    if (V === cur && r.ai.findings.length) dirty();
  }).catch(function (e) { if (!e.handled) toast(errText(e), true); }).then(function () { delete cur.busy[p.id]; if (V === cur) refresh(); });
}
function photoOpen(p, a, locked) {
  modal(a.name, function (close) {
    var img = h('img', { class: 'big', src: 'data:image/jpeg;base64,' + p.thumb, alt: L('תמונה מ', 'Photo from ') + a.name });
    api('photos.get', { id: p.id }).then(function (r) { img.src = 'data:image/jpeg;base64,' + r.data; }).catch(function () {});
    return [img, h('p', { class: 'small mute' }, when(p.takenAt, true)), p.ai && h('div', { class: 'col tight' }, h('p', {}, p.ai.summary), p.ai.quality !== 'good' && p.ai.qualityNote && h('p', { class: 'note warn' }, p.ai.qualityNote)),
      !locked && h('div', { class: 'row' }, V.ai && !V.busy[p.id] && btn(p.ai ? L('זיהוי חוזר', 'Identify again') : L('זיהוי', 'Identify'), function () { return photoAnalyze(V, p).then(function () { close(); redraw(); }); }, 'go'),
        btn(L('הוספת ממצא', 'Add a finding'), function () { close(); findingEdit(null, a.id, p.id); }),
        btn(L('מחיקה', 'Delete'), function () { return api('photos.delete', { id: p.id }).then(function () { V.photos = V.photos.filter(function (x) { return x !== p; }); V.visit.findings = V.visit.findings.filter(function (f) { return f.photoId !== p.id; }); dirty(); close(); redraw(); }); }, 'bad'))];
  });
}

/* ---- 4 ---- */
function stepFindings(el, v) {
  var order = { suggested: 0, confirmed: 1, rejected: 2 }, list = v.findings.slice().sort(function (a, b) { return order[a.status] - order[b.status]; });
  var open = list.filter(function (f) { return f.status === 'suggested'; }).length;
  put(el, open ? h('div', { class: 'note warn' }, open + ' ' + L('ממצאים מחכים לזיהוי או לאישור שלך. רק ממצא מאושר נכנס לתוכנית.', 'findings await identification or your approval. Only confirmed findings enter the plan.')) : null,
    list.length ? list.map(findingCard) : empty(L('עוד אין ממצאים. אפשר לצלם בשלב הקודם או להוסיף ידנית.', 'No findings yet. Take photos in the previous step or add one by hand.')),
    h('div', {}, btn(L('הוספת ממצא', 'Add a finding'), function () { findingEdit(null, (v.areas[0] || {}).id || '', ''); }, '', 'plus')));
}
function findingCard(f) {
  var v = V.visit, a = v.areas.filter(function (x) { return x.id === f.areaId; })[0], ph = V.photos.filter(function (p) { return p.id === f.photoId; })[0];
  var set = function (s) { f.status = s; dirty(); redraw(); }, info = META.pests[f.pestId];
  var conf = { high: ['ok', 'ביטחון גבוה', 'High confidence'], medium: ['warn', 'ביטחון בינוני', 'Medium confidence'], low: ['bad', 'ביטחון נמוך', 'Low confidence'] }[f.confidence];
  return h('div', { class: 'card row', style: 'align-items:flex-start' + (f.status === 'rejected' ? ';opacity:.6' : '') },
    ph && h('button', { type: 'button', class: 'ph', style: 'width:92px;flex:none', 'aria-label': L('פתיחת התמונה', 'Open photo'), onclick: function () { photoOpen(ph, a || { name: '' }); } }, h('img', { src: 'data:image/jpeg;base64,' + ph.thumb, alt: '' })),
    h('div', { class: 'col tight', style: 'flex:1 1 220px' },
      h('div', { class: 'row' }, h('h3', {}, pestName(f.pestId)), h('span', { class: 'tag info' }, L(META.findingTypes[f.type])), f.source === 'ai' && conf && h('span', { class: 'tag ' + conf[0] }, L(conf[1], conf[2])), f.status === 'confirmed' && h('span', { class: 'tag ok' }, L('אושר', 'Confirmed')), f.status === 'rejected' && h('span', { class: 'tag' }, L('נדחה', 'Rejected'))),
      a && h('p', { class: 'small mute' }, a.name), f.evidence && h('p', {}, f.evidence), f.note && h('p', {}, f.note),
      f.source === 'ai' && f.alternatives.length ? h('p', { class: 'small' }, L('ייתכן גם: ', 'Could also be: ') + f.alternatives.map(pestName).join(', ')) : null,
      f.confirmBy && h('p', { class: 'small' }, L('לאימות: ', 'To verify: ') + f.confirmBy), info && f.status === 'suggested' && h('p', { class: 'small mute' }, L('סימני היכר: ', 'Key signs: ') + L(info.signs)),
      h('div', { class: 'row', style: 'margin-top:6px' }, f.status !== 'confirmed' && btn(L('אישור', 'Confirm'), function () { if (f.pestId === 'unknown' && f.type !== 'entry' && f.type !== 'conducive') { toast(L('יש לבחור מזיק לפני אישור', 'Choose a pest before confirming'), true); findingEdit(f); } else set('confirmed'); }, 'go sm'), btn(L('עריכה', 'Edit'), function () { findingEdit(f); }, 'sm'), f.status !== 'rejected' ? btn(L('דחייה', 'Reject'), function () { set('rejected'); }, 'sm') : null)));
}
/** Without an identified pest a finding is kept but waits for identification; an entry point or a condition needs none. */
function findingStatus(pestId, type) { return pestId === 'unknown' && type !== 'entry' && type !== 'conducive' ? 'suggested' : 'confirmed'; }
/** New findings: several pests, several signs for each and several areas, saved as one finding per combination. */
function findingsAdd(areaId, photoId, pestId) {
  var v = V.visit, areas = {}, x = { areas: areaId ? [areaId] : [], note: '' }, rows = [{ pestId: pestId || '', types: [] }], box = h('div', { class: 'col' }), wrong = h('div', { role: 'alert' });
  v.areas.forEach(function (a) { areas[a.id] = [a.name, a.name]; });
  modal(L('ממצאים חדשים', 'New findings'), function (close) {
    var draw = function () {
      put(box, rows.map(function (r, i) {
        var signs = h('p', { class: 'small mute' }), show = function () { signs.textContent = META.pests[r.pestId] ? L(META.pests[r.pestId].signs) : ''; }; show();
        return h('div', { class: 'opt col' }, field(r, 'pestId', L('מזיק', 'Pest'), { options: pestOptions(true), req: true, change: function () { show(); put(wrong); } }), signs, chips(r, 'types', L('מה נמצא, אפשר לבחור כמה', 'What was found, choose any number'), META.findingTypes, { multi: true, req: true, change: function () { put(wrong); } }), rows.length > 1 && h('div', {}, btn(L('הסרה', 'Remove'), function () { rows.splice(i, 1); draw(); }, 'link')));
      }));
    }; draw();
    return [box, h('div', {}, btn(L('מזיק נוסף', 'Another pest'), function () { rows.push({ pestId: '', types: [] }); draw(); }, 'sm', 'plus')),
      !photoId && v.areas.length ? chips(x, 'areas', L('איפה, אפשר לבחור כמה אזורים', 'Where, choose any number of areas'), areas, { multi: true }) : null, field(x, 'note', L('הערה', 'Note'), { area: true, max: 300 }), wrong,
      btn(L('שמירה ואישור', 'Save and confirm'), function () {
        var say = function (t) { put(wrong, h('p', { class: 'note bad' }, t)); wrong.scrollIntoView({ block: 'nearest' }); }, use = rows.filter(function (r) { return r.pestId || r.types.length; });
        if (!use.length || use.some(function (r) { return !r.pestId || !r.types.length; })) {
          say(use.some(function (r) { return r.types.length && !r.pestId; }) ? L('לא נשמר עדיין: חסר מזיק. אם הוא לא ידוע, יש לבחור "לא זוהה".', 'Not saved yet: choose a pest. If it is not known, choose "Not identified".') : use.length ? L('לא נשמר עדיין: יש לסמן מה נמצא, למשל פרט חי או גללים.', 'Not saved yet: mark what was found, such as a live pest or droppings.') : L('לא נשמר עדיין: יש לבחור מזיק ולסמן מה נמצא.', 'Not saved yet: choose a pest and mark what was found.'));
          return;
        }
        var added = [];
        use.forEach(function (r) { r.types.forEach(function (t) { (x.areas.length ? x.areas : ['']).forEach(function (a) {
          var same = function (f) { return f.pestId === r.pestId && f.type === t && f.areaId === a && f.photoId === photoId && f.status === findingStatus(r.pestId, t) && f.note === x.note; };
          if (!v.findings.some(same) && !added.some(same)) added.push({ id: uid(), areaId: a, photoId: photoId, type: t, pestId: r.pestId, source: 'manual', confidence: 'high', evidence: '', alternatives: [], confirmBy: '', note: x.note, status: findingStatus(r.pestId, t) });
        }); }); });
        if (v.findings.length + added.length > 80) { say(L('אפשר לשמור עד 80 ממצאים בביקור', 'Up to 80 findings per visit')); return; }
        v.findings = v.findings.concat(added); dirty(); close(); redraw();
      }, 'go')];
  });
}
function findingEdit(f, areaId, photoId, pestId) {
  if (!f) { findingsAdd(areaId, photoId, pestId); return; }
  var v = V.visit, areas = {}, x = Object.assign({}, f);
  v.areas.forEach(function (a) { areas[a.id] = [a.name, a.name]; });
  modal(L('עריכת ממצא', 'Edit finding'), function (close) {
    var signs = h('p', { class: 'small mute' }), show = function () { signs.textContent = META.pests[x.pestId] ? L(META.pests[x.pestId].signs) : ''; }; show();
    return [chips(x, 'type', L('מה נמצא', 'What was found'), META.findingTypes), field(x, 'pestId', L('מזיק', 'Pest'), { options: pestOptions(true), change: show }), signs, field(x, 'areaId', L('אזור', 'Area'), { options: areas }), field(x, 'note', L('הערה', 'Note'), { area: true, max: 300 }),
      btn(L('שמירה ואישור', 'Save and confirm'), function () {
        if (!x.type || !x.pestId) { toast(L('יש לבחור סוג ממצא ומזיק', 'Choose a finding type and a pest'), true); return; }
        x.status = findingStatus(x.pestId, x.type); Object.assign(f, x);
        dirty(); close(); redraw();
      }, 'go')];
  });
}

/* ---- 6; the analysis, step 5, is in extra.js ---- */
function stepPlan(el, v) {
  var build = function () { return visitFlush().then(function () { return api('visits.plan', { id: v.id }); }).then(function (r) { V.visit = r; V.state = 'saved'; store.del('draft_' + r.id); App.home = null; redraw(); }); };
  if (!oldServer() && (!v.plan || !v.analysis || !v.analysis.approved || v.analysis.basis !== findingsBasis(v.findings))) {
    put(el, h('div', { class: 'card col' }, h('h2', {}, L('קודם מאשרים את הניתוח', 'Approve the analysis first')), h('p', {}, v.plan ? L('הממצאים השתנו מאז שהתוכנית נבנתה, או שהיא נבנתה לפני שנוסף שלב הניתוח. יש לנתח שוב, לאשר ולבנות תוכנית חדשה.', 'The findings changed since the plan was built, or it predates the analysis step. Analyse again, approve and build a new plan.') : L('התוכנית נבנית מהמזיקים שאישרת בשלב הניתוח.', 'The plan is built from the pests you approve in the analysis step.')), h('div', {}, h('a', { class: 'btn go', href: '#/visit/' + v.id + '/' + stepNo('analysis') }, L('לניתוח הממצאים', 'To the analysis')))));
    return;
  }
  if (!v.plan) {
    var n = v.findings.filter(function (f) { return f.status === 'confirmed'; }).length;
    put(el, h('div', { class: 'card col' }, h('h2', {}, L('בניית תוכנית הטיפול', 'Build the treatment plan')), h('p', {}, L('התוכנית נבנית מ-' + n + ' ממצאים מאושרים, מהתשאול וממאגר התכשירים של המשרד.', 'The plan is built from ' + n + ' confirmed findings, the questionnaire and the Ministry\'s product registry.')), h('div', {}, btn(L('בניית תוכנית', 'Build plan'), build, 'go'))));
    return;
  }
  var p = v.plan, all = p.prevention.concat(p.treatment), left = all.filter(function (a) { return !v.progress[a.id]; }).length;
  var lic = p.license, open = !left;
  put(el,
    (!p.registryFull || p.registryStale) && h('div', { class: 'note warn' }, !p.registryFull ? L('מאגר התכשירים המלא עוד לא נטען, ולכן ההמלצות חלקיות.', 'The full product registry has not been loaded yet, so recommendations are partial.') : L('מאגר התכשירים לא עודכן מאז ', 'The product registry was last updated on ') + when(p.registryAt)),
    h('div', { class: 'card col' }, h('div', { class: 'row between' }, h('h2', {}, L('רישיון נדרש: ', 'Licence needed: ') + L(META.licenses[lic.required])), lic.covers === true ? h('span', { class: 'tag ok' }, L('הרישיון שלך מתאים', 'Your licence covers it')) : lic.covers === false ? h('span', { class: 'tag bad' }, L('הרישיון שלך לא מתאים', 'Your licence does not cover it')) : h('span', { class: 'tag warn' }, L('יש לבדוק את תנאי הרישיון שלך', 'Check your licence terms'))),
      h('ul', { class: 'plain' }, lic.reasons.concat(lic.notes).map(function (r) { return h('li', {}, L(r)); })),
      lic.covers === false && h('p', { class: 'note bad' }, L('אין לבצע את העבודה בלי מדביר בעל רישיון מתאים.', 'Do not carry out this job without a suitably licensed controller.'))),
    h('div', { class: 'card col' }, h('div', { class: 'stage' }, h('b', {}, '1'), h('div', {}, h('h2', {}, L('מניעה', 'Prevention')), h('p', { class: 'mute' }, L('סוגרים את הדלת למזיקים לפני שמטפלים בהם', 'Close the door to pests before treating them')))), h('div', {}, p.prevention.map(actionRow))),
    h('div', { class: 'card col' }, h('div', { class: 'stage' }, h('b', {}, '2'), h('div', {}, h('h2', {}, L('טיפול ללא תכשיר', 'Treatment without chemicals')), h('p', { class: 'mute' }, L('אמצעים פיזיים ומכניים', 'Physical and mechanical means')))), h('div', {}, p.treatment.map(actionRow))),
    left ? h('div', { class: 'note row' }, h('span', { class: 'grow' }, left + ' ' + L('פעולות עוד לא סומנו. בחירת תכשיר נפתחת אחרי שכולן מסומנות, כפי שהחוק דורש לשקול.', 'actions are not marked yet. Choosing a product opens once all are marked, since the law requires considering them first.')),
      btn(L('כל הנותרות: הונחה הלקוח', 'All remaining: client instructed'), function () { all.forEach(function (a) { if (!v.progress[a.id]) v.progress[a.id] = { s: 'client', note: '' }; }); dirty(); redraw(); }, 'sm')) : null,
    h('div', { class: 'card col' }, h('div', { class: 'stage' }, h('b', {}, '3'), h('div', {}, h('h2', {}, L('תכשיר רשום', 'Registered product')), h('p', { class: 'mute' }, L(p.advice)))), !oldServer() && h('p', { class: 'small mute' }, L('הסיכון וסיכוי ההצלחה הם הערכה של המערכת לפי כללים קבועים: צורת התכשיר, החומר הפעיל, השטח, מי שנמצא במקום ורמת הנגיעות. הם לא נתון מהתווית.', 'Risk and chance of success are this app\'s estimate from fixed rules: product form, active ingredient, size, who is on site and infestation level. They are not label data.')), p.chemical.map(function (c) { return chemicalBlock(c, v, open); })),
    h('div', { class: 'card col tight' }, h('h2', {}, L('בטיחות', 'Safety')), h('ul', { class: 'plain' }, p.safety.map(function (s) { return h('li', {}, L(s)); }))),
    h('div', { class: 'card col tight' }, h('h2', {}, L('מעקב', 'Follow-up')), h('p', {}, L(p.followUp.text))),
    h('div', {}, btn(L('בנייה מחדש של התוכנית', 'Rebuild the plan'), function () { confirmBox(L('לבנות מחדש?', 'Rebuild?'), L('הסימונים והתכשירים שנבחרו יימחקו.', 'Marks and chosen products will be cleared.'), L('בנייה מחדש', 'Rebuild'), build); }, 'link')));
}
function actionRow(a) {
  var v = V.visit, st = v.progress[a.id], opts = { done: ['בוצע', 'Done'], client: ['הונחה הלקוח', 'Client told'], na: ['לא רלוונטי', 'Not relevant'] };
  var where = a.areas.map(function (id) { var x = v.areas.filter(function (y) { return y.id === id; })[0]; return x ? x.name : ''; }).filter(Boolean).join(', ');
  return h('div', { class: 'act' }, h('div', {}, h('p', {}, L(a.text)), h('p', { class: 'small mute' }, a.pests.map(pestName).join(', ') + (where ? ' · ' + where : '') + (a.src ? ' · ' + L('מקור: ', 'Source: ') + a.src : ''))),
    h('div', { class: 'seg', role: 'group', 'aria-label': L('מצב', 'Status') }, Object.keys(opts).map(function (k) { return h('button', { type: 'button', 'aria-pressed': String(!!st && st.s === k), onclick: function () { v.progress[a.id] = { s: k, note: st ? st.note : '' }; dirty(); redraw(); } }, L(opts[k])); })));
}
function chemicalBlock(c, v, open) {
  var why = { expired: ['פגי תוקף', 'expired'], audience: ['לא מיועדים למדבירים', 'not for professionals'], fumigant: ['תכשירי איוד', 'fumigants'], restricted: ['אסורים לשימוש הזה', 'banned for this use'] };
  var blocked = Object.keys(c.blocked).map(function (k) { return c.blocked[k] + ' ' + L(why[k]); });
  return h('div', { class: 'col' }, h('h3', {}, pestName(c.pestId)), c.size !== undefined && h('p', { class: 'note' + (c.size && c.size.m2 ? '' : ' warn') }, sizeText(c.size)), c.notes.length ? h('ul', { class: 'plain' }, c.notes.map(function (n) { return h('li', {}, L(n)); })) : null,
    c.options.length ? c.options.map(function (o, i) { return productOption(o, i, c.pestId, v, open); }) : h('p', { class: 'note' }, L('אין במאגר תכשיר מתאים. להמשיך במניעה ובטיפול ללא תכשיר.', 'The registry has no suitable product. Continue with prevention and non-chemical treatment.')),
    c.without && h('div', { class: 'opt' }, h('h3', {}, L('בלי תכשיר, מניעה וטיפול פיזי בלבד', 'No product, prevention and physical treatment only')), scores(c.without)),
    blocked.length ? h('p', { class: 'small mute' }, L('סוננו: ', 'Filtered out: ') + blocked.join(', ')) : null);
}
function productOption(o, i, pestId, v, open) {
  var on = v.products.some(function (p) { return p.regNo === o.regNo && p.pestId === pestId; });
  return h('div', { class: 'opt' + (on ? ' on' : '') },
    h('div', { class: 'row' }, h('h3', {}, o.name), h('span', { class: 'mute small num' }, L('רישום ', 'Reg. ') + o.regNo), i === 0 && h('span', { class: 'tag ok' }, L('מומלץ', 'Recommended')), o.isNew && h('span', { class: 'tag info' }, L('חדש במאגר', 'New'))),
    h('p', {}, h('span', { class: 'mute' }, L('חומר פעיל: ', 'Active: ')), h('span', { class: 'ltr' }, o.ingredients)), h('p', {}, h('span', { class: 'mute' }, L('צורה: ', 'Form: ')), o.formulation || L(o.formName)), h('p', {}, h('span', { class: 'mute' }, L('כלי: ', 'Tool: ')), L(o.device)), scores(o),
    o.uses.length ? o.uses.map(function (u) { return h('div', { class: 'note ok' }, h('b', {}, L('מינון מהתווית: ', 'Label dose: ')), u.dose, u.calc && h('div', {}, h('b', {}, amountText(u.calc))), u.followUpDays && h('div', { class: 'small' }, L('ביקור חוזר לפי התווית: ', 'Return visit by the label: ') + u.followUpDays + L(' ימים', ' days')), (u.site || u.method) && h('div', { class: 'small' }, [u.site, u.method].filter(Boolean).join(' · ')), u.notes && h('div', { class: 'small' }, u.notes)); }) : o.risk ? h('p', { class: 'note warn' }, L('הכמות לא חושבה: אין במערכת מינון מאושר מהתווית. יש לקרוא את התווית.', 'No amount was calculated: the app has no approved label dose. Read the label.')) : null,
    o.reentry && h('p', {}, h('span', { class: 'mute' }, L('כניסה חוזרת: ', 'Re-entry: ')), o.reentry), o.allowedSites && h('p', {}, h('span', { class: 'mute' }, L('היכן מותר: ', 'Permitted sites: ')), o.allowedSites),
    o.why.length ? h('p', { class: 'small' }, o.why.map(function (w) { return L(w); }).join(' · ')) : null, o.warn.length ? h('ul', { class: 'plain small', style: 'color:var(--amber)' }, o.warn.map(function (w) { return h('li', {}, L(w)); })) : null,
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn sm ' + (on ? '' : 'go'), disabled: !open && !on, onclick: function () {
      if (on) v.products = v.products.filter(function (p) { return !(p.regNo === o.regNo && p.pestId === pestId); });
      else v.products.push({ regNo: o.regNo, pestId: pestId, reason: o.why.map(function (w) { return w[0]; }).join('. '), batch: '', concentration: o.ingredients, solution: '', dose: o.uses.length === 1 ? o.uses[0].dose : '', amount: '', method: L(o.device), areas: v.plan.pests.filter(function (p) { return p.pestId === pestId; })[0].areas.slice(), areaM2: (v.plan.pests.filter(function (p) { return p.pestId === pestId; })[0].size || {}).m2 || null });
      dirty(); redraw();
    } }, on ? L('הסרה מהטיפול', 'Remove') : L('בחירה לטיפול', 'Use this product')), o.labelUrl && h('a', { class: 'btn sm', href: o.labelUrl, target: '_blank', rel: 'noopener' }, L('התווית', 'Label')), btn(L('תמונת התווית', 'Label picture'), function () { return labelOpen(o); }, 'sm', 'image')));
}

/* ---- 7 ---- */
function stepExecute(el, v) {
  var x = v.execution, p = v.plan;
  if (!p) { put(el, empty(L('קודם בונים תוכנית טיפול.', 'Build the treatment plan first.'), h('a', { class: 'btn go', href: '#/visit/' + v.id + '/' + stepNo('plan') }, L('לתוכנית', 'To the plan')))); return; }
  if (!x.start) { x.start = Date.now(); dirty(); }
  if (!x.recipientName) { x.recipientName = V.client.name; x.recipientRole = V.client.role; }
  if (!x.warnBefore) x.warnBefore = p.safety.map(function (s) { return s[0]; }).join('\n');
  if (!x.warnAfter) {
    var w = []; p.chemical.forEach(function (c) { c.options.forEach(function (o) { if (v.products.some(function (q) { return q.regNo === o.regNo; })) { if (o.reentry) w.push(o.name + ': ' + o.reentry); w = w.concat(o.labelWarnings); } }); });
    x.warnAfter = w.filter(function (s, i) { return w.indexOf(s) === i; }).join('\n').slice(0, 1000);
  }
  var time = function (k, label) { var o = { t: x[k] ? new Date(x[k] - new Date(x[k]).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '' }; return field(o, 't', label, { type: 'datetime-local', req: true, change: function (s) { x[k] = s ? new Date(s).getTime() : null; dirty(); } }); };
  var pads = { operator: signPad(), recipient: signPad(), assistant: signPad() }, missing = h('div', { role: 'alert' }), asst = h('div', { class: 'col' }), c = { change: dirty };
  var drawAsst = function () { put(asst, x.assistant && [h('b', {}, L('חתימת המדביר המסייע', 'Assistant\'s signature')), pads.assistant.el]); }; drawAsst();
  put(el,
    v.products.length ? v.products.map(function (q) { return productUse(q, v); }) : h('div', { class: 'note' }, L('לא נבחר תכשיר. היומן יתעד טיפול ללא תכשיר.', 'No product was chosen. The log will record a treatment without chemicals.')),
    h('div', { class: 'card col' }, h('h2', {}, L('מהלך הטיפול', 'The treatment')), h('div', { class: 'grid' }, time('start', L('התחלה', 'Start')), time('end', L('סיום', 'End'))), field(x, 'summary', L('מה בוצע', 'What was done'), { area: true, max: 2000, req: true, change: dirty }),
      field(x, 'warnBefore', L('אזהרות והנחיות שנמסרו מראש', 'Warnings and instructions given in advance'), { area: true, req: true, change: dirty }), field(x, 'warnAfter', L('אזהרות במהלך הטיפול ואחריו: אוורור, כניסה חוזרת, ניקוי', 'Warnings during and after: ventilation, re-entry, cleaning'), { area: true, req: true, change: dirty }),
      p.license.covers !== true && field(x, 'licenseNote', L('באיזו סמכות מבוצעת העבודה', 'Authority for doing this job'), { req: true, change: dirty, hint: L('למשל מדביר בעל רישיון מתאים שביצע את הטיפול', 'For example, a suitably licensed controller who did the work') }),
      h('div', { class: 'grid' }, field(x, 'operator', L('מפעיל, אם יש', 'Employer, if any'), c), field(x, 'assistant', L('מדביר מסייע, אם יש', 'Assistant, if any'), { change: function () { dirty(); drawAsst(); } }), field(x, 'assistantLicense', L('מספר הרישיון של המסייע', 'Assistant\'s licence no.'), { change: dirty, mode: 'numeric' }))), followUpBox(v),
    h('div', { class: 'card col' }, h('h2', {}, L('מסירה וחתימות', 'Handover and signatures')), h('div', { class: 'grid' }, field(x, 'recipientName', L('שם מקבל היומן', 'Received by'), { req: true, change: dirty }), field(x, 'recipientRole', L('תפקיד', 'Role'), c)),
      h('b', {}, L('חתימת המדביר', 'Controller\'s signature')), pads.operator.el, asst, h('b', {}, L('חתימת מקבל היומן', 'Recipient\'s signature')), pads.recipient.el),
    missing,
    btn(L('הפקת יומן ביצוע', 'Issue the execution log'), function () {
      put(missing);
      return visitFlush().then(function () { return api('logs.issue', { id: v.id, signatures: { operator: pads.operator.data(), recipient: pads.recipient.data(), assistant: x.assistant ? pads.assistant.data() : null } }); })
        .then(function (r) { store.del('draft_' + v.id); V = null; App.home = null; toast(L('יומן מס\' ' + r.no + ' הופק', 'Log no. ' + r.no + ' issued')); go('#/log/' + r.logId); }, function (e) {
          if (e.code !== 'incomplete') throw e;
          put(missing, h('div', { class: 'note bad col tight' }, h('b', {}, L('חסרים פרטי חובה:', 'Mandatory details are missing:')), h('ul', { class: 'plain' }, e.data.missing.map(function (m) { return h('li', {}, m.step === stepNo('execute') ? L(m.text) : h('a', { href: m.step ? '#/visit/' + v.id + '/' + m.step : m.step === 0 ? '#/account' : '#' }, L(m.text))); }))));
          missing.scrollIntoView({ block: 'center' });
        });
    }, 'go block'), h('p', { class: 'small mute' }, L('אחרי ההפקה היומן נעול. אפשר להוסיף לו תיקון עם תאריך.', 'Once issued, the log is locked. A dated correction can be added.')));
}
function productUse(q, v) {
  var opt = null, u = null; v.plan.chemical.forEach(function (c) { if (c.pestId === q.pestId) c.options.forEach(function (o) { if (o.regNo === q.regNo) opt = o; }); });
  if (opt) u = opt.uses.filter(function (y) { return y.mixAmount && y.perLiters; })[0];
  var areas = {}; v.areas.forEach(function (a) { areas[a.id] = [a.name, a.name]; });
  var calc = h('div', {}), draw = function () {
    if (!u) return;
    var per = u.mixAmount / u.perLiters, L1 = u.m2PerLiter && q.areaM2 ? q.areaM2 / u.m2PerLiter : null, n = function (y) { return Number(y.toFixed(2)).toLocaleString(); };
    put(calc, h('div', { class: 'note ok' }, h('b', {}, L('הכנת התמיסה לפי התווית: ', 'Mixing by the label: ')), n(per) + ' ' + u.mixUnit + L(' לכל ליטר מים. ', ' per litre of water. '), L1 ? L('לשטח הזה: ', 'For this area: ') + n(L1) + L(' ליטר תמיסה, ', ' litres of mixture, ') + n(L1 * per) + ' ' + u.mixUnit + L(' תכשיר.', ' of product.') : null));
  }; draw();
  var c = { change: dirty };
  var r = function (k, he, en, hint) { return field(q, k, L(he, en), { req: true, change: dirty, hint: hint, max: 400 }); };
  return h('div', { class: 'card col' }, h('div', { class: 'row between' }, h('h2', {}, opt ? opt.name : q.regNo), h('span', { class: 'tag' }, pestName(q.pestId))),
    opt && !opt.uses.length && h('p', { class: 'note warn' }, L('אין במערכת מינון מאושר לתכשיר הזה. יש להעתיק את המינון מהתווית שעל האריזה.', 'The app has no approved dose for this product. Copy the dose from the label on the package.')),
    u && field(q, 'areaM2', L('שטח ליישום במ"ר', 'Area to treat, m²'), { type: 'number', change: function () { dirty(); draw(); } }), calc,
    h('div', { class: 'grid' }, r('batch', 'מספר אצווה', 'Batch number'), r('concentration', 'ריכוז החומר הפעיל בתכשיר', 'Active concentration in the product'), field(q, 'solution', L('ריכוז בתמיסה', 'Concentration in the mixture'), { change: dirty, hint: L('ריק אם התכשיר מוכן לשימוש', 'Leave empty if ready to use') }), r('dose', 'מינון', 'Dose'), r('amount', 'כמות שנוצלה', 'Amount used'), r('method', 'שיטת יישום וכלי', 'Method and tool')),
    r('reason', 'למה נבחר התכשיר הזה', 'Why this product was chosen'), v.areas.length ? chips(q, 'areas', L('איפה יושם', 'Where it was applied'), areas, { multi: true, change: dirty }) : null);
}
function signPad() {
  var c = h('canvas', { class: 'sign', width: 640, height: 200, role: 'img', 'aria-label': L('שטח לחתימה', 'Signature area') }), x = c.getContext('2d'), down = false, used = 0;
  x.lineWidth = 3.2; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#14211b';
  var at = function (e) { var r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  c.addEventListener('pointerdown', function (e) { down = true; c.setPointerCapture(e.pointerId); var p = at(e); x.beginPath(); x.moveTo(p[0], p[1]); e.preventDefault(); });
  c.addEventListener('pointermove', function (e) { if (!down) return; var p = at(e); x.lineTo(p[0], p[1]); x.stroke(); used++; });
  ['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function () { down = false; }); });
  return { el: h('div', {}, c, btn(L('ניקוי', 'Clear'), function () { x.clearRect(0, 0, c.width, c.height); used = 0; }, 'link')), data: function () { return used > 3 ? c.toDataURL('image/png') : null; } };
}
