/* Sign-in: a one-time code to the email, then a session token. No passwords are stored. */

function authRequest_(p) {
  var email = str_(p.email, 200).toLowerCase();
  if (!/^[a-z0-9][a-z0-9._%+\-]*@[a-z0-9.\-]+\.[a-z]{2,}$/.test(email)) fail_('bad_email', 'כתובת הדוא"ל לא תקינה', 'Invalid email address');
  return withLock_(function () {
    var cache = CacheService.getScriptCache(), key = sha_(email);
    var sent = Number(cache.get('rate' + key) || 0);
    var dayKey = 'day' + dateHe_(Date.now()), today = Number(cache.get(dayKey) || 0);
    if (sent >= 5) fail_('rate', 'נשלחו יותר מדי קודים. נסו שוב בעוד שעה', 'Too many codes were sent. Try again in an hour');
    // keep some of the daily mail quota for the administrator, who must always be able to sign in
    if (today >= CONFIG.DAILY_CODE_LIMIT && email !== adminEmail_()) fail_('rate', 'מכסת הקודים היומית נוצלה. נסו שוב מחר', 'The daily code quota is used up. Try again tomorrow');
    var code = code6_();
    cache.put('otp' + key, JSON.stringify({ h: sha_(code + key), n: 0 }), 600);
    cache.put('rate' + key, String(sent + 1), 3600);
    cache.put(dayKey, String(today + 1), 21600);
    mail_(email, 'קוד הכניסה שלך: ' + code, '<p>קוד הכניסה למערכת המדבירים:</p><p style="font-size:30px;letter-spacing:6px"><b>' + code + '</b></p><p>הקוד בתוקף ל-10 דקות. אם לא ביקשת אותו, אפשר להתעלם מההודעה.</p>');
    return { sent: true };
  });
}

function authVerify_(p) {
  var email = str_(p.email, 200).toLowerCase(), key = sha_(email);
  return withLock_(function () {
    var cache = CacheService.getScriptCache(), raw = cache.get('otp' + key);
    var bad = function () { fail_('bad_code', 'הקוד שגוי או שפג תוקפו', 'The code is wrong or has expired'); };
    if (!raw) bad();
    var otp = JSON.parse(raw);
    if (otp.n >= 5) { cache.remove('otp' + key); bad(); }
    if (otp.h !== sha_(digits_(p.code) + key)) {
      otp.n++; cache.put('otp' + key, JSON.stringify(otp), 600); bad();
    }
    cache.remove('otp' + key);
    var user = userByEmail_(email);
    if (!user) {
      var admin = email === adminEmail_();
      user = dbPut('Users', {
        id: newId_('u'), email: email, role: admin ? 'admin' : 'operator', status: admin ? 'active' : 'new', profile: {},
        subscription: { plan: 'trial', status: 'trialing', until: null }, created: Date.now()
      }, sha_(email));
    }
    return { token: sessionCreate_(user.id), user: userView_(user) };
  });
}
function sessionCreate_(userId) {
  var now = Date.now();
  meta_('Sessions').filter(function (m) { return m.updated < now - days_(CONFIG.SESSION_DAYS); })
    .reverse().slice(0, 20).forEach(function (m) { sheet_('Sessions').deleteRow(m.row); });
  var token = secret_();
  dbPut('Sessions', { id: sha_(token) }, userId);
  return token;
}
function userByEmail_(email) { return dbFind('Users', { owner: sha_(email) })[0] || null; }

