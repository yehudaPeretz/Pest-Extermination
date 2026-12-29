/* In-memory stand-ins for the Google services, so the same server code runs in the demo and in the tests. */
(function (g) {
  'use strict';
  var state = { props: {}, sheets: {}, files: {}, mails: [], cache: {} }, n = 1;
  function sha256(bytes) {
    var K = sha256.K, H, i;
    if (!K) {
      K = sha256.K = []; sha256.H = [];
      var isP = function (x) { for (var d = 2; d * d <= x; d++) if (x % d === 0) return false; return true; };
      for (var c = 2; K.length < 64; c++) if (isP(c)) { if (sha256.H.length < 8) sha256.H.push((Math.pow(c, 1 / 2) % 1 * 4294967296) | 0); K.push((Math.pow(c, 1 / 3) % 1 * 4294967296) | 0); }
    }
    H = sha256.H.slice();
    var m = Array.from(bytes), len = m.length * 8;
    m.push(128); while (m.length % 64 !== 56) m.push(0);
    for (i = 7; i >= 0; i--) m.push(Math.floor(len / Math.pow(2, i * 8)) & 255);
    var r = function (x, k) { return (x >>> k) | (x << (32 - k)); };
    for (var o = 0; o < m.length; o += 64) {
      var w = [], s = H.slice();
      for (i = 0; i < 64; i++) {
        if (i < 16) w[i] = (m[o + i * 4] << 24) | (m[o + i * 4 + 1] << 16) | (m[o + i * 4 + 2] << 8) | m[o + i * 4 + 3];
        else { var a = w[i - 15], b = w[i - 2]; w[i] = (w[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7] + (r(b, 17) ^ r(b, 19) ^ (b >>> 10))) | 0; }
        var t1 = (s[7] + (r(s[4], 6) ^ r(s[4], 11) ^ r(s[4], 25)) + ((s[4] & s[5]) ^ (~s[4] & s[6])) + K[i] + w[i]) | 0;
        var t2 = ((r(s[0], 2) ^ r(s[0], 13) ^ r(s[0], 22)) + ((s[0] & s[1]) ^ (s[0] & s[2]) ^ (s[1] & s[2]))) | 0;
        s = [(t1 + t2) | 0, s[0], s[1], s[2], (s[3] + t1) | 0, s[4], s[5], s[6]];
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + s[i]) | 0;
    }
    var out = [];
    H.forEach(function (x) { for (var k = 24; k >= 0; k -= 8) out.push(((x >>> k) & 255) << 24 >> 24); });
    return out;
  }
  function sheet(name) {
    var rows = state.sheets[name];
    return {
      getLastRow: function () { return rows.length; },
      getRange: function (r, c, nr, nc) {
        nr = nr || 1; nc = nc || 1;
        return {
          getValues: function () { var o = []; for (var i = 0; i < nr; i++) o.push((rows[r - 1 + i] || []).slice(c - 1, c - 1 + nc)); return o; },
          setValues: function (v) {
            if (v.length !== nr || v[0].length !== nc) throw new Error('range size mismatch');
            v.forEach(function (row, i) {
              rows[r - 1 + i] = rows[r - 1 + i] || [];
              row.forEach(function (x, k) {
                if (typeof x === 'string' && x.length > 50000) throw new Error('cell over 50000 characters');
                if (typeof x === 'string' && /^[=+]/.test(x)) throw new Error('would become a formula');
                rows[r - 1 + i][c - 1 + k] = x;
              });
            });
          }
        };
      },
      deleteRow: function (r) { rows.splice(r - 1, 1); }, deleteRows: function (r, k) { rows.splice(r - 1, k); }
    };
  }
  var book = {
    getId: function () { return 'db'; },
    getSheetByName: function (k) { return state.sheets[k] ? sheet(k) : null; },
    insertSheet: function (k) { state.sheets[k] = []; return sheet(k); }
  };
  function toB64(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i] & 255); return btoa(s); }
  function blob(bytes, mime, name) { return { getBytes: function () { return bytes; }, mime: mime, name: name }; }
  function file(id) { return { getId: function () { return id; }, getBlob: function () { var f = state.files[id]; return blob(g.Utilities.base64Decode(f.b64), f.mime, f.name); }, setTrashed: function () { delete state.files[id]; } }; }
  var uuid = function () { return (g.crypto || globalThis.crypto).randomUUID(); };

  g.SpreadsheetApp = { create: function () { return book; }, openById: function () { return book; }, flush: function () {} };
  g.DriveApp = {
    createFolder: function () { return { getId: function () { return 'files'; } }; },
    getFolderById: function () { return { createFile: function (b) { var id = 'file' + Date.now() + '_' + n++; state.files[id] = { b64: toB64(b.getBytes()), mime: b.mime, name: b.name }; return file(id); } }; },
    getFileById: file
  };
  g.PropertiesService = { getScriptProperties: function () { return { getProperty: function (k) { return k in state.props ? state.props[k] : null; }, setProperty: function (k, v) { state.props[k] = String(v); } }; } };
  g.CacheService = { getScriptCache: function () { return {
    get: function (k) { var e = state.cache[k]; return e && e.t > Date.now() ? e.v : null; }, put: function (k, v, s) { state.cache[k] = { v: v, t: Date.now() + s * 1000 }; }, remove: function (k) { delete state.cache[k]; }
  }; } };
  var locked = false;
  g.LockService = { getScriptLock: function () { return { tryLock: function () { if (locked) throw new Error('nested lock'); locked = true; return true; }, releaseLock: function () { locked = false; } }; } };
  g.Utilities = {
    DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
    computeDigest: function (a, text) { return sha256(new TextEncoder().encode(text)); },
    getUuid: uuid, base64Encode: toB64,
    base64Decode: function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); },
    newBlob: blob,
    formatDate: function (d, tz, f) {
      var p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      return f.replace('dd', p.day).replace('MM', p.month).replace('yyyy', p.year).replace('HH', p.hour).replace('mm', p.minute);
    }
  };
  g.MailApp = { sendEmail: function (m) { state.mails.push(m); }, getRemainingDailyQuota: function () { return 100; } };
  g.Session = { getEffectiveUser: function () { return { getEmail: function () { return 'admin@example.com'; } }; } };
  g.UrlFetchApp = { fetch: function () { throw new Error('no network in the demo'); }, fetchAll: function () { throw new Error('no network in the demo'); } };
  var trig = { timeBased: function () { return trig; }, everyDays: function () { return trig; }, atHour: function () { return trig; }, everyHours: function () { return trig; }, onWeekDay: function () { return trig; }, create: function () {} };
  g.ScriptApp = { getProjectTriggers: function () { return []; }, deleteTrigger: function () {}, newTrigger: function () { return trig; }, WeekDay: { SUNDAY: 0 } };
  g.ContentService = { MimeType: { JSON: 1 }, createTextOutput: function (t) { return { text: t, setMimeType: function () { return this; } }; } };
  g.GasShim = { state: state, load: function (s) { Object.keys(state).forEach(function (k) { state[k] = s[k] || state[k]; }); } };
})(typeof window !== 'undefined' ? window : globalThis);
