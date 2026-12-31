/* Label pictures: preview next to each product, a viewer with zoom, and the administrator's tool that prepares them. */
'use strict';
var THUMBS = null;
/** Previews by registration number. Pictures are an extra: with no connection the product list still opens. */
function labelThumbs(fresh) {
  if (!THUMBS || fresh) THUMBS = api('labels.thumbs').then(function (list) { var m = {}; list.forEach(function (i) { m[i.regNo] = i; }); return (labelThumbs.map = m); }).catch(function (e) { THUMBS = null; if (e.handled) throw e; return (labelThumbs.map = {}); });
  return THUMBS;
}
labelThumbs.map = {};
function labelThumb(p) {
  var i = labelThumbs.map[p.regNo];
  if (!i) return h('span', { class: 'lthumb none' }, L('אין תמונה', 'No picture'));
  return h('button', { type: 'button', class: 'lthumb', 'aria-label': L('הגדלת התווית של ', 'Enlarge the label of ') + p.name, onclick: function () { labelView(p, i); } }, h('img', { src: 'data:image/jpeg;base64,' + i.thumb, alt: '', loading: 'lazy' }));
}
function labelOpen(p) {
  return labelThumbs().then(function (m) { if (m[p.regNo]) labelView(p, m[p.regNo]); else toast(L('עוד אין תמונה לתווית הזאת', 'There is no picture of this label yet')); });
}

