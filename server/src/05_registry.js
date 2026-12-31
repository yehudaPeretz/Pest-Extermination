/* The Ministry's pesticide registry: import, comparison with the previous copy, restrictions. */

/** The registry's own closed vocabulary of target pests. */
var PURPOSES = ['תיקנים', 'נמלים', 'יתושים בוגרים', 'זבובים בוגרים', 'חרקים זוחלים אחרים', 'חרקים מעופפים אחרים', 'חולדות', 'עכברים',
  'פרעושים', 'טרמיטים', 'נמלת האש הקטנה', 'פשפשי מיטה', 'זחלי יתושים', 'עשי בגדים', 'פרוקי רגלים אחרים', 'אקריות ופסוקאים מזיקים למזון',
  'חיפושיות מחסן', 'מזיקי נייר', 'עשי מזון', 'צרעות', 'קרציות קשות', 'זחלי פרעושים', 'חיפושיות מזיקות לבד', 'קרדית אבק הבית', 'רימות זבובים', 'תהלוכן האורן'];

/** Order matters: the first match wins ("bait gel" is a gel, "bait granules" is a bait). */
var FORMS = [
  { id: 'gel', re: /ג['׳’]?ל(\s|$|,)|gel/i, name: ['ג\'ל פיתיון', 'Gel bait'], device: ['אקדח ג\'ל, נקודות קטנות בסדקים ובצירים', 'Gel gun, small dots in cracks and hinges'] },
  { id: 'bait', re: /פי?תיון|בלוק/, name: ['פיתיון', 'Bait'], device: ['תחנת האכלה נעולה ומסומנת', 'Locked, labelled bait station'] },
  { id: 'fog', re: /ערפול|עירפול|ulv/i, name: ['תכשיר לערפול', 'Fogging product'], device: ['מערפל, רק בחלל מפונה', 'Fogger, only in a vacated space'] },
  { id: 'aerosol', re: /תרסיס|אירוסול|aerosol/i, name: ['תרסיס', 'Aerosol'], device: ['מכל מוכן לשימוש עם צינורית לסדקים', 'Ready-to-use can with a crack nozzle'] },
  { id: 'spray', re: /תרכיז|מתחלב|תחליב|רחיף|רטיב|אמולסי|תמיסה|נוזל|מסיס/, name: ['תכשיר לריסוס', 'Spray product'], device: ['מרסס לחץ ידני, פיה לסדקים או מניפה', 'Hand pressure sprayer, crack or fan nozzle'] },
  { id: 'dust', re: /אבק/, name: ['אבקה', 'Dust'], device: ['מאבק ידני, רק לחללים סגורים', 'Hand duster, enclosed voids only'] },
  { id: 'granule', re: /גרגר|טבלי|קרטיב/, name: ['גרגרים או טבליות', 'Granules or tablets'], device: ['פיזור ידני או מפזר, עם כפפות', 'By hand or spreader, with gloves'] },
  { id: 'other', re: /[\s\S]*/, name: ['אחר', 'Other'], device: ['לפי התווית', 'As the label says'] }
];
function formOf_(formulation) { return FORMS.filter(function (f) { return f.re.test(formulation || ''); })[0]; }

/**
 * Limits that apply by law or Ministry decision and that the registry API does not carry.
 * Verified 2026-12-29 on the Ministry's pesticide and dusting pages. Administrators add newer ones in the app.
 */
var BASE_RESTRICTIONS = [
  { id: 'chlorpyrifos', ingredient: 'chlorpyrifos|diazinon', effect: 'ban', title: ['כלורפיריפוס ודיאזינון אסורים לשימוש תברואי', 'Chlorpyrifos and diazinon are banned for public-health use'] },
  { id: 'fipronil_spray', ingredient: 'fipronil', forms: ['spray', 'aerosol', 'fog'], effect: 'ban', title: ['פיפרוניל אסור בריסוס', 'Fipronil may not be sprayed'] },
  { id: 'methyl_bromide', ingredient: 'methyl bromide', effect: 'ban', title: ['מתיל-ברומיד אסור, למעט שימושים קריטיים', 'Methyl bromide is banned except for critical uses'] },
  { id: 'propoxur', ingredient: 'propoxur', effect: 'warn', title: ['פרופוקסור: כניסה חוזרת רק אחרי 24 שעות', 'Propoxur: re-entry only after 24 hours'] },
  { id: 'dusting', forms: ['dust'], effect: 'warn', title: ['איבוק מותר רק לחומרים ולשימושים שבדף האיבוק של המשרד', 'Dusting is allowed only for the substances and uses on the Ministry\'s dusting page'], url: 'https://www.gov.il/he/pages/dusting' }
];
var FUMIGANT = /phosph(ide|ine)|sulfuryl|methyl bromide/i;

