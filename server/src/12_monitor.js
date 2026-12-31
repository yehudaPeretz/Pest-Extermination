/* Keeping up with the Ministry: registry daily, labels daily, guideline pages weekly. */
var SOURCES = [
  { id: 'registry', auto: true, name: ['מאגר התכשירים', 'Pesticide registry'], url: 'https://www.gov.il/he/departments/dynamiccollectors/pesticides-database' },
  { id: 'labels', auto: true, name: ['קובצי התוויות', 'Label files'], url: 'https://www.gov.il/he/departments/dynamiccollectors/pesticides-database' },
  { id: 'guidelines', name: ['הנחיות מקצועיות למדבירים', 'Professional guidelines'], url: 'https://www.gov.il/he/pages/professional_guidelines_for_pesticide' },
  { id: 'banned', name: ['חומרים אסורים ומוגבלים', 'Banned and restricted substances'], url: 'https://www.gov.il/he/pages/pest_control_pesticides?chapterIndex=4' },
  { id: 'news', name: ['הודעות הרשם וחדשות', 'Registrar notices and news'], url: 'https://www.gov.il/he/departments/topics/pests_and_pest_control' },
  { id: 'law', name: ['חוק ותקנות', 'Law and regulations'], url: 'https://www.gov.il/he/pages/extermination_law' }
];
/** Call inside withLock_. */
function sourceSave_(id, s) {
  var cur = dbGet('Sources', 's_' + id) || { id: 's_' + id };
  Object.keys(s).forEach(function (k) { cur[k] = s[k]; });
  cur.at = Date.now();
  if (s.ok) cur.okAt = Date.now();
  return dbPut('Sources', cur);
}
function sourcesView_() {
  var saved = {}; dbFind('Sources').forEach(function (s) { saved[s.id] = s; });
  return SOURCES.map(function (s) { var x = saved['s_' + s.id] || {}; return { id: s.id, auto: !!s.auto, name: s.name, url: s.url, at: x.at || null, okAt: x.okAt || null, ok: !!x.ok, note: x.note || null }; });
}

function daily() {
  try { registryApply_(registryFetch_(), 'server'); }
  catch (e) {
    console.error('registry: ' + e);
    withLock_(function () { sourceSave_('registry', { ok: false, note: ['השרת לא הצליח למשוך את המאגר. אפשר לעדכן מהדפדפן במסך הניהול', 'The server could not fetch the registry. Update it from the browser in the admin screen'] }); });
  }
  try { labelsCheck_(); } catch (e) { console.error('labels: ' + e); }
  try { knowledgeScan_(); } catch (e) { console.error('knowledge: ' + e); }
  try { recheckLicenses_(); } catch (e) { console.error('licenses: ' + e); }
}
function hourly() { jobsPoll_(); knowledgeSubmit_(); }
function weekly() { if (aiOn_('weekly')) monitorStart_('weekly'); remindManual_(); }

/** A changed file behind the same link also puts the approved dose on hold. */
function labelsCheck_() {
  var tracked = dbFind('Labels').filter(function (l) { return l.status === 'approved' && l.url; }).slice(0, 150), changed = 0, failed = 0;
  for (var i = 0; i < tracked.length; i += 20) {
    var part = tracked.slice(i, i + 20), res;
    try { res = UrlFetchApp.fetchAll(part.map(function (l) { return { url: l.url, muteHttpExceptions: true, headers: { Range: 'bytes=0-0' } }; })); } catch (e) { failed += part.length; continue; }
    part.forEach(function (l, k) {
      var code = res[k].getResponseCode(), h = res[k].getHeaders(), tag = str_(h.ETag || h.Etag || h['Last-Modified'], 100);
      if (code !== 200 && code !== 206 || !tag) { failed++; return; }
      if (l.tag === tag) return;
      withLock_(function () {
        var cur = dbGet('Labels', l.id), first = !cur.tag;
        cur.tag = tag;
        if (!first && cur.status === 'approved') {
          cur.status = 'review'; changed++;
          updateAdd_('label', ['קובץ התווית של תכשיר ' + l.regNo + ' השתנה, המינון הושהה עד בדיקה', 'The label file of product ' + l.regNo + ' changed, its dose is on hold until checked'], { regNo: l.regNo, status: 'info' });
        }
        dbPut('Labels', cur);
      });
    });
  }
  withLock_(function () { sourceSave_('labels', { ok: failed === 0, note: ['נבדקו ' + tracked.length + ' תוויות מאושרות, ' + changed + ' השתנו' + (failed ? ', ' + failed + ' לא נגישות' : ''), tracked.length + ' approved labels checked, ' + changed + ' changed' + (failed ? ', ' + failed + ' unreachable' : '')] }); });
}

