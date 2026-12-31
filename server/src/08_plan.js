/**
 * Builds the treatment plan with fixed rules, not with AI: prevention, then treatment without
 * chemicals, then registered products. The order follows section 14 of the law.
 */
var SENSITIVE_KEYS = ['children', 'pregnant', 'respiratory', 'pets', 'fish', 'foodPrep'];

function planBuild_(visit, user, reg) {
  var site = visit.property || {}, q = visit.questionnaire || {}, now = Date.now();
  var confirmed = (visit.findings || []).filter(function (f) { return f.status === 'confirmed'; });
  var byPest = {};
  confirmed.forEach(function (f) {
    if (!PESTS[f.pestId]) return;
    var b = byPest[f.pestId] = byPest[f.pestId] || { pestId: f.pestId, areas: [], count: 0, active: false };
    b.count++;
    if (f.areaId && b.areas.indexOf(f.areaId) < 0) b.areas.push(f.areaId);
    if (['live', 'droppings', 'eggs', 'nest'].indexOf(f.type) >= 0) b.active = true;
  });
  var ids = Object.keys(byPest);
  if (!ids.length) fail_('no_findings', 'יש לאשר לפחות ממצא אחד עם מזיק מזוהה', 'Confirm at least one finding with an identified pest');

  var level = { low: 1, medium: 2, high: 3 }[q.severity] || 2;
  var license = licenseFor_({
    siteType: site.siteType, officeSqm: site.officeSqm, units: site.units, fumigation: !!q.fumigation, processedGoods: !!q.processedGoods,
    outdoors: site.siteType === 'open_area' || site.siteType === 'yard', pests: ids
  });
  var mine = (user.profile || {}).licenseType || '';
  license.mine = mine; license.covers = mine ? licenseCovers_(license, mine) : null;

  var prevention = [], treatment = [], seen = {};
  var push = function (list, kind, pestId, text, src) {
    var key = kind + text[0];
    if (seen[key]) { if (seen[key].pests.indexOf(pestId) < 0) seen[key].pests.push(pestId); return; }
    seen[key] = { id: kind + (list.length + 1), text: text, pests: [pestId], areas: byPest[pestId].areas, src: src || null };
    list.push(seen[key]);
  };
  // what the operator photographed comes first
  confirmed.filter(function (f) { return f.type === 'entry' || f.type === 'conducive'; }).forEach(function (f) {
    var t = f.type === 'entry' ? ['לאטום את נקודת הכניסה שנמצאה', 'Seal the entry point that was found'] : ['לטפל בתנאי שנמצא', 'Correct the condition that was found'];
    var note = str_(f.note, 160);
    prevention.push({ id: 'f' + (prevention.length + 1), text: [t[0] + (note ? ': ' + note : ''), t[1] + (note ? ': ' + note : '')], pests: PESTS[f.pestId] ? [f.pestId] : [], areas: f.areaId ? [f.areaId] : [] });
  });
  ids.forEach(function (id) {
    var k = PESTS[id];
    k.prevention.concat(k.base ? COMMON[k.base].prevention : []).forEach(function (t) { push(prevention, 'p', id, t); });
    k.treat.forEach(function (t) { push(treatment, 't', id, t); });
    var mine = (reg.knowledge || {})[id] || {}; // approved statements from the operator's own library
    (mine.prevention || []).slice(0, K_PER_PEST).forEach(function (x) { push(prevention, 'p', id, x.text, x.src); });
    (mine.treatment || []).slice(0, K_PER_PEST).forEach(function (x) { push(treatment, 't', id, x.text, x.src); });
  });

  var chemical = ids.map(function (id) { return chemicalFor_(id, site, q, reg, now, license); });
  var advice = level === 1
    ? ['הנגיעות נמוכה: להתחיל במניעה ובאמצעים ללא תכשיר, ולהשתמש בתכשיר רק אם הביקורת הבאה תראה פעילות', 'Low infestation: start with prevention and non-chemical means, and use a product only if the next check shows activity']
    : level === 2 ? ['להשתמש בתכשיר רק אחרי שלבי המניעה והטיפול, ובמיקום ממוקד', 'Use a product only after the prevention and treatment steps, and in targeted spots']
      : ['הנגיעות גבוהה: לשלב תכשיר ממוקד כבר בביקור הזה, יחד עם המניעה והטיפול', 'High infestation: combine a targeted product on this visit with prevention and treatment'];

  var followDays = Math.min.apply(null, ids.map(function (id) { return PESTS[id].days; }));
  return {
    at: now, version: CONFIG.VERSION, registryAt: reg.info.at, registryFull: reg.info.full, registryStale: reg.info.stale,
    pests: ids.map(function (id) { return { pestId: id, name: PESTS[id].name, areas: byPest[id].areas, count: byPest[id].count, active: byPest[id].active }; }),
    license: license, prevention: prevention, treatment: treatment, advice: advice, chemical: chemical,
    safety: safetyFor_(q, site, chemical).concat(libraryNotes_(reg, ids, 'safety')), followUp: { days: followDays, text: ['ביקורת חוזרת בעוד ' + followDays + ' ימים: לספור לכידות, לבדוק סימנים חדשים ולהשוות לתמונות', 'Follow-up in ' + followDays + ' days: count catches, look for fresh signs and compare photos'] }
  };
}