function restrictions_() {
  var own = dbFind('Restrictions').filter(function (r) { return r.active; });
  return BASE_RESTRICTIONS.map(function (r) { var c = JSON.parse(JSON.stringify(r)); c.builtin = true; return c; }).concat(own);
}
/** Restrictions that hit this product in this kind of site. */
function restrictionsFor_(product, siteType, all) {
  var form = formOf_(product.formulation).id;
  return all.filter(function (r) {
    if (r.regNo && r.regNo !== product.regNo) return false;
    if (r.ingredient) { // built-in entries are patterns, typed ones are plain text
      var hit = r.builtin ? new RegExp(r.ingredient, 'i').test(product.ingredients) : product.ingredients.toLowerCase().indexOf(r.ingredient.toLowerCase()) >= 0;
      if (!hit) return false;
    }
    if (r.forms && r.forms.length && r.forms.indexOf(form) < 0) return false;
    if (r.sites && r.sites.length && r.sites.indexOf(siteType) < 0) return false;
    return true;
  });
}

function parseProduct_(r) {
  var href = str_(r.label || r.label_url, 1000).match(/https?:\/\/[^"'\s<>]+/);
  var url = href ? href[0].replace(/^http:/, 'https:').replace(/&amp;/g, '&') : null;
  if (url && url.indexOf(CONFIG.LABEL_HOST) !== 0) url = null;
  var regNo = str_(r.registered_number, 20);
  if (!/^\d+$/.test(regNo)) return null;
  return {
    id: 'p_' + regNo, regNo: regNo, name: str_(r.product, 150), holder: str_(r.holder, 200), formulation: str_(r.formulation, 200),
    ingredients: str_(r.active_ingredients, 500), purposes: str_(r.purpose, 800).split(',').map(function (x) { return x.trim(); }).filter(Boolean),
    authorized: str_(r.authorized, 100), expires: str_(r.expiration_date, 10), labelUrl: url
  };
}

function registryFetch_() {
  var out = [], offset = 0, total = 1;
  while (offset < total && offset < 5000) {
    var res = UrlFetchApp.fetch(CONFIG.CKAN + '?resource_id=' + CONFIG.REGISTRY_RESOURCE + '&limit=1000&offset=' + offset, { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode());
    var body = JSON.parse(res.getContentText());
    if (!body.success || !body.result.records.length) break;
    out = out.concat(body.result.records); total = body.result.total; offset += 1000;
  }
  return out;
}

/** Compare a fresh copy with the stored one, record every change, replace the store. */
function registryApply_(records, via) {
  var fresh = {}, now = Date.now();
  records.forEach(function (r) { var p = parseProduct_(r); if (p) fresh[p.regNo] = p; });
  var count = Object.keys(fresh).length;
  if (count < 50) fail_('partial', 'התקבלו פחות מ-50 תכשירים, ולכן המאגר לא הוחלף', 'Fewer than 50 products arrived, so the registry was not replaced');
  return withLock_(function () {
    var old = {}, changes = [], firstImport = prop_('REGISTRY_FULL', '') !== 'true';
    dbFind('Products').forEach(function (p) { old[p.regNo] = p; });
    var had = Object.keys(old).length;
    if (!firstImport && count < had * 0.6) fail_('partial', 'חסרים יותר משליש מהתכשירים, ולכן המאגר לא הוחלף', 'More than a third of the products are missing, so the registry was not replaced');
    var add = function (type, p, he, en) { changes.push({ type: type, regNo: p.regNo, title: [p.name + ' (' + p.regNo + '): ' + he, p.name + ' (' + p.regNo + '): ' + en] }); };
    Object.keys(fresh).forEach(function (k) {
      var p = fresh[k], o = old[k];
      p.firstSeen = o ? o.firstSeen || null : firstImport ? null : now;
      if (firstImport) return;
      if (!o) { add('product_new', p, 'תכשיר חדש במאגר, נגד ' + p.purposes.join(', '), 'new product, for ' + p.purposes.join(', ')); return; }
      if (o.authorized !== p.authorized) add('audience', p, 'קהל מורשה השתנה מ"' + o.authorized + '" ל"' + p.authorized + '"', 'authorised users changed from "' + o.authorized + '" to "' + p.authorized + '"');
      if (o.purposes.slice().sort().join() !== p.purposes.slice().sort().join()) add('purpose', p, 'מזיקי היעד השתנו ל: ' + p.purposes.join(', '), 'target pests changed to: ' + p.purposes.join(', '));
      if (o.expires !== p.expires) add('expiry', p, 'תוקף הרישום השתנה ל-' + p.expires, 'registration expiry changed to ' + p.expires);
      if (o.ingredients !== p.ingredients) add('ingredients', p, 'ההרכב השתנה ל: ' + p.ingredients, 'composition changed to: ' + p.ingredients);
      if (o.labelUrl !== p.labelUrl) { add('label', p, p.labelUrl ? 'פורסמה תווית חדשה, המינון הקודם הושהה' : 'התווית הוסרה מהמאגר', p.labelUrl ? 'new label published, previous dosage put on hold' : 'label removed from the registry'); labelHold_(p.regNo); }
    });
    if (!firstImport) Object.keys(old).forEach(function (k) { if (!fresh[k]) add('product_removed', old[k], 'הוסר מהמאגר ולא יומלץ יותר', 'removed from the registry and no longer recommended'); });
    dbReplaceAll('Products', Object.keys(fresh).map(function (k) { return fresh[k]; }));
    dbAddMany('Updates', changes.map(function (c) { return { id: newId_('n'), type: c.type, title: c.title, at: now, regNo: c.regNo, status: 'info' }; }));
    setProp_('REGISTRY_FULL', 'true'); setProp_('REGISTRY_AT', now); setProp_('REGISTRY_VIA', via);
    sourceSave_('registry', { ok: true, note: ['נבדקו ' + count + ' תכשירים, ' + changes.length + ' שינויים', count + ' products checked, ' + changes.length + ' changes'] });
    return { count: count, changes: changes.length, first: firstImport };
  });
}
function updateAdd_(type, title, extra) {
  var u = { id: newId_('n'), type: type, title: title, at: Date.now() };
  Object.keys(extra || {}).forEach(function (k) { u[k] = extra[k]; });
  return dbPut('Updates', u);
}
function registryInfo_() {
  var at = Number(prop_('REGISTRY_AT', 0));
  return { full: prop_('REGISTRY_FULL', '') === 'true', at: at || null, stale: !at || at < Date.now() - days_(CONFIG.STALE_REGISTRY_DAYS) };
}
function productView_(p, label) {
  var f = formOf_(p.formulation), exp = dayEnd_(p.expires);
  return {
    regNo: p.regNo, name: p.name, holder: p.holder, formulation: p.formulation, form: f.id, ingredients: p.ingredients, purposes: p.purposes,
    authorized: p.authorized, pro: p.authorized.indexOf('מדבירים') >= 0, expires: p.expires, expired: !exp || exp < Date.now(), labelUrl: p.labelUrl,
    isNew: !!p.firstSeen && p.firstSeen > Date.now() - days_(CONFIG.NEW_PRODUCT_DAYS), fumigant: FUMIGANT.test(p.ingredients),
    label: label && label.status === 'approved' ? label.data : null, labelStatus: label ? label.status : null
  };
}
function labelsMap_() { var m = {}; dbFind('Labels').forEach(function (l) { m[l.regNo] = l; }); return m; }
function registryList_() {
  var labels = labelsMap_(), rs = restrictions_();
  return {
    info: registryInfo_(), purposes: PURPOSES,
    products: dbFind('Products').map(function (p) {
      var v = productView_(p, labels[p.regNo]);
      v.restrictions = rs.filter(function (r) { return restrictionsFor_(p, r.sites && r.sites[0], [r]).length; })
        .map(function (r) { return { title: r.title, effect: r.effect, sites: r.sites || [], url: r.url || null }; });
      return v;
    }).sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); })
  };
}