/* ---- viewer: wheel, pinch, double tap, drag, buttons and keyboard ---- */
function labelView(p, i) {
  var img = h('img', { alt: L('תווית של ', 'Label of ') + p.name, draggable: 'false' }), msg = h('div', { class: 'lmsg', role: 'status' }), area = h('div', { class: 'larea', tabindex: 0 }, img, msg);
  var page = 0, s = 1, x = 0, y = 0, pts = {}, last = 0, gap = 0, moved = false, cache = {}, no = h('span', { class: 'num ltr' });
  var from = i.source === 'ministry' ? L('מקור: המשרד להגנת הסביבה', 'Source: Ministry of Environmental Protection') : i.source === 'maker' ? L('מקור: אתר היצרן או המשווק, לא מאגר המשרד', 'Source: the maker\'s or supplier\'s site, not the Ministry registry') : L('הועלתה ידנית', 'Uploaded by hand');
  var paint = function () {
    var mx = Math.max(0, (img.clientWidth * s - area.clientWidth) / 2), my = Math.max(0, (img.clientHeight * s - area.clientHeight) / 2);
    x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
    img.style.transform = 'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
  };
  /** Zoom around a point given from the middle of the area, so what is under the finger stays there. */
  var zoom = function (to, px, py) { to = Math.max(1, Math.min(14, to)); px = px || 0; py = py || 0; x = px - (px - x) * to / s; y = py - (py - y) * to / s; s = to; paint(); };
  var at = function (e) { var r = area.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };
  var show = function (n) {
    page = n; s = 1; x = y = 0; paint(); no.textContent = i.pages > 1 ? (n + 1) + ' / ' + i.pages : '';
    prev.disabled = n === 0; next.disabled = n === i.pages - 1; put(msg, h('span', { class: 'spin' }), L(' טוען תווית', ' Loading label'));
    cache[n] = cache[n] || api('labels.page', { regNo: p.regNo, page: n });
    cache[n].then(function (r) { if (page === n) { img.src = 'data:image/jpeg;base64,' + r.data; put(msg); } }, function (e) { delete cache[n]; if (page === n) put(msg, errText(e)); });
  };
  var b = function (t, label, fn) { return h('button', { type: 'button', class: 'btn sm', 'aria-label': label, title: label, onclick: fn }, t); };
  var prev = b('‹', L('העמוד הקודם', 'Previous page'), function () { show(page - 1); }), next = b('›', L('העמוד הבא', 'Next page'), function () { show(page + 1); });
  img.onload = paint;
  area.addEventListener('wheel', function (e) { e.preventDefault(); var c = at(e); zoom(s * Math.exp(-e.deltaY * 0.0018), c[0], c[1]); }, { passive: false });
  area.addEventListener('pointerdown', function (e) { area.setPointerCapture(e.pointerId); pts[e.pointerId] = at(e); gap = 0; if (Object.keys(pts).length === 1) moved = false; });
  area.addEventListener('pointermove', function (e) {
    var o = pts[e.pointerId]; if (!o) return;
    var c = at(e), k = Object.keys(pts); pts[e.pointerId] = c;
    if (Math.abs(c[0] - o[0]) + Math.abs(c[1] - o[1]) > 2) moved = true;
    if (k.length === 1) { x += c[0] - o[0]; y += c[1] - o[1]; paint(); return; }
    var a = pts[k[0]], d = pts[k[1]], g = Math.hypot(a[0] - d[0], a[1] - d[1]); moved = true;
    if (gap) zoom(s * g / gap, (a[0] + d[0]) / 2, (a[1] + d[1]) / 2); gap = g;
  });
  var up = function (e) {
    if (!pts[e.pointerId]) return;
    delete pts[e.pointerId]; gap = 0;
    if (e.type !== 'pointerup' || moved) { last = 0; return; }
    var c = at(e); if (Date.now() - last < 350) { zoom(s > 1.2 ? 1 : 4, c[0], c[1]); last = 0; } else last = Date.now();
  };
  area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
  area.addEventListener('keydown', function (e) {
    var k = e.key, f = { '+': [1.4], '=': [1.4], '-': [1 / 1.4], ArrowLeft: [0, 80, 0], ArrowRight: [0, -80, 0], ArrowUp: [0, 0, 80], ArrowDown: [0, 0, -80] }[k];
    if (!f) return;
    e.preventDefault(); if (f[0]) zoom(s * f[0]); else { x += f[1]; y += f[2]; paint(); }
  });
  var d = h('dialog', { class: 'lview', 'aria-label': p.name }, h('div', { class: 'lbar' }, h('b', { class: 'grow' }, p.name), h('button', { type: 'button', class: 'btn sm', onclick: function () { d.close(); } }, L('סגירה', 'Close'))), area,
    h('div', { class: 'lbar' }, b('+', L('הגדלה', 'Zoom in'), function () { zoom(s * 1.6); }), b('−', L('הקטנה', 'Zoom out'), function () { zoom(s / 1.6); }), b(L('כל התווית', 'Whole label'), L('כל התווית', 'Whole label'), function () { s = 1; x = y = 0; paint(); }), i.pages > 1 && [prev, no, next],
      h('span', { class: 'small grow' }, from + ', ' + when(i.at), i.changed && h('b', {}, L('. התווית במאגר התחלפה מאז', '. The registry label has changed since'))), i.url && h('a', { class: 'btn sm', href: i.url, target: '_blank', rel: 'noopener' }, L('הקובץ המקורי', 'Original file'))));
  d.addEventListener('close', function () { window.removeEventListener('resize', paint); d.remove(); });
  window.addEventListener('resize', paint);
  document.body.appendChild(d); d.showModal(); area.focus(); show(0);
}