function chemicalFor_(pestId, site, q, reg, now, license) {
  var k = PESTS[pestId], options = [], blocked = {};
  var sensitive = SENSITIVE_KEYS.some(function (s) { return (q.sensitive || []).indexOf(s) >= 0; });
  var prev = str_(q.previousProduct, 120).toLowerCase();
  var block = function (why) { blocked[why] = (blocked[why] || 0) + 1; };
  reg.products.forEach(function (p) {
    if (!k.purposes.some(function (x) { return p.purposes.indexOf(x) >= 0; })) return;
    var exp = dayEnd_(p.expires), form = formOf_(p.formulation);
    if (!exp || exp < now) return block('expired');
    if (p.authorized.indexOf('מדבירים') < 0) return block('audience');
    if (FUMIGANT.test(p.ingredients) && license.required !== 'fumigation') return block('fumigant');
    var rs = restrictionsFor_(p, site.siteType, reg.restrictions);
    if (rs.some(function (r) { return r.effect === 'ban'; })) return block('restricted');
    if ((k.never || []).indexOf(form.id) >= 0) return block('restricted');

    var idx = k.forms.indexOf(form.id), score = idx >= 0 ? 60 - idx * 10 : 5, why = [], warn = [];
    if (idx === 0) why.push(['הצורה המועדפת למזיק הזה', 'Preferred form for this pest']);
    var label = reg.labels[p.regNo], uses = [];
    if (label && label.status === 'approved') {
      uses = label.data.uses.filter(function (u) { return u.purposes.some(function (x) { return k.purposes.indexOf(x) >= 0; }); });
      if (uses.length) { score += 15; why.push(['יש מינון מאושר מהתווית', 'Has an approved label dose']); }
    }
    if (!uses.length) warn.push(p.labelUrl ? ['המינון עוד לא אושר במערכת, יש לקרוא אותו בתווית', 'The dose is not approved in the app yet, read it on the label'] : ['אין תווית במאגר, יש לפעול לפי התווית שעל האריזה', 'No label in the registry, follow the label on the package']);
    if (p.labelUrl) score += 3;
    if (sensitive) {
      if (form.id === 'gel' || form.id === 'bait') { score += 10; why.push(['חשיפה נמוכה, מתאים לבית עם אוכלוסייה רגישה', 'Low exposure, suits a home with sensitive occupants']); }
      if (form.id === 'spray') score -= 10;
      if (form.id === 'aerosol' || form.id === 'fog') score -= 15;
    }
    if (prev && sameActive_(prev, p)) { score -= 25; warn.push(['אותו חומר פעיל או תכשיר כמו בטיפול הקודם, חשש לעמידות', 'Same active or product as the previous treatment, resistance risk']); }
    var isNew = !!p.firstSeen && p.firstSeen > now - days_(CONFIG.NEW_PRODUCT_DAYS);
    if (isNew) { score += 5; why.push(['תכשיר חדש במאגר', 'New in the registry']); }
    if (exp < now + days_(60)) { score -= 5; warn.push(['הרישום פג ב-' + p.expires, 'Registration expires on ' + p.expires]); }
    rs.forEach(function (r) { warn.push(r.title); });
    options.push({
      regNo: p.regNo, name: p.name, ingredients: p.ingredients, formulation: p.formulation, form: form.id, formName: form.name, device: form.device,
      expires: p.expires, labelUrl: p.labelUrl, uses: uses, reentry: uses.length ? label.data.reentry : '', labelWarnings: uses.length ? label.data.warnings : [],
      allowedSites: uses.length ? label.data.allowedSites : '', isNew: isNew, score: score, why: why, warn: warn
    });
  });
  options.sort(function (a, b) { return b.score - a.score || a.name.localeCompare(b.name, 'he'); });
  return { pestId: pestId, notes: k.chem.concat(libraryNotes_(reg, [pestId], 'chemical')), options: options.slice(0, 6), total: options.length, blocked: blocked };
}
function sameActive_(prev, p) {
  if (p.name && prev.indexOf(p.name.toLowerCase()) >= 0) return true;
  return p.ingredients.toLowerCase().split(',').some(function (i) {
    var word = i.replace(/\(.*?\)/g, '').replace(/[\d.%]/g, '').trim();
    return word.length > 4 && prev.indexOf(word) >= 0;
  });
}
function safetyFor_(q, site, chemical) {
  var s = q.sensitive || [], out = [], has = function (k) { return s.indexOf(k) >= 0; };
  if (has('children')) out.push(['ילדים במקום: להרחיק מאזור הטיפול ולנעול כל פיתיון', 'Children on site: keep away from the treated area and lock all bait']);
  if (has('pregnant')) out.push(['אישה בהיריון או תינוק במקום: להימנע מריסוס ומערפול, ולתאם שהייה מחוץ לבית', 'Pregnancy or an infant on site: avoid spraying and fogging, and arrange time away from the home']);
  if (has('respiratory')) out.push(['אסתמה או אלרגיה: להעדיף ג\'ל או פיתיון ולאוורר היטב', 'Asthma or allergy: prefer gel or bait and ventilate well']);
  if (has('pets')) out.push(['חיות מחמד: להוציא מהאזור, ולהסיר קערות מזון ומים', 'Pets: remove from the area and take away food and water bowls']);
  if (has('fish')) out.push(['אקווריום: לכסות ולכבות את משאבת האוויר בזמן טיפול. פירתרואידים רעילים מאוד לדגים', 'Aquarium: cover and switch off the air pump during treatment. Pyrethroids are very toxic to fish']);
  if (has('foodPrep') || site.siteType === 'food_business') out.push(['הכנת מזון: לכסות או לפנות מזון וכלים, ולשטוף משטחים אחרי הטיפול', 'Food preparation: cover or remove food and utensils, and wash surfaces afterwards']);
  if (chemical.some(function (c) { return c.options.length; })) {
    out.push(['ציוד מגן לפי התווית: כפפות, מסכה, משקפיים וביגוד ארוך', 'Protective gear as the label says: gloves, mask, eyewear and long clothing']);
    out.push(['למסור ללקוח מראש את האזהרות, זמן הכניסה החוזרת והאוורור', 'Give the client the warnings, re-entry time and ventilation instructions in advance']);
  }
  out.push(['מרכז ארצי למידע בהרעלות: ' + CONFIG.POISON_CENTER, 'National Poison Information Center: ' + CONFIG.POISON_CENTER]);
  return out;
}
/** Library statements shown as plain lines, with the file they came from. */
function libraryNotes_(reg, ids, kind) {
  var seen = {}, out = [];
  ids.forEach(function (id) { (((reg.knowledge || {})[id] || {})[kind] || []).slice(0, K_PER_PEST).forEach(function (x) {
    if (!seen[x.text[0]]) { seen[x.text[0]] = 1; out.push([x.text[0] + ' (' + x.src + ')', x.text[1] + ' (' + x.src + ')']); }
  }); });
  return out;
}
function planContext_() {
  return { knowledge: knowledgeUse_(), products: dbFind('Products'), labels: labelsMap_(), restrictions: restrictions_(), info: registryInfo_() };
}