/* ---- labels: dosage is stored once, and shown only after a person approved it ---- */
function labelHold_(regNo) {
  var l = dbGet('Labels', 'l_' + regNo);
  if (l && l.status === 'approved') { l.status = 'review'; l.heldAt = Date.now(); dbPut('Labels', l); }
}
function num_(v) { var n = Number(v); return v === null || v === undefined || v === '' || !isFinite(n) || n <= 0 ? null : n; }
function labelClean_(d) {
  d = d || {};
  return {
    uses: (Array.isArray(d.uses) ? d.uses : []).slice(0, 40).map(function (u) {
      return {
        purposes: (Array.isArray(u.purposes) ? u.purposes : []).filter(function (x) { return PURPOSES.indexOf(x) >= 0; }),
        pest: str_(u.pest, 150), site: str_(u.site, 200), method: str_(u.method, 200), dose: str_(u.dose, 400),
        mixAmount: num_(u.mixAmount), mixUnit: str_(u.mixUnit, 20), perLiters: num_(u.perLiters), m2PerLiter: num_(u.m2PerLiter),
        amount: num_(u.amount), amountUnit: str_(u.amountUnit, 20), amountPerM2: num_(u.amountPerM2), followUpDays: num_(u.followUpDays), notes: str_(u.notes, 400)
      };
    }).filter(function (u) { return u.dose; }),
    allowedSites: str_(d.allowedSites, 500), reentry: str_(d.reentry, 300),
    warnings: (Array.isArray(d.warnings) ? d.warnings : []).slice(0, 15).map(function (w) { return str_(w, 300); }).filter(Boolean),
    firstAid: str_(d.firstAid, 800)
  };
}