/* ---- preparing pictures ---- */
var pdfLib = null;
function pdfReady() {
  pdfLib = pdfLib || import(new URL('vendor/pdfjs/pdf.min.mjs', document.baseURI).href).then(function (m) { m.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', document.baseURI).href; return m; });
  pdfLib.catch(function () { pdfLib = null; });
  return pdfLib;
}
function jpeg(c, q) { return c.toDataURL('image/jpeg', q).split(',')[1]; }
function smaller(src, max, q) {
  var k = Math.min(1, max / Math.max(src.width, src.height)), c = h('canvas'); c.width = Math.max(1, Math.round(src.width * k)); c.height = Math.max(1, Math.round(src.height * k));
  var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); return jpeg(c, q);
}
/** Draw at 200 dots per inch so small print stays readable, within what phones can open. The print intent keeps drawing while the tab is in the background. */
function pdfPages(bytes) {
  return pdfReady().then(function (lib) { return lib.getDocument({ data: bytes, isEvalSupported: false }).promise; }).then(function (doc) {
    var out = { pages: [], thumb: '' }, n = Math.min(doc.numPages, 12);
    var one = function (i) {
      if (i > n) { doc.destroy(); return out; }
      return doc.getPage(i).then(function (pg) {
        var v = pg.getViewport({ scale: 1 }), k = Math.min(200 / 72, 4600 / Math.max(v.width, v.height), Math.sqrt(14e6 / (v.width * v.height)));
        v = pg.getViewport({ scale: Math.max(k, 1600 / Math.max(v.width, v.height)) });
        var c = h('canvas'); c.width = Math.floor(v.width); c.height = Math.floor(v.height);
        return pg.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff', intent: 'print' }).promise.then(function () {
          var j = jpeg(c, 0.82); if (j.length > 5500000) j = jpeg(c, 0.6);
          out.pages.push(j); if (i === 1) out.thumb = smaller(c, 260, 0.7);
          c.width = c.height = 0; pg.cleanup(); return one(i + 1);
        });
      });
    };
    return one(1);
  });
}
function imagePages(file) {
  return createImageBitmap(file).then(function (b) { return { pages: [smaller(b, 3700, 0.84)], thumb: smaller(b, 260, 0.7) }; }, function () { throw { he: 'אי אפשר לקרוא את הקובץ הזה כתמונה', en: 'This file cannot be read as an image' }; });
}
function bytesOf(b64) { var s = atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
function labelPrepare(regNo) {
  return api('admin.labelFile', { regNo: regNo }).then(function (f) { return pdfPages(bytesOf(f.data)).then(function (o) { return api('admin.labelImageSave', { regNo: regNo, url: f.url, pages: o.pages, thumb: o.thumb }); }); });
}
/** A label file the administrator downloaded: the Ministry's site opens in a browser but refuses Google's servers. */
function labelFromFile(p, file) {
  return file.arrayBuffer().then(function (b) { return pdfPages(new Uint8Array(b)); }).then(function (o) { return api('admin.labelImageSave', { regNo: p.regNo, url: p.file.url, pages: o.pages, thumb: o.thumb }); });
}
function fileName(url) { return decodeURIComponent(url.split('/').pop()).toLowerCase(); }
function labelUpload(regNo, file) {
  var made = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name) ? file.arrayBuffer().then(function (b) { return pdfPages(new Uint8Array(b)); }) : imagePages(file);
  return made.then(function (o) { return api('admin.labelImageSave', { regNo: regNo, upload: true, pages: o.pages, thumb: o.thumb }); });
}
function adminImages(el) {
  return api('admin.labelImages').then(function (list) {
    var again = function () { return labelThumbs(true).then(function () { return adminImages(el); }); };
    var need = list.filter(function (p) { return p.file && (!p.image || p.image.changed); }), bare = list.filter(function (p) { return !p.image && !p.file; }), done = list.filter(function (p) { return p.image; }).length;
    var status = h('div', { role: 'status' }), failed = {}, stop = false;
    var row = function (p, note) {
      var i = h('input', { type: 'file', accept: 'application/pdf,image/*', hidden: true, onchange: function () { var f = i.files[0]; i.value = ''; if (!f) return; put(state, h('span', { class: 'spin' })); labelUpload(p.regNo, f).then(function () { toast(L('התמונה נשמרה', 'Picture saved')); return again(); }).catch(function (e) { put(state); if (!e.handled) toast(errText(e), true); }); } }), state = h('span');
      return h('div', {}, h('div', { class: 'grow' }, h('b', {}, p.name), h('div', { class: 'small mute' }, L('רישום ', 'Reg. ') + p.regNo + ' · ' + p.holder), note && h('div', { class: 'small', style: 'color:var(--amber)' }, note)), state, p.file && h('a', { class: 'btn sm', href: p.file.url, target: '_blank', rel: 'noopener' }, L('הקובץ', 'File')), btn(L('העלאת תווית', 'Upload a label'), function () { i.click(); }, 'sm'), i);
    };
    var run = function () {
      var q = need.slice(), n = 0, all = q.length;
      var tell = function () { put(status, h('p', { class: 'row' }, h('span', { class: 'spin' }), n + L(' מתוך ', ' of ') + all + L('. אל תסגרו את הדף', '. Keep this page open'))); };
      var next = function () { var p = q.shift(); if (!p || stop || !el.isConnected) return Promise.resolve(); return labelPrepare(p.regNo).catch(function (e) { if (e && e.handled) { stop = true; return; } failed[p.regNo] = errText(e); }).then(function () { n++; tell(); return next(); }); };
      stop = false; failed = {}; tell();
      return Promise.all([next(), next()]).then(function () { return again(); }).then(function (x) { var k = Object.keys(failed).length; if (k) toast(k + L(' תוויות לא נטענו. אפשר לנסות שוב או להעלות ידנית', ' labels failed. Try again or upload them'), true); return x; });
    };
    var many = h('input', { type: 'file', accept: 'application/pdf', multiple: true, hidden: true, onchange: function () {
      var q = Array.prototype.slice.call(many.files), n = 0, bad = []; many.value = ''; if (!q.length) return;
      var next = function () {
        var f = q.shift(); if (!f) return again().then(function () { toast(n + L(' תוויות נשמרו', ' labels saved') + (bad.length ? L('. לא זוהו: ', '. Not matched: ') + bad.join(', ') : ''), bad.length > 0); });
        put(status, h('p', { class: 'row' }, h('span', { class: 'spin' }), f.name));
        var name = f.name.toLowerCase().replace(/ \(\d+\)(?=\.pdf$)/, ''), p = list.filter(function (x) { return x.file && fileName(x.file.url) === name; })[0];
        return (p ? labelFromFile(p, f).then(function () { n++; }) : Promise.reject()).catch(function () { bad.push(f.name); }).then(next);
      };
      next().catch(function (e) { if (!e.handled) toast(errText(e), true); });
    } });
    put(el, h('p', { class: 'mute' }, L('התמונות נוצרות מקובצי התוויות של המשרד. לתכשירים שאין להם תווית במאגר נלקחה תווית מאתר היצרן, כשנמצאה.', 'Pictures are made from the Ministry\'s label files. Where the registry has no label, the maker\'s own label is used when one was found.')),
      h('div', { class: 'card col' }, h('h2', {}, done + L(' מתוך ', ' of ') + list.length + L(' תכשירים עם תמונת תווית', ' products have a label picture')), need.length ? h('p', {}, need.length + L(' תוויות מחכות להכנה. התהליך נמשך כמה דקות, ואפשר לעצור ולהמשיך.', ' labels are waiting. This takes several minutes, and can be stopped and resumed.')) : h('p', { class: 'note ok' }, L('כל התוויות הידועות מוכנות.', 'All known labels are ready.')),
        h('div', { class: 'row' }, need.length > 0 && btn(L('הכנת התמונות', 'Prepare the pictures'), run, 'go'), need.length > 0 && btn(L('עצירה', 'Stop'), function () { stop = true; }, 'sm'), need.length > 0 && btn(L('בחירת קבצים שהורדתי', 'Choose downloaded files'), function () { many.click(); }, 'sm'), many), need.length > 0 && h('p', { class: 'small mute' }, L('אתר המשרד חוסם הורדה מהשרת. אם ההכנה נכשלת, פותחים את "הקובץ" ליד התכשיר, שומרים במחשב ובוחרים כאן. אפשר כמה קבצים יחד, בלי לשנות את השם.', 'The Ministry site blocks downloads by the server. If preparing fails, open "File" next to the product, save it, and choose it here. Several at once is fine; keep the file names.')), status),
      need.length ? [h('h2', {}, L('מחכות להכנה', 'Waiting')), h('div', { class: 'list' }, need.map(function (p) { return row(p, p.image ? L('התווית התחלפה במאגר', 'The registry label changed') : ''); }))] : null,
      bare.length ? [h('h2', {}, L('לא נמצאה תווית', 'No label found')), h('p', { class: 'small mute' }, L('אפשר לצלם את התווית מהאריזה או להעלות קובץ מהיצרן.', 'Photograph the label on the package, or upload the maker\'s file.')), h('div', { class: 'list' }, bare.map(function (p) { return row(p); }))] : null);
  });
}
