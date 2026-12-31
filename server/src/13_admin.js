/* Administrator actions. main.js checks the role before any of these runs. */
function adminUsers_() {
  return dbFind('Users').map(function (u) { var v = userView_(u); v.verification = u.verification || null; v.created = u.created; v.lastLogNo = u.lastLogNo || 0; return v; }).sort(function (a, b) { return b.created - a.created; });
}
function adminUserSet_(p) {
  var status = pick_(['active', 'pending', 'rejected', 'blocked'], p.status);
  if (!status) fail_('bad', 'מצב לא מוכר', 'Unknown status');
  var u = withLock_(function () {
    var x = dbGet('Users', p.id);
    if (!x || x.email === adminEmail_()) fail_('bad', 'אי אפשר לשנות את המשתמש הזה', 'This user cannot be changed');
    if (status === 'active' && x.role === 'operator' && !(x.profile || {}).licenseNo) fail_('bad', 'למשתמש אין פרטי רישיון', 'The user has no licence details');
    x.status = status;
    if (status === 'active' && !x.subscription.until) x.subscription.until = Date.now() + days_(CONFIG.TRIAL_DAYS);
    return dbPut('Users', x);
  });
  if (status === 'active' && !isDemo_(u.id)) tryMail_(u.email, 'החשבון שלך אושר', '<p>שלום ' + esc_(u.profile.name) + ', החשבון אושר ואפשר להתחיל לעבוד.</p>' + appLink_());
  return adminUsers_();
}
/** Role and details of any user. The account that runs the server always stays an administrator. */
function adminUserSave_(u, p) {
  var role = own_(ROLES, String(p.role || '')) ? p.role : '';
  if (!role) fail_('bad', 'רמת הרשאה לא מוכרת', 'Unknown role');
  withLock_(function () {
    var x = dbGet('Users', p.id);
    if (!x) fail_('bad', 'משתמש לא נמצא', 'User not found');
    if (role !== 'admin' && (x.email === adminEmail_() || x.id === u.id)) fail_('bad', 'אי אפשר להוריד הרשאת Admin מהחשבון הזה', 'Admin access cannot be removed from this account');
    x.profile = profileClean_(p.profile, role);
    x.role = role;
    if (role === 'admin') x.status = 'active';
    dbPut('Users', x);
  });
  return adminUsers_();
}
/** Rows the administrator's own browser read from data.gov.il when the server could not. */
function adminUserVerify_(p) {
  var x = dbGet('Users', p.id);
  if (!x) fail_('bad', 'משתמש לא נמצא', 'User not found');
  var c = Array.isArray(p.rows) ? licenseCompare_(x.profile, p.rows, Date.now()) : licenseLookup_(x.profile);
  withLock_(function () { var cur = dbGet('Users', p.id); cur.verification = c; dbPut('Users', cur); });
  return adminUsers_();
}
function adminLabels_() {
  var labels = labelsMap_();
  return dbFind('Products').filter(function (p) { var e = dayEnd_(p.expires); return e && e > Date.now() && p.authorized.indexOf('מדבירים') >= 0; }).map(function (p) {
    var l = labels[p.regNo];
    return { regNo: p.regNo, name: p.name, ingredients: p.ingredients, formulation: p.formulation, purposes: p.purposes, labelUrl: p.labelUrl, status: l ? l.status : 'none', by: l ? l.by || null : null, data: l ? l.data : null, approvedAt: l ? l.approvedAt || null : null };
  }).sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); });
}
function adminLabelSave_(u, p) {
  var data = labelClean_(p.data), regNo = digits_(p.regNo);
  return withLock_(function () {
    var prod = dbGet('Products', 'p_' + regNo);
    if (!prod) fail_('bad', 'תכשיר לא נמצא', 'Product not found');
    if (p.approve && !data.uses.length) fail_('missing', 'יש להזין לפחות שימוש אחד עם מינון', 'Enter at least one use with a dose');
    if (p.approve && data.uses.some(function (x) { return !x.purposes.length; })) fail_('missing', 'לכל שימוש יש לבחור מזיק יעד', 'Choose a target pest for every use');
    var l = dbGet('Labels', 'l_' + regNo) || { id: 'l_' + regNo, regNo: regNo };
    l.data = data; l.by = 'human'; l.status = p.approve ? 'approved' : 'review';
    if (l.url !== prod.labelUrl) { l.url = prod.labelUrl; l.tag = ''; }
    if (p.approve) { l.approvedAt = Date.now(); l.approvedBy = u.id; }
    return dbPut('Labels', l);
  });
}
function adminRestrictionSave_(u, p) {
  var x = p.restriction || {}, title = str_(x.title, 200);
  var r = {
    title: [title, str_(x.titleEn, 200) || title], regNo: digits_(x.regNo) || null, ingredient: str_(x.ingredient, 80) || null, effect: x.effect === 'warn' ? 'warn' : 'ban',
    sites: flags_(x.sites, Object.keys(SITES)), forms: flags_(x.forms, FORMS.map(function (f) { return f.id; })), url: /^https:\/\//.test(str_(x.url)) ? str_(x.url, 500) : null, active: x.active !== false, by: u.id
  };
  if (!title || (!r.regNo && !r.ingredient && !r.forms.length)) fail_('missing', 'יש לכתוב כותרת ולבחור תכשיר, חומר פעיל או צורה', 'Write a title and choose a product, active ingredient or form');
  return withLock_(function () {
    var old = x.id ? dbGet('Restrictions', x.id) : null;
    r.id = old ? old.id : newId_('r');
    dbPut('Restrictions', r);
    if (!old) updateAdd_('restriction', r.title, { regNo: r.regNo, url: r.url, status: 'info' });
    return adminRestrictions_();
  });
}
function adminRestrictions_() { return { builtin: BASE_RESTRICTIONS, own: dbFind('Restrictions') }; }
function adminUpdateSet_(p) {
  return withLock_(function () {
    var x = dbGet('Updates', p.id);
    if (!x) fail_('bad', 'העדכון לא נמצא', 'Update not found');
    x.status = p.publish ? 'info' : 'dismissed'; x.at = p.publish ? Date.now() : x.at;
    dbPut('Updates', x);
    return updatesList_(true);
  });
}
function updatesList_(admin) {
  return dbFind('Updates').filter(function (x) { return x.status === 'info' || (admin && x.status === 'pending'); }).sort(function (a, b) { return b.at - a.at; }).slice(0, 200);
}
function adminStatus_() {
  return { version: CONFIG.VERSION, aiKey: aiReady_(), engines: aiEngines_(), photoModel: photoModel_(), model: prop_('CLAUDE_MODEL', CONFIG.MODEL), registry: registryInfo_(), sources: sourcesView_(), jobs: dbFind('Jobs').length, gemini: geminiStatus_(), demo: demoCount_(),
    subscriptionEnforced: prop_('SUBSCRIPTION_ENFORCED', 'false') === 'true', mailLeft: MailApp.getRemainingDailyQuota(), appUrl: prop_('APP_URL', '') };
}
