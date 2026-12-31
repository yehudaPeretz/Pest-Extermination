/* Entry points: web requests, first-time setup, timers. */

var PUBLIC_ACTIONS = { 'auth.request': authRequest_, 'auth.verify': authVerify_ };
/** Any signed-in user, also before approval. */
var ACCOUNT_ACTIONS = {
  'me': function (u) { var v = userView_(u); v.server = CONFIG.VERSION; return v; },
  'profile.save': profileSave_,
  'auth.logout': function (u, p, token) { withLock_(function () { dbDelete('Sessions', sha_(token)); }); return { ok: true }; }
};
/** Approved operators only. */
var USER_ACTIONS = {
  'home': function (u) {
    var all = u.role === 'admin', mine = all ? {} : { owner: u.id }, users = u.role === 'operator' ? [u] : dbFind('Users'), people = {};
    users.forEach(function (x) { if (all || x.id === u.id || x.role !== 'surveyor') people[x.id] = { name: x.profile.name || (all ? x.email : ''), role: x.role, can: x.role !== 'surveyor' && accessOf_(x) === 'ok' }; });
    return {
      visits: dbFind('Visits', mine).map(visitSummary_), clients: dbFind('Clients', mine), logs: dbFind('Logs', mine).map(logSummary_), people: people,
      handed: u.role === 'surveyor' ? dbFind('Visits').filter(function (v) { return v.surveyorId === u.id; }).map(visitSummary_) : [],
      registry: registryInfo_(), ai: aiOn_('photo')
    };
  },
  'clients.save': clientSave_,
  'clients.assign': clientAssign_,
  'visits.new': visitNew_,
  'visits.assign': visitAssign_,
  'visits.analyze': visitAnalyze_,
  'visits.approve': visitApprove_,
  'visits.get': function (u, p) {
    var v = dbOwn('Visits', p.id, u);
    return { visit: v, client: dbOwn('Clients', v.clientId, u), photos: dbFind('Photos', { parent: v.id }).map(photoView_), ai: aiOn_('photo'), gemini: geminiOn_('analysis') };
  },
  'visits.save': visitSave_,
  'visits.plan': visitPlan_,
  'visits.delete': visitDelete_,
  'photos.add': photoAdd_,
  'photos.get': function (u, p) { return { data: fileB64_(dbOwn('Photos', p.id, u).fileId) }; },
  'photos.analyze': photoAnalyze_,
  'photos.delete': photoDelete_,
  'logs.issue': logIssue_,
  'logs.html': logHtml_,
  'logs.email': logEmail_,
  'logs.note': logNote_,
  'billing.list': billingList_,
  'billing.charge': billingCharge_,
  'billing.invoice': billingInvoice_,
  'billing.send': billingSend_,
  'registry.list': function () { return registryList_(); },
  'labels.thumbs': function () { return labelThumbs_(); },
  'labels.page': function (u, p) { return labelPage_(p); },
  'updates.list': function (u) { return { updates: updatesList_(false), sources: sourcesView_() }; }
};
/** A surveyor examines and diagnoses. Treatment, logs and charges need a licensed controller. */
var TREATER_ACTIONS = /^(visits\.(approve|plan)|logs\.|billing\.)/;
var ADMIN_ACTIONS = {
  'admin.userSave': adminUserSave_,
  'admin.demoLoad': function () { return demoLoad_(); },
  'admin.demoClear': function () { return demoClear_(); },
  'admin.status': function () { return adminStatus_(); },
  'admin.users': function () { return adminUsers_(); },
  'admin.userSet': function (u, p) { return adminUserSet_(p); },
  'admin.userVerify': function (u, p) { return adminUserVerify_(p); },
  'admin.registrySync': function () { return registryApply_(registryFetch_(), 'server'); },
  'admin.registryImport': function (u, p) { if (!Array.isArray(p.records)) fail_('bad', 'נתונים לא תקינים', 'Invalid data'); return registryApply_(p.records, 'browser'); },
  'admin.labels': function () { jobsPoll_(); return adminLabels_(); },
  'admin.labelRead': function (u, p) { return labelStart_(digits_(p.regNo)); },
  'admin.labelSave': adminLabelSave_,
  'admin.labelImages': function () { return adminLabelImages_(); },
  'admin.labelFile': function (u, p) { return adminLabelFile_(p); },
  'admin.labelImageSave': function (u, p) { return adminLabelImageSave_(p); },
  'admin.restrictions': function () { return adminRestrictions_(); },
  'admin.restrictionSave': adminRestrictionSave_,
  'admin.updates': function () { return updatesList_(true); },
  'admin.updateSet': function (u, p) { return adminUpdateSet_(p); },
  'admin.sourceChecked': function (u, p) {
    if (!SOURCES.some(function (s) { return s.id === p.id && !s.auto; })) fail_('bad', 'מקור לא מוכר', 'Unknown source');
    withLock_(function () { sourceSave_(p.id, { ok: true, note: ['נבדק ידנית', 'Checked manually'] }); });
    return sourcesView_();
  },
  'admin.knowledge': function () { jobsPoll_(); return knowledgeView_(); },
  'admin.knowledgeFolder': function (u, p) { return knowledgeFolderSet_(p); },
  'admin.knowledgeSync': function () { return knowledgeSync_(); },
  'admin.knowledgeGet': function (u, p) { return knowledgeGet_(p); },
  'admin.knowledgeApprove': function (u, p) { return knowledgeApprove_(p); },
  'admin.knowledgeRetry': function (u, p) { return knowledgeRetry_(p); },
  'admin.monitorNow': function () { aiNeed_('reading'); monitorStart_('reading'); return { ok: true }; },
  'admin.engineSet': function (u, p) { return aiEngineSet_(p); }
};