/** gov.il pages are drawn by JavaScript, so a plain download shows nothing. Claude's web search looks for news instead. */
function monitorStart_(engine) {
  var since = dateHe_(Number(prop_('MONITOR_AT', Date.now() - days_(30))));
  batchSubmit_(engine, 'monitor', 'web', {
    model: prop_('CLAUDE_MODEL', CONFIG.MODEL), max_tokens: 16000,
    tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 8, allowed_domains: ['gov.il'] }],
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: obj_({ items: arr_(obj_({ titleHe: S_, titleEn: S_, detailHe: S_, published: S_, url: S_, kind: enum_(['restriction', 'guideline', 'law', 'license', 'other']) })) }) } },
    system: 'You track official Israeli Ministry of Environmental Protection publications for licensed pest controllers: pesticide bans and limits, changes in permitted use, professional guidelines, execution log rules, licensing, and amendments to the 2016 pest control law. ' +
      'Report only items found on an official gov.il page, published or updated on or after the given date, each with its exact page address. Do not report background material or anything whose date you could not see. An empty list is the right answer when nothing is new. A person reviews every item before it affects the app.',
    messages: [{ role: 'user', content: 'Find what was published or updated since ' + since + ' (DD/MM/YYYY). Today is ' + dateHe_(Date.now()) + '.' }]
  });
}
function monitorRead_(out) {
  withLock_(function () {
    if (!out) { sourceSave_('news', { ok: false, note: ['החיפוש השבועי לא החזיר תשובה', 'The weekly search returned no answer'] }); return; }
    var known = {}; dbFind('Updates').forEach(function (x) { if (x.url) known[x.url + x.title[0]] = 1; });
    var items = (out.items || []).filter(function (x) { return /^https:\/\/([a-z0-9\-]+\.)*gov\.il\//.test(x.url) && !known[x.url + str_(x.titleHe, 200)]; }).slice(0, 20);
    items.forEach(function (x) { updateAdd_('ministry', [str_(x.titleHe, 200), str_(x.titleEn, 200)], { detail: str_(x.detailHe, 800), url: str_(x.url, 500), published: str_(x.published, 30), kind: x.kind, status: 'pending' }); });
    setProp_('MONITOR_AT', Date.now());
    sourceSave_('news', { ok: true, note: ['חיפוש אוטומטי: ' + items.length + ' פריטים חדשים לבדיקה', 'Automatic search: ' + items.length + ' new items to review'] });
    if (items.length) tryMail_(adminEmail_(), 'עדכוני משרד להגנת הסביבה לבדיקה', '<p>נמצאו ' + items.length + ' פריטים חדשים.</p>' + appLink_('#/admin/monitor'));
  });
}
function remindManual_() {
  var due = sourcesView_().filter(function (s) { return !s.auto && (!s.okAt || s.okAt < Date.now() - days_(30)); });
  if (due.length) tryMail_(adminEmail_(), 'דפי משרד שלא נבדקו חודש', '<p>' + due.map(function (s) { return '<a href="' + s.url + '">' + esc_(s.name[0]) + '</a>'; }).join('<br>') + '</p>' + appLink_('#/admin/monitor'));
}