function userFromToken_(token) {
  var m = token ? dbMeta('Sessions', sha_(String(token))) : null;
  if (!m || m.updated < Date.now() - days_(CONFIG.SESSION_DAYS)) fail_('auth', 'יש להתחבר מחדש', 'Please sign in again');
  var u = dbGet('Users', m.owner);
  if (!u) fail_('auth', 'יש להתחבר מחדש', 'Please sign in again');
  return u;
}
function userView_(u) {
  return {
    id: u.id, email: u.email, role: u.role, status: u.status, profile: u.profile, subscription: u.subscription,
    access: accessOf_(u), verification: u.verification ? { result: u.verification.result, at: u.verification.at } : null
  };
}
/** Who may use the app: an approved licence that is still valid, and (later) a paid subscription. */
function accessOf_(u) {
  if (u.role === 'admin') return 'ok';
  if (u.status !== 'active') return u.status;
  var exp = u.role === 'surveyor' ? Infinity : dayEnd_(u.profile.licenseExpires);
  if (!exp || exp < Date.now()) return 'license_expired';
  if (prop_('SUBSCRIPTION_ENFORCED', 'false') === 'true' && !subscriptionValid_(u)) return 'payment';
  return 'ok';
}
function subscriptionValid_(u) {
  var s = u.subscription || {};
  return (s.status === 'active' || s.status === 'trialing') && Number(s.until) > Date.now();
}
/** Entry point for the payment phase: a verified provider webhook calls this after a charge. */
function subscriptionActivate_(userId, plan, providerRef) {
  var u = dbGet('Users', userId);
  if (!u || !PLANS[plan]) throw new Error('bad subscription');
  u.subscription = { plan: plan, status: 'active', until: Date.now() + days_(31 * PLANS[plan].months), ref: providerRef || null };
  return dbPut('Users', u);
}

/** Reads and checks account details. A surveyor needs no licence; an administrator may leave it empty. */
function profileClean_(x, role) {
  x = x || {};
  var prof = {
    name: str_(x.name, 80), phone: str_(x.phone, 30), address: str_(x.address, 200), business: str_(x.business, 120),
    licenseNo: digits_(x.licenseNo).slice(0, 12), licenseType: LICENSES[x.licenseType] ? x.licenseType : '', licenseExpires: str_(x.licenseExpires, 10)
  };
  if (!prof.name || digits_(prof.phone).length < 9 || !prof.address) fail_('missing', 'יש למלא שם, טלפון וכתובת', 'Name, phone and address are required');
  if (role === 'surveyor') { prof.licenseNo = prof.licenseType = prof.licenseExpires = ''; }
  else if (role !== 'admin' || prof.licenseNo) {
    if (!prof.licenseNo || !prof.licenseType || !dayEnd_(prof.licenseExpires)) fail_('missing', 'יש למלא מספר, סוג ותוקף רישיון', 'Licence number, type and expiry are required');
    if (dayEnd_(prof.licenseExpires) < Date.now()) fail_('expired', 'תוקף הרישיון פג', 'The licence has expired');
  }
  return prof;
}
function profileSave_(u, p) {
  // an active account keeps its role; before approval the applicant says which one they need
  var role = u.role === 'admin' || u.status === 'active' || u.status === 'blocked' ? u.role : (p.profile || {}).role === 'surveyor' ? 'surveyor' : 'operator';
  var prof = profileClean_(p.profile, role), old = u.profile || {};
  var identityChanged = ['name', 'licenseNo', 'licenseType', 'licenseExpires'].some(function (k) { return (old[k] || '') !== prof[k]; });
  var needsReview = u.role !== 'admin' && (u.status !== 'active' || identityChanged) && u.status !== 'blocked';
  var check = !needsReview ? null : role === 'surveyor' ? { result: 'none', at: Date.now(), textHe: 'סוקר, לא נדרש רישיון', textEn: 'Surveyor, no licence needed' } : licenseLookup_(prof);
  var saved = withLock_(function () {
    var cur = dbGet('Users', u.id);
    cur.profile = prof;
    if (needsReview) { cur.status = 'pending'; cur.role = role; cur.verification = check; }
    return dbPut('Users', cur);
  });
  if (needsReview) tryMail_(adminEmail_(), ROLES[role][0] + ' ממתין לאישור: ' + prof.name,
    '<p>' + esc_(prof.name) + (prof.licenseNo ? ', רישיון ' + esc_(prof.licenseNo) : '') + '</p><p>בדיקה מול מאגר המשרד: ' + esc_(check.textHe) + '</p>' + appLink_('#/admin/users'));
  return userView_(saved);
}
function appLink_(hash) { var u = prop_('APP_URL', ''); return u ? '<p><a href="' + esc_(u + (hash || '')) + '">מעבר למערכת</a></p>' : ''; }

