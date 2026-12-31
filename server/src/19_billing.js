/*
 * Charging and invoices, screens only. Nothing here moves money, issues a tax document or sends a message.
 * A provider plugs into billingCharge_ and billingSend_. Card details must be typed only on the provider's own
 * PCI-certified page: this app has no field for them and must never receive or store them.
 */
var PAY_METHODS = {
  card: ['כרטיס אשראי, בדף מאובטח של ספק סליקה בתקן PCI DSS', 'Credit card, on the secure page of a PCI DSS provider'],
  bit: ['ביט', 'Bit'], transfer: ['העברה בנקאית', 'Bank transfer'], cash: ['מזומן', 'Cash'], cheque: ['המחאה', 'Cheque']
};
function billingList_(u) { return dbFind('Payments', u.role === 'admin' ? {} : { owner: u.id }).sort(function (a, b) { return b.at - a.at; }); }
function billingCharge_(u, p) {
  var amount = num_(p.amount), method = own_(PAY_METHODS, String(p.method || '')) ? p.method : '';
  if (!amount || amount > 1e6 || !method) fail_('missing', 'יש למלא סכום ואמצעי תשלום', 'Enter an amount and a payment method');
  return withLock_(function () {
    var c = dbOwn('Clients', p.clientId, u), v = p.visitId ? dbOwn('Visits', p.visitId, u) : null, owner = dbGet('Users', c.owner) || u;
    if (v && v.clientId !== c.id) fail_('bad', 'הביקור לא שייך ללקוח הזה', 'The visit does not belong to this client');
    var net = Math.round(amount * 100) / 100, vat = Math.round(net * CONFIG.VAT) / 100, meta = dbGet('Users', owner.id), no = (meta.lastSampleInvoice || 0) + 1;
    meta.lastSampleInvoice = no; dbPut('Users', meta);
    return dbPut('Payments', {
      id: newId_(isDemo_(c.id) ? 'demo_m' : 'm'), at: Date.now(), simulated: true, no: no, clientId: c.id, client: { name: c.name, phone: c.phone, email: c.email, address: [c.address, c.city].filter(Boolean).join(', '), idNumber: c.idNumber },
      visitId: v ? v.id : '', logNo: v ? v.logNo : null, text: str_(p.text, 200) || 'שירותי הדברה', net: net, vatRate: CONFIG.VAT, vat: vat, total: Math.round((net + vat) * 100) / 100, method: method,
      seller: { name: owner.profile.business || owner.profile.name, phone: owner.profile.phone, address: owner.profile.address, email: owner.email }, sent: {}
    }, owner.id, c.id);
  });
}
function billingInvoice_(u, p) { return { html: invoiceRender_(dbOwn('Payments', p.id, u)) }; }
/** Records that the step was tried. No message leaves the app. */
function billingSend_(u, p) {
  var via = pick_(['email', 'whatsapp'], p.via);
  if (!via) fail_('bad', 'נתונים לא תקינים', 'Invalid data');
  return withLock_(function () {
    var m = dbOwn('Payments', p.id, u);
    if (!(via === 'email' ? m.client.email : m.client.phone)) fail_('no_email', via === 'email' ? 'ללקוח אין כתובת דוא"ל' : 'ללקוח אין מספר טלפון', via === 'email' ? 'The client has no email address' : 'The client has no phone number');
    m.sent[via] = Date.now();
    return dbPut('Payments', m);
  });
}
function invoiceRender_(m) {
  var e = esc_, nis = function (n) { return Number(n).toFixed(2) + ' ₪'; };
  var row = function (a, b) { return '<tr><td>' + e(a) + '</td><td>' + e(b) + '</td></tr>'; };
  return '<!DOCTYPE html><html dir="rtl" lang="he"><head><meta charset="utf-8"><title>חשבונית לדוגמה ' + m.no + '</title><style>body{font-family:Arial,"Noto Sans Hebrew",sans-serif;font-size:14px;line-height:1.6;color:#1a2421;background:#fff;max-width:700px;margin:0 auto;padding:20px}h1{font-size:22px;margin:0}table{border-collapse:collapse;width:100%;margin:16px 0}td{border:1px solid #c5cec9;padding:7px}.x{background:#fff3c4;border:1px solid #d9b400;padding:10px;font-weight:bold}.c{display:flex;gap:30px;flex-wrap:wrap}</style></head><body>' +
    '<p class="x">מסמך לדוגמה, לא מסמך מס. לא בוצע חיוב.</p><h1>חשבונית לדוגמה מס\' ' + m.no + '</h1><p>' + dateHe_(m.at) + '</p><div class="c"><div><b>' + e(m.seller.name) + '</b><br>' + e(m.seller.address) + '<br>' + e(m.seller.phone) + '</div><div>לכבוד<br><b>' + e(m.client.name) + '</b><br>' + e(m.client.address) + (m.client.idNumber ? '<br>ת"ז או ח"פ ' + e(m.client.idNumber) : '') + '</div></div><table>' +
    row(m.text + (m.logNo ? ', יומן ביצוע ' + m.logNo : ''), nis(m.net)) + row('מע"מ ' + m.vatRate + '%', nis(m.vat)) + row('סה"כ', nis(m.total)) + row('אמצעי תשלום', PAY_METHODS[m.method][0].split(',')[0]) + '</table>' +
    (m.net > 5000 ? '<p>במסמך אמיתי מעל 5,000 ₪ לפני מע"מ, לעוסק, נדרש מספר הקצאה מרשות המסים.</p>' : '') + '</body></html>';
}
