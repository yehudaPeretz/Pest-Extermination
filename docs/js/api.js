/* Talks to the server. With no server address the same server code runs inside the browser (demo). */
'use strict';
var DEMO = !window.CONFIG.API_URL;
var token = store.get('token');

function api(action, params) {
  var req = { action: action, params: params || {}, token: token };
  return (DEMO ? demoCall(req) : netCall(req)).then(function (r) {
    if (r.ok) return r.data;
    if (r.error.code === 'auth') { token = null; store.del('token'); r.error.handled = true; go('#/login'); }
    if (r.error.code === 'access') { r.error.handled = true; boot(); }
    throw r.error;
  });
}
function netCall(req) {
  // a text/plain body avoids a CORS preflight, which Apps Script cannot answer
  return fetch(window.CONFIG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow' })
    .then(function (r) { return r.json(); })
    .catch(function () { throw { code: 'offline', he: 'אין חיבור לשרת. בדקו קליטה ונסו שוב', en: 'No connection to the server. Check reception and try again' }; });
}

/* ---- demo ---- */
var demoReady = null;
function script(src) { return new Promise(function (ok, no) { var s = h('script', { src: src, onload: ok, onerror: no }); document.head.appendChild(s); }); }
function idb(mode, value) {
  return new Promise(function (ok) {
    var r; try { r = indexedDB.open('pest-demo', 1); } catch (e) { ok(null); return; }
    r.onupgradeneeded = function () { r.result.createObjectStore('s'); };
    r.onerror = function () { ok(null); };
    r.onsuccess = function () { var s = r.result.transaction('s', mode).objectStore('s'), q = mode === 'readonly' ? s.get('state') : s.put(value, 'state'); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ok(null); }; };
  });
}
function demoStart() {
  demoReady = demoReady || (window.GasShim ? Promise.resolve() : script('demo/shim.js').then(function () { return script('demo/server.js'); }).then(function () { return script('demo/seed.js'); }))
    .then(function () { return idb('readonly'); })
    .then(function (saved) { if (saved && saved.v === window.DEMO_VERSION) { window.GasShim.load(saved.state); } else { token = window.demoSeed(); store.set('token', token); } });
  return demoReady;
}
function demoCall(req) {
  return demoStart().then(function () {
    var run = function () { return JSON.parse(JSON.stringify(window.handle(req))); }, r = run();
    if (!r.ok && r.error.code === 'auth') { // the demo has one account and no sign-in
      req.token = token = window.withLock_(function () { return window.sessionCreate_('u_demo'); });
      store.set('token', token); r = run();
    }
    return idb('readwrite', { v: window.DEMO_VERSION, state: JSON.parse(JSON.stringify(window.GasShim.state)) }).then(function () { return r; });
  });
}

/* ---- the Ministry's open data, read straight from this browser ---- */
function openData(resource, query) {
  return fetch(META.ckan + '?resource_id=' + resource + '&limit=1000' + (query ? '&q=' + encodeURIComponent(query) : '')).then(function (r) { return r.json(); }).then(function (r) { return r.result.records; })
    .catch(function () { throw { he: 'גם הדפדפן לא הצליח להגיע ל-data.gov.il', en: 'The browser could not reach data.gov.il either' }; });
}
function registryFromBrowser() { return openData(META.registryResource).then(function (rows) { return api('admin.registryImport', { records: rows }); }); }

/* ---- photos: shrink before upload ---- */
function shrink(file) {
  return createImageBitmap(file).then(function (img) {
    var draw = function (max, q) {
      var k = Math.min(1, max / Math.max(img.width, img.height)), c = h('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', q).split(',')[1];
    };
    return { data: draw(1800, 0.84), thumb: draw(240, 0.65) };
  }, function () { throw { he: 'אי אפשר לקרוא את הקובץ הזה כתמונה', en: 'This file cannot be read as an image' }; });
}