/* ---- check against the Ministry's open list of licensed pest controllers ---- */
function normName_(s) { return str_(s).replace(/["'׳״\-.]/g, ' ').replace(/\s+/g, ' ').trim(); }
/** Pure comparison, also used on rows the administrator's browser fetched. */
function licenseCompare_(prof, rows, now) {
  var hits = rows.filter(function (r) { return digits_(r.LicenseNumber) === prof.licenseNo; });
  if (!hits.length) return { result: 'mismatch', at: now, textHe: 'מספר הרישיון לא נמצא במאגר', textEn: 'Licence number not found in the registry' };
  var name = normName_(prof.name), best = null;
  hits.forEach(function (r) {
    var last = normName_(r.LastName), first = normName_(r.FirstName), issues = [];
    if (!(last && first && name.indexOf(last) >= 0 && name.indexOf(first) >= 0)) issues.push(['השם לא תואם', 'name differs']);
    var exp = dayEnd_(r.PermitExpirationDate);
    if (!exp || exp < now) issues.push(['פג תוקף במאגר', 'expired in the registry']);
    if (str_(r.Cancel_date)) issues.push(['הרישיון בוטל', 'licence cancelled']);
    var ss = dayEnd_(r.suspension_start_date), se = dayEnd_(r.suspension_end_date);
    if (ss && ss - days_(1) < now && (!se || se > now)) issues.push(['הרישיון מושעה', 'licence suspended']);
    var phone = digits_(r.Telephone).slice(-7);
    var phoneOk = phone.length === 7 && digits_(prof.phone).slice(-7) === phone;
    var rec = { issues: issues, phoneOk: phoneOk, row: { name: first + ' ' + last, city: str_(r.settlement), phone: str_(r.Telephone), type: str_(r.LicenseType), expires: str_(r.PermitExpirationDate) } };
    if (!best || issues.length < best.issues.length) best = rec;
  });
  var phoneHe = best.phoneOk ? 'הטלפון תואם' : 'הטלפון שונה מהרשום במאגר', phoneEn = best.phoneOk ? 'phone matches' : 'phone differs from the registry';
  return {
    result: best.issues.length ? 'mismatch' : 'match', at: now, phoneOk: best.phoneOk, official: best.row,
    textHe: (best.issues.length ? best.issues.map(function (i) { return i[0]; }).join(', ') : 'הרישיון נמצא ובתוקף') + '. ' + phoneHe,
    textEn: (best.issues.length ? best.issues.map(function (i) { return i[1]; }).join(', ') : 'Licence found and valid') + '. ' + phoneEn
  };
}
function licenseLookup_(prof) {
  try {
    // free-text query, then an exact comparison in code: the field's type in the API is not guaranteed
    var url = CONFIG.CKAN + '?resource_id=' + CONFIG.LICENSED_RESOURCE + '&limit=100&q=' + encodeURIComponent(prof.licenseNo);
    var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode());
    return licenseCompare_(prof, JSON.parse(res.getContentText()).result.records, Date.now());
  } catch (e) {
    return { result: 'unavailable', at: Date.now(), textHe: 'המאגר לא היה זמין לשרת, נדרשת בדיקה ידנית', textEn: 'The registry was unreachable from the server, check manually' };
  }
}
/** Daily: an approved operator whose licence lapsed, was cancelled or suspended loses access. */
function recheckLicenses_() {
  dbFind('Users').filter(function (u) { return u.role === 'operator' && u.status === 'active' && !isDemo_(u.id); }).slice(0, 200).forEach(function (u) {
    var c = licenseLookup_(u.profile);
    if (c.result === 'unavailable') return;
    var lost = c.result === 'mismatch' && /תוקף|בוטל|מושעה/.test(c.textHe);
    withLock_(function () {
      var cur = dbGet('Users', u.id);
      cur.verification = c;
      if (lost) cur.status = 'pending';
      dbPut('Users', cur);
    });
    if (lost) tryMail_(adminEmail_(), 'רישיון שדורש בדיקה: ' + u.profile.name, '<p>' + esc_(c.textHe) + '</p>' + appLink_('#/admin/users'));
  });
}
