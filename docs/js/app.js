/* Start-up, navigation and the frame around every screen. */
'use strict';
var App = { me: null, home: null };
var appEl = document.getElementById('app'), mainEl = null;
document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'en' ? 'ltr' : 'rtl';

function go(hash) { if (location.hash === hash) route(true); else location.hash = hash; }
var NAV = [['#/', 'home', ['בית', 'Home']], ['#/visits', 'visit', ['ביקורים', 'Visits']], ['#/clients', 'people', ['לקוחות', 'Clients']], ['#/logs', 'log', ['יומנים', 'Logs'], 'treat'], ['#/billing', 'card', ['גבייה', 'Charging'], 'treat'], ['#/registry', 'flask', ['תכשירים', 'Products']], ['#/updates', 'bell', ['עדכונים', 'Updates'], 'wide'], ['#/admin/users', 'gear', ['ניהול', 'Admin'], 'wide admin'], ['#/account', 'user', ['החשבון שלי', 'My account'], 'wide']];
function pilotStrip() { return h('div', { class: 'pilot', role: 'note' }, L('המערכת בשלבי פיילוט עם נתוני דמה', 'Pilot stage, with demo data')); }
function shell() {
  mainEl = h('main', { class: 'main', id: 'main', tabindex: -1, style: 'outline:none' });
  put(appEl, h('div', { class: 'shell' },
    h('div', { class: 'head' }, pilotStrip(), h('header', { class: 'top' }, h('b', {}, L('מערכת המדבירים', 'Pest Control System')), App.me.role === 'admin' && h('button', { type: 'button', onclick: function () { go('#/admin/users'); } }, L('ניהול', 'Admin')), h('button', { type: 'button', onclick: function () { go('#/account'); } }, L('חשבון', 'Account')))),
    isRole('admin') && oldServer() ? h('div', { class: 'demo' }, L('האתר עודכן, השרת עוד לא. הניתוח, ההרשאות, הגבייה ונתוני הדמה ייפתחו אחרי הדבקת קוד השרת החדש ב-Apps Script.', 'The site is updated but the server is not. Analysis, roles, charging and demo data open once the new server code is in Apps Script.')) : DEMO ? h('div', { class: 'demo' }, L('דמו: הנתונים נשמרים רק בדפדפן הזה, ואין זיהוי אוטומטי של תמונות', 'Demo: data stays in this browser only, with no automatic photo identification')) : h('div', { hidden: true }),
    h('nav', { class: 'nav', 'aria-label': L('ניווט ראשי', 'Main') }, NAV.filter(function (n) { return !/admin/.test(n[3] || '') || App.me.role === 'admin'; }).filter(function (n) { return !/treat/.test(n[3] || '') || App.me.role !== 'surveyor'; }).map(function (n) { return h('a', { href: n[0], class: /wide/.test(n[3] || '') ? 'wide' : '', 'data-k': n[1] }, icon(n[1]), L(n[2])); })), mainEl));
}
function route(keepScroll) {
  if (!App.me || App.me.access !== 'ok') { boot(); return; }
  document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); });
  var y = window.scrollY, p = location.hash.replace(/^#\/?/, '').split('/'), k = p[0] || 'home';
  if (V && k !== 'visit') { visitFlush().catch(function () {}); if (V && V.state === 'saved') V = null; }
  var tab = { home: 'home', visits: 'visit', visit: 'visit', clients: 'people', client: 'people', logs: 'log', log: 'log', billing: 'card', registry: 'flask', updates: 'bell', admin: 'gear', account: 'user' }[k];
  document.querySelectorAll('.nav a').forEach(function (a) { var on = a.dataset.k === tab; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  ({ home: homePage, visits: visitsPage, visit: visitPage, clients: clientsPage, client: clientPage, logs: logsPage, log: logPage, billing: billingPage, registry: registryPage, updates: updatesPage, account: accountPage, admin: adminPage }[k] || homePage)(mainEl, p[1], p[2]);
  window.scrollTo(0, keepScroll === true ? y : 0);
}
function boot() {
  if (!DEMO && !token) { App.me = null; loginPage(appEl); return Promise.resolve(); }
  if (!App.me) put(appEl, loading());
  return api('me').then(function (me) {
    App.me = me;
    if (me.access !== 'ok') { gatePage(appEl, me.access); return; }
    shell(); route();
    if (me.role === 'admin') autoSync();
  }).catch(function (e) {
    if (e && e.handled) { if (!token) loginPage(appEl); return; }
    authShell(appEl, h('h1', {}, L('אין חיבור', 'No connection')), h('p', {}, errText(e)), btn(L('ניסיון חוזר', 'Retry'), boot, 'go'));
  });
}
/** When the server could not refresh the registry for a day, an administrator's browser does it quietly. */
function autoSync() {
  api('admin.status').then(function (s) {
    if (s.registry.full && s.registry.at > Date.now() - 864e5) return null;
    return registryFromBrowser().then(function () { App.home = null; if (/^#?\/?$/.test(location.hash) || /registry|admin\/monitor/.test(location.hash)) route(true); });
  }).catch(function () {});
}
window.addEventListener('hashchange', function () { if (App.me) route(); });
window.addEventListener('beforeunload', function (e) { if (V && (V.state === 'dirty' || V.state === 'saving')) e.preventDefault(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
boot();
