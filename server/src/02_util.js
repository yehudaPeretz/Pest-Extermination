/** An error whose code and text are safe to show to the user. */
function AppError(code, he, en, data) {
  this.name = 'AppError'; this.code = code; this.message = he; this.he = he; this.en = en || he; this.data = data || null;
}
AppError.prototype = Object.create(Error.prototype);
function fail_(code, he, en, data) { throw new AppError(code, he, en, data); }

function hex_(bytes) {
  return bytes.map(function (b) { return ((b + 256) % 256).toString(16).padStart(2, '0'); }).join('');
}
function sha_(text) { // the h_ prefix stops Sheets from reading a digest as a number
  return 'h_' + hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8));
}
function newId_(prefix) { return prefix + '_' + Utilities.getUuid().replace(/-/g, ''); }
function secret_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function code6_() { // getUuid is a secure random source, Math.random is not
  var h = sha_(secret_()).slice(2, 14);
  return String(parseInt(h, 16) % 1000000).padStart(6, '0');
}
function str_(v, max) { return v === null || v === undefined ? '' : String(v).trim().slice(0, max || 300); }
function esc_(v) {
  return str_(v, 100000).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) fail_('busy', 'המערכת עמוסה כרגע, נסו שוב', 'The system is busy, try again');
  try { return fn(); } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}
/** DD/MM/YYYY or ISO date -> ms at the end of that day (UTC); null when unreadable. */
function dayEnd_(s) {
  var t = str_(s), m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/), y, mo, d;
  if (m) { y = +m[3]; mo = +m[2]; d = +m[1]; }
  else { m = t.match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return null; y = +m[1]; mo = +m[2]; d = +m[3]; }
  return Date.UTC(y, mo - 1, d, 23, 59, 59);
}
function dateHe_(ms) { return ms ? Utilities.formatDate(new Date(ms), 'Asia/Jerusalem', 'dd/MM/yyyy') : ''; }
function dateTimeHe_(ms) { return ms ? Utilities.formatDate(new Date(ms), 'Asia/Jerusalem', 'dd/MM/yyyy HH:mm') : ''; }
function days_(n) { return n * 86400000; }
function digits_(s) { return str_(s).replace(/\D/g, ''); }
function mail_(to, subject, html, extra) {
  var msg = { to: to, subject: subject, htmlBody: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">' + html + '</div>', name: 'מערכת המדבירים' };
  Object.keys(extra || {}).forEach(function (k) { msg[k] = extra[k]; });
  MailApp.sendEmail(msg);
}
/** For notices that must not stop the action when the daily mail quota is used up. */
function tryMail_(to, subject, html) { try { mail_(to, subject, html); return true; } catch (e) { console.error('mail failed: ' + e); return false; } }
