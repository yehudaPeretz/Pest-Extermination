/*
 * Label pictures. The administrator's browser turns each label file into pictures, because Apps Script
 * cannot draw a PDF. Pictures are kept in the private Drive folder, and a small preview in the table.
 * A picture is for reading only: doses still come only from labels that a person approved.
 */
/** Labels published by the maker, for products with no label link in the Ministry's registry. Each was opened and matched on 2026-12-31. */
var MAKER_LABELS = {
  '572': 'https://rpc.co.il/docs/duracid-tavit.pdf',
  '578': 'https://rpc.co.il/docs/termitegel-tavit.pdf',
  '602': 'https://rpc.co.il/docs/winner-tavit.pdf',
  '604': 'https://rpc.co.il/docs/masterfly1liter-tavit.pdf',
  '610': 'https://rpc.co.il/docs/fixgel-tavit.pdf',
  '611': 'https://rpc.co.il/docs/supergel-tavit.pdf',
  '591': 'https://tapazol.co.il/wp-content/uploads/2020/12/Terminator_1-liter-booklet_ללא-סטריפ.pdf',
  '615': 'https://tapazol.co.il/wp-content/uploads/2020/12/99X139_Terminol_1Liter_Booklet_Arabic-Hebrew_700238_ללא-סטריפ.pdf',
  '627': 'https://tapazol.co.il/wp-content/uploads/2020/12/פרו-גל-נמלים-וטרמיטים-קופסה.pdf',
  '1073': 'https://tapazol.co.il/wp-content/uploads/2026/09/clear-fly-750-ml-183X120MM.pdf',
  '567': 'https://www.rimi.co.il/wp-content/uploads/תווית-למבדה-סטאר-05.26-1.pdf',
  '653': 'https://www.rimi.co.il/wp-content/uploads/אודם-תווית-07.26.pdf',
  '666': 'https://www.rimi.co.il/wp-content/uploads/תווית-נמסיס-05.2025.pdf'
};
var IMG_PAGES = 12, IMG_PAGE_B64 = 6000000;

function labelFile_(p) {
  if (p.labelUrl) return { url: p.labelUrl, source: 'ministry' };
  var m = own_(MAKER_LABELS, p.regNo);
  return m ? { url: encodeURI(m), source: 'maker' } : null;
}
/** What every operator sees next to a product: preview, number of pages, where it came from. */
function labelThumbs_() {
  var files = {}; dbFind('Products').forEach(function (p) { files[p.regNo] = labelFile_(p); });
  return dbFind('LabelImages').map(function (i) {
    var f = files[i.regNo];
    return { regNo: i.regNo, thumb: i.thumb, pages: i.pages.length, source: i.source, url: i.source === 'upload' ? null : i.url, at: i.at, changed: !!f && (f.source === 'ministry' || i.source !== 'upload') && f.url !== i.url };
  });
}
function labelPage_(p) {
  var i = dbGet('LabelImages', 'i_' + digits_(p.regNo)), n = Math.floor(Number(p.page) || 0);
  if (!i || !i.pages[n]) fail_('not_found', 'אין תמונה לתווית הזאת', 'There is no picture of this label');
  return { data: fileB64_(i.pages[n]) };
}
/** Every product, and whether a label file is known for it. */
function adminLabelImages_() {
  var have = {}; labelThumbs_().forEach(function (i) { have[i.regNo] = i; });
  return dbFind('Products').map(function (p) {
    var f = labelFile_(p), i = have[p.regNo];
    return { regNo: p.regNo, name: p.name, holder: p.holder, file: f, image: i ? { source: i.source, changed: i.changed, at: i.at } : null };
  }).sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); });
}
/** The label file itself, for the administrator's browser to draw. Only addresses the server already knows. */
function adminLabelFile_(p) {
  var prod = dbGet('Products', 'p_' + digits_(p.regNo)), f = prod && labelFile_(prod), res;
  if (!f) fail_('no_label', 'לא ידוע על קובץ תווית לתכשיר הזה', 'No label file is known for this product');
  try { res = UrlFetchApp.fetch(f.url, { muteHttpExceptions: true }); } catch (e) { console.error('label file: ' + e); res = null; }
  if (!res || res.getResponseCode() !== 200) fail_('label_fetch', 'השרת לא הצליח להוריד את התווית', 'The server could not download the label');
  var bytes = res.getBlob().getBytes();
  if (bytes.length > 30000000 || String.fromCharCode.apply(null, bytes.slice(0, 4)) !== '%PDF') fail_('label_fetch', 'הקובץ שהתקבל אינו תווית PDF', 'The file received is not a PDF label');
  return { data: Utilities.base64Encode(bytes), url: f.url, source: f.source };
}
function adminLabelImageSave_(p) {
  var regNo = digits_(p.regNo), prod = dbGet('Products', 'p_' + regNo), jpg = /^\/9j\/[A-Za-z0-9+\/=]+$/;
  var pages = Array.isArray(p.pages) ? p.pages.map(String) : [], thumb = String(p.thumb || ''), f = prod && labelFile_(prod);
  if (!prod) fail_('bad', 'התכשיר לא נמצא', 'Product not found');
  if (!pages.length || pages.length > IMG_PAGES || thumb.length > 60000 || !jpg.test(thumb) || pages.some(function (x) { return x.length > IMG_PAGE_B64 || !jpg.test(x); })) fail_('bad_photo', 'התמונה לא תקינה או גדולה מדי', 'The picture is invalid or too large');
  if (!p.upload && (!f || f.url !== p.url)) fail_('bad', 'קובץ התווית התחלף בינתיים. נסו שוב', 'The label file changed meanwhile. Try again');
  var ids = pages.map(function (x, n) { return fileSave_('label_' + regNo + '_' + (n + 1) + '.jpg', 'image/jpeg', x); });
  withLock_(function () {
    var old = dbGet('LabelImages', 'i_' + regNo);
    dbPut('LabelImages', { id: 'i_' + regNo, regNo: regNo, pages: ids, thumb: thumb, source: p.upload ? 'upload' : f.source, url: p.upload ? (f ? f.url : '') : f.url, at: Date.now() });
    if (old) old.pages.forEach(function (id) { try { fileTrash_(id); } catch (e) { console.error('label picture: ' + e); } });
  });
  return { ok: true };
}
