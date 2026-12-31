/* Small helpers shared by all screens. Text always goes in as text nodes, never as HTML. */
'use strict';
var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return store.mem[k] || null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { store.mem[k] = v; } }, del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* storage is off */ } delete store.mem[k]; }, mem: {} };
var LANG = store.get('lang') === 'en' ? 'en' : 'he';
/** L('עברית', 'English') or L(['עברית', 'English']) */
function L(he, en) { if (Array.isArray(he)) { en = he[1]; he = he[0]; } return LANG === 'en' ? en || he : he; }

function h(tag, props) {
  var el = document.createElement(tag), i;
  props = props || {};
  Object.keys(props).forEach(function (k) {
    var v = props[k];
    if (v === null || v === undefined || v === false) return;
    if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'srcdoc') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  });
  for (i = 2; i < arguments.length; i++) add(el, arguments[i]);
  return el;
}
function add(el, c) {
  if (c === null || c === undefined || c === false) return;
  if (Array.isArray(c)) c.forEach(function (x) { add(el, x); });
  else el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
}
function put(el) { el.textContent = ''; for (var i = 1; i < arguments.length; i++) add(el, arguments[i]); return el; }

var ICONS = {
  home: 'M4 11l8-7 8 7v9h-6v-6h-4v6H4z', visit: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M8 12h8M8 16h5', people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-4 2.500-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 010 6.500M17.500 14.500c2.200.8 3.500 2.700 3.500 5.500',
  log: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5', flask: 'M9 3h6M10 3v6l-5 10a1.500 1.500 0 001.400 2h11.200a1.500 1.500 0 001.400-2l-5-10V3M7.500 15h9', bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
  card: 'M3 6h18v12H3zM3 10h18M6.500 15h4', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4.500 3-7 8-7s8 2.500 8 7', camera: 'M4 8h4l2-3h4l2 3h4v12H4zM12 17a3.500 3.500 0 100-7 3.500 3.500 0 000 7z', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9.500h.01', plus: 'M12 5v14M5 12h14', more: 'M5 12h.01M12 12h.01M19 12h.01'
};
function icon(name) {
  var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', name === 'more' ? '3.500' : '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', ICONS[name]); s.appendChild(p); return s;
}

function toast(text, bad) {
  document.querySelectorAll('.toast').forEach(function (t) { t.remove(); });
  var t = h('div', { class: 'toast' + (bad ? ' bad' : ''), role: bad ? 'alert' : 'status' }, text);
  // an open dialog covers the page, so the message has to be inside it
  var open = document.querySelectorAll('dialog[open]');
  (open[open.length - 1] || document.body).appendChild(t);
  setTimeout(function () { t.remove(); }, bad ? 7000 : 3500);
}
function errText(e) { return e && e.he ? L(e.he, e.en) : L('אירעה שגיאה. נסו שוב', 'Something went wrong. Try again'); }
/** A button that shows progress, blocks double taps and reports failures. */
function btn(label, fn, cls, ic) {
  var b = h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: function () {
    var r = fn();
    if (!r || !r.then) return;
    var spin = h('span', { class: 'spin' });
    b.disabled = true; b.prepend(spin);
    r.catch(function (e) { if (!e || !e.handled) toast(errText(e), true); }).then(function () { b.disabled = false; spin.remove(); });
  } }, ic && icon(ic), label);
  return b;
}
function field(o, k, label, opt) {
  opt = opt || {};
  var changed = function (v) { o[k] = v; if (opt.change) opt.change(v); }, el, val = o[k] === null || o[k] === undefined ? '' : o[k];
  if (opt.options) {
    el = h('select', { 'aria-label': label, onchange: function () { changed(el.value); } }, h('option', { value: '' }, L('בחירה', 'Choose')), Object.keys(opt.options).map(function (v) { return h('option', { value: v }, L(opt.options[v])); }));
    el.value = val;
  } else if (opt.area) el = h('textarea', { value: val, maxlength: opt.max || 1000, oninput: function () { changed(el.value); } });
  else el = h('input', { type: opt.type || 'text', value: val, inputmode: opt.mode, autocomplete: opt.auto, maxlength: opt.max || 250, dir: opt.dir, min: opt.type === 'number' ? 0 : null, step: opt.type === 'number' ? 'any' : null, placeholder: opt.placeholder,
    oninput: function () { changed(opt.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value); } });
  return h('label', { class: 'f' }, h('span', {}, label, opt.req && h('i', {}, ' *')), el, opt.hint && h('small', {}, opt.hint));
}
/** Chips: one choice, or several when multi is on. */
function chips(o, k, label, options, opt) {
  opt = opt || {};
  var box = h('div', { class: 'chips', role: 'group', 'aria-label': label });
  var on = function (v) { return opt.multi ? (o[k] || []).indexOf(v) >= 0 : o[k] === v; };
  Object.keys(options).forEach(function (v) {
    var b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on(v)), onclick: function () {
      if (opt.multi) { var a = (o[k] || []).slice(), i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); o[k] = a; } else o[k] = o[k] === v ? '' : v;
      Array.prototype.forEach.call(box.children, function (c) { c.setAttribute('aria-pressed', String(on(c.dataset.v))); });
      if (opt.change) opt.change(o[k]);
    } }, L(options[v]));
    b.dataset.v = v; box.appendChild(b);
  });
  return h('div', { class: 'f' }, h('span', {}, label, opt.req && h('i', {}, ' *')), box);
}
function check(o, k, label, change) {
  var i = h('input', { type: 'checkbox', checked: !!o[k], onchange: function () { o[k] = i.checked; if (change) change(i.checked); } });
  return h('label', { class: 'row', style: 'flex-wrap:nowrap;min-height:44px' }, i, h('span', {}, label));
}
function modal(title, build) {
  var body = h('div', { class: 'col' }), d = h('dialog', { 'aria-label': title }, h('div', { class: 'col' }, h('div', { class: 'row between' }, h('h2', {}, title), h('button', { type: 'button', class: 'btn sm', onclick: function () { d.close(); } }, L('סגירה', 'Close'))), body));
  var close = function () { d.close(); };
  d.addEventListener('close', function () { var t = d.querySelector('.toast'); if (t) document.body.appendChild(t); d.remove(); });
  document.body.appendChild(d); add(body, build(close, body)); d.showModal();
  return close;
}
function confirmBox(title, text, yes, fn) {
  modal(title, function (close) { return [h('p', {}, text), h('div', { class: 'row' }, btn(yes, function () { return Promise.resolve(fn()).then(close); }, 'go'), btn(L('ביטול', 'Cancel'), close))]; });
}
function when(ms, time) { return ms ? new Date(ms).toLocaleString(LANG === 'en' ? 'en-GB' : 'he-IL', time ? { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''; }
function pestName(id) { return META.pests[id] ? L(META.pests[id].name) : L('לא זוהה', 'Not identified'); }
function pestOptions(unknown) { var o = {}; Object.keys(META.pests).forEach(function (k) { o[k] = META.pests[k].name; }); if (unknown) o.unknown = ['לא זוהה', 'Not identified']; return o; }
function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function empty(text, action) { return h('div', { class: 'empty col' }, h('p', {}, text), action && h('div', {}, action)); }
function loading() { return h('div', { class: 'empty' }, h('span', { class: 'spin' })); }