function own_(map, k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; }
function handle(req) {
  try {
    var a = String(req.action || ''), p = req.params || {}, fn;
    if ((fn = own_(PUBLIC_ACTIONS, a))) return { ok: true, data: fn(p) };
    var u = userFromToken_(req.token);
    if ((fn = own_(ACCOUNT_ACTIONS, a))) return { ok: true, data: fn(u, p, String(req.token)) };
    var access = accessOf_(u);
    if (access !== 'ok') fail_('access', 'החשבון עוד לא פעיל', 'The account is not active yet', { access: access });
    if (u.role === 'surveyor' && TREATER_ACTIONS.test(a)) fail_('role', 'הפעולה הזאת מותרת רק למדביר ברישיון', 'Only a licensed controller may do this');
    if ((fn = own_(USER_ACTIONS, a))) return { ok: true, data: fn(u, p) };
    if (u.role === 'admin' && (fn = own_(ADMIN_ACTIONS, a))) return { ok: true, data: fn(u, p) };
    fail_('unknown', 'פעולה לא מוכרת', 'Unknown action');
  } catch (e) {
    if (e instanceof AppError) return { ok: false, error: { code: e.code, he: e.he, en: e.en, data: e.data } };
    console.error(e && e.stack ? e.stack : String(e));
    return { ok: false, error: { code: 'server', he: 'אירעה שגיאה בשרת. נסו שוב', en: 'Server error. Try again' } };
  }
}
function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { req = {}; }
  return ContentService.createTextOutput(JSON.stringify(handle(req))).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, service: 'pest-control', version: CONFIG.VERSION, ready: !!prop_('DB_ID', '') })).setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the Apps Script editor. Safe to run again: existing data is kept. */
function setup() {
  if (!prop_('DB_ID', '')) {
    var ss = SpreadsheetApp.create('מערכת המדבירים - נתונים (לא לשתף)');
    setProp_('DB_ID', ss.getId());
  }
  if (!prop_('FILES_ID', '')) setProp_('FILES_ID', DriveApp.createFolder('מערכת המדבירים - תמונות וחתימות (לא לשתף)').getId());
  TABLES.forEach(function (t) {
    sheet_(t);
  });
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('daily').timeBased().everyDays(1).atHour(5).create();
  ScriptApp.newTrigger('hourly').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('weekly').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(6).create();
  var result = 'בסיס הנתונים מוכן. מנהל: ' + adminEmail_() + '. ';
  try { result += 'מאגר התכשירים נטען: ' + registryApply_(registryFetch_(), 'server').count + ' תכשירים.'; }
  catch (e) { result += 'השרת לא הצליח למשוך את מאגר התכשירים (' + e.message + '). יש לעדכן אותו מהדפדפן במסך הניהול.'; }
  console.log(result);
  return result;
}
