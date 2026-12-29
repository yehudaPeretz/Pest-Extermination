/**
 * Which licence the job needs. Law for Regulating Pest Control 5776-2016, section 4.
 * job: {siteType, officeSqm, units, fumigation, processedGoods, outdoors, pests: [pestId]}
 */
function licenseFor_(job) {
  var reasons = [], notes = [], need = 'home';
  var pests = (job.pests || []).map(function (id) { return PESTS[id]; }).filter(Boolean);
  var second = pests.filter(function (p) { return p.secondSchedule; });
  var homeSite = job.siteType === 'apartment' || job.siteType === 'house' || job.siteType === 'yard';
  if (job.siteType === 'office') {
    if (Number(job.officeSqm) > 0 && Number(job.officeSqm) <= 500) homeSite = true;
    else reasons.push(Number(job.officeSqm) > 500 ? ['משרד גדול מ-500 מ"ר', 'Office larger than 500 m²'] : ['לא צוין שטח המשרד. עד 500 מ"ר מספיק רישיון לדירות', 'Office area not given. Up to 500 m², a home licence is enough']);
  }
  if (job.siteType === 'shared_building') {
    if (Number(job.units) > 0 && Number(job.units) <= 16) homeSite = true;
    else reasons.push(Number(job.units) > 16 ? ['רכוש משותף בבניין של יותר מ-16 יחידות', 'Shared areas in a building of more than 16 units'] : ['לא צוין מספר היחידות בבניין. עד 16 מספיק רישיון לדירות', 'Number of units not given. Up to 16, a home licence is enough']);
  }
  var beyondHome = !!job.processedGoods || second.length > 0;
  if (job.fumigation) {
    need = 'fumigation';
    reasons = [['הטיפול כולל איוד', 'The job includes fumigation']];
    notes.push(['באיוד חייבים להיות נוכחים שני מדבירים, ולפחות אחד מהם בעל רישיון איוד', 'Fumigation requires two controllers present, at least one with a fumigation licence']);
  } else {
    if (second.length) reasons.push([second.map(function (p) { return p.name[0]; }).join(', ') + ': מזיק מהתוספת השנייה לחוק, שמחוץ לתחום של מדביר בדירות', second.map(function (p) { return p.name[1]; }).join(', ') + ': listed in the law\'s second schedule, outside a home licence']);
    if (job.processedGoods) reasons.push(['המזיק נמצא במוצר מעובד, כמו עץ או מזון', 'The pest is in a processed product such as wood or food']);
    if (job.siteType === 'military_base' && !beyondHome) {
      need = 'military';
      reasons.push(['העבודה במחנה צה"ל', 'The job is on an IDF base']);
    } else if (beyondHome || !homeSite) {
      need = 'structures_open';
      if (!homeSite && job.siteType !== 'office' && job.siteType !== 'shared_building') reasons.push(['סוג המקום: ' + (SITES[job.siteType] || ['לא צוין', ''])[0], 'Type of site: ' + (SITES[job.siteType] || ['', 'not given'])[1]]);
    } else reasons.push(['המקום והמזיקים בתחום הרישיון לדירות', 'The site and pests fall within a home licence']);
  }
  if (job.outdoors && (job.pests || []).indexOf('bed_bug') >= 0) notes.push(['פשפש מיטה מחוץ למבנה: ייתכן שנדרש אישור חריג מהרשם', 'Bed bugs outside a building: a special approval from the registrar may be required']);

  var ok = { home: ['home', 'structures_open', 'fumigation'], structures_open: ['structures_open', 'fumigation'], military: ['military', 'structures_open', 'fumigation'], fumigation: ['fumigation'] }[need].slice();
  if (need !== 'fumigation' && pests.length) {
    if (pests.every(function (p) { return p.group === 'insect'; })) ok.push('structures_insects');
    if (pests.every(function (p) { return p.group === 'rodent'; })) ok.push('structures_rodents');
  }
  return { required: need, sufficient: ok, reasons: reasons, notes: notes };
}
/** true / false / null when a person has to decide (special permit). */
function licenseCovers_(lic, type) {
  if (type === 'special') return null;
  return lic.sufficient.indexOf(type) >= 0;
}
