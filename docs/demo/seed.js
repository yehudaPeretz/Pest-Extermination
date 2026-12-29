/* Demo content: eight real registry records (data.gov.il, CC BY, 29 Dec 2026) and one made-up client. */
window.DEMO_VERSION = 1;
window.demoSeed = function () {
  setup();
  var recs = [
    ['655', 'וולקנו', 'fipronil 0.050%', 'פיתיון מוכן לשימוש גרגרים', 'נמלים, נמלת האש הקטנה', 'הקהל הרחב,מדבירים', '23/03/2031', 'דורקי פיתוח ושיווק בע"מ', 802],
    ['457', 'ברודיטופ וקס בלוק', 'brodifacoum 0.005%', 'פתיון מוכן לשימוש בלוקים', 'חולדות, עכברים', 'מדבירים', '20/05/2031', 'תפזול תעשיות כימיות בע"מ', 521],
    ['599', 'סנו K 4000', '1R-TRANS-Phenothrin 0.140%,Piperonyl Butoxide 0.600%,prallethrin (ISO) 0.100%', 'מיקרואמולסיה', 'זבובים בוגרים, חרקים מעופפים אחרים, יתושים בוגרים', 'הקהל הרחב', '04/05/2031', 'סנו מפעלי ברונוס בע"מ', 709],
    ['487', 'דלתא סופר', 'deltamethrin (ISO) 2.500%,s- bioallethrin 2.000%', 'תרכיז מתחלב', 'זבובים בוגרים, חרקים זוחלים אחרים, חרקים מעופפים אחרים, פשפשי מיטה, תיקנים', 'מדבירים', '11/03/2030', 'תפזול תעשיות כימיות בע"מ', 575],
    ['640', 'דרגון', 'bifenthrin 9.600%', 'תרכיז רחיף', 'חרקים זוחלים אחרים, פשפשי מיטה, תיקנים', 'מדבירים', '18/06/2030', 'אר.פי.סי החברה להדברה - נס הרים', 781],
    ['534', 'שוהם', 'bifenthrin 10.000%', 'תרכיז רחיף', 'חרקים זוחלים אחרים, טרמיטים, נמלים, פרעושים, תיקנים', 'מדבירים', '31/12/2027', 'חברת רימי כימיקלים בע"מ', 646],
    ['678', 'טרמיטקס', 'Diflubenzuron 0.250%', 'אבקה', 'טרמיטים', 'מדבירים', '01/08/2032', 'א.ע יזמות ופרוייקטים', null],
    ['688', 'זירו-פליי לתברואה', 'Dinotefuran 18.000%', 'תרכיז נוזלי', 'זבובים בוגרים, חרקים זוחלים אחרים, נמלים, פרעושים, פשפשי מיטה, תיקנים', 'מדבירים', '15/02/2028', 'תפזול תעשיות כימיות בע"מ', null]
  ].map(function (r) {
    var p = parseProduct_({ registered_number: r[0], product: r[1], active_ingredients: r[2], formulation: r[3], purpose: r[4], authorized: r[5], expiration_date: r[6], holder: r[7], label: r[8] ? 'https://documents.sviva.gov.il/PesticideLabel_' + r[8] + '.pdf' : '' });
    p.firstSeen = null; return p;
  });
  return withLock_(function () {
    dbReplaceAll('Products', recs);
    setProp_('REGISTRY_AT', Date.UTC(2026, 11, 29, 8));
    var u = dbPut('Users', { id: 'u_demo', email: 'admin@example.com', role: 'admin', status: 'active', created: Date.now(), subscription: { plan: 'trial', status: 'trialing', until: Date.now() + days_(30) },
      profile: { name: 'מדביר לדוגמה', phone: '050-0000000', address: 'רחוב הדוגמה 1, תל אביב', business: 'הדברה לדוגמה', licenseNo: '0000', licenseType: 'home', licenseExpires: '2030-12-31' } }, sha_('admin@example.com'));
    var c = dbPut('Clients', { id: 'c_demo', name: 'לקוח לדוגמה', idNumber: '', phone: '03-0000000', email: '', role: 'בעל הדירה', address: 'רחוב הדוגמה 12, דירה 4', city: 'חולון', notes: '', created: Date.now() }, u.id);
    dbPut('Visits', { id: 'v_demo', clientId: c.id, clientName: c.name, city: c.city, status: 'open', step: 4, rev: 1, created: Date.now(), plan: null, progress: {}, products: [], execution: {},
      property: { address: c.address + ', ' + c.city, siteType: 'apartment', totalSqm: 95, inspectedSqm: 60 },
      questionnaire: { seen: ['live', 'droppings'], severity: 'medium', since: 'weeks', when: 'night', sensitive: ['children', 'pets'], previous: 'self', complaint: 'תיקנים קטנים במטבח בלילה, ליד המקרר' },
      areas: [{ id: 'a1', name: 'מטבח', kind: 'room', notes: '' }, { id: 'a2', name: 'חדר אמבטיה', kind: 'room', notes: '' }, { id: 'a3', name: 'חזית הבניין', kind: 'exterior', notes: '' }],
      findings: [
        { id: 'f1', areaId: 'a1', photoId: '', type: 'live', pestId: 'german_cockroach', source: 'manual', confidence: 'high', evidence: 'פרטים קטנים חומים מאחורי המקרר', alternatives: [], confirmBy: '', note: '', status: 'confirmed' },
        { id: 'f2', areaId: 'a1', photoId: '', type: 'entry', pestId: 'german_cockroach', source: 'manual', confidence: 'high', evidence: '', alternatives: [], confirmBy: '', note: 'רווח סביב צינור הכיור', status: 'confirmed' }
      ] }, u.id, c.id);
    return sessionCreate_(u.id);
  });
};
