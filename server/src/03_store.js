/**
 * A small document store on a private Google Sheet, one tab per table:
 *   id | owner | parent | updated | json in up to four cells
 * Text typed by users lives only inside the JSON cell, so it can never become a formula.
 */
var TABLES = ['Users', 'Sessions', 'Clients', 'Visits', 'Photos', 'Logs', 'Products', 'Labels', 'Restrictions', 'Updates', 'Sources', 'Jobs', 'Knowledge', 'LabelImages', 'Payments'];
var PARTS = 4;
var COLS = 4 + PARTS;
var book_ = null;

function book() {
  if (book_) return book_;
  var id = prop_('DB_ID', '');
  if (!id) fail_('not_ready', 'השרת עוד לא הוגדר: יש להריץ את הפונקציה setup', 'The server is not set up yet: run the setup function');
  book_ = SpreadsheetApp.openById(id);
  return book_;
}
function sheet_(table) {
  var s = book().getSheetByName(table);
  if (s) return s;
  if (TABLES.indexOf(table) < 0) throw new Error('missing table ' + table);
  return sheetNew_(table); // a table added by a newer version
}
function sheetNew_(table) {
  var s = book().insertSheet(table);
  s.getRange(1, 1, 1, COLS).setValues([['id', 'owner', 'parent', 'updated', 'json1', 'json2', 'json3', 'json4']]);
  return s;
}
function meta_(table) {
  var s = sheet_(table), last = s.getLastRow();
  if (last < 2) return [];
  return s.getRange(2, 1, last - 1, 4).getValues().map(function (r, i) {
    return { row: i + 2, id: String(r[0]), owner: String(r[1]), parent: String(r[2]), updated: Number(r[3]) };
  });
}
function readRows_(table, metas) {
  if (!metas.length) return [];
  var s = sheet_(table), out = [], i = 0;
  while (i < metas.length) { // read neighbouring rows in one call
    var j = i;
    while (j + 1 < metas.length && metas[j + 1].row - metas[j].row <= 5) j++;
    var first = metas[i].row, vals = s.getRange(first, 5, metas[j].row - first + 1, PARTS).getValues();
    for (var k = i; k <= j; k++) {
      var o = decode_(vals[metas[k].row - first]);
      o.id = metas[k].id; o.updated = metas[k].updated; o.owner = metas[k].owner;
      out.push(o);
    }
    i = j + 1;
  }
  return out;
}
/** filter: {owner, parent}; both optional. */
function dbFind(table, filter) {
  filter = filter || {};
  return readRows_(table, meta_(table).filter(function (m) {
    return (filter.owner === undefined || m.owner === filter.owner) && (filter.parent === undefined || m.parent === filter.parent);
  }));
}
function dbMeta(table, id) { return meta_(table).filter(function (m) { return m.id === id; })[0] || null; }
function dbGet(table, id) { var m = dbMeta(table, String(id)); return m ? readRows_(table, [m])[0] : null; }
/** The record, only if it belongs to this user or the user is an administrator. Every user-facing read goes through here. */
function dbOwn(table, id, u) {
  var m = dbMeta(table, String(id));
  if (!m || (m.owner !== u.id && u.role !== 'admin')) fail_('not_found', 'הרשומה לא נמצאה', 'Record not found');
  return readRows_(table, [m])[0];
}
/** JSON split over PARTS cells. The leading | keeps Sheets from reading a part as a formula or a number. */
function encode_(obj) {
  var copy = {}, out = [];
  Object.keys(obj).forEach(function (k) { if (k !== 'id' && k !== 'updated' && k !== 'owner') copy[k] = obj[k]; });
  var json = JSON.stringify(copy);
  if (json.length > CONFIG.MAX_CELL * PARTS) fail_('too_big', 'הרשומה גדולה מדי. קצרו את הטקסט או פצלו לשני ביקורים', 'The record is too large. Shorten the text or split it into two visits');
  for (var i = 0; i < PARTS; i++) { var c = json.slice(i * CONFIG.MAX_CELL, (i + 1) * CONFIG.MAX_CELL); out.push(c ? '|' + c : ''); }
  return out;
}
function decode_(cells) { return JSON.parse(cells.map(function (c) { return String(c).slice(1); }).join('')); }
/** Insert or replace. Call inside withLock_. */
function dbPut(table, obj, owner, parent) {
  var s = sheet_(table), m = dbMeta(table, obj.id), now = Date.now(), cells = encode_(obj);
  var row = m ? m.row : s.getLastRow() + 1;
  s.getRange(row, 1, 1, COLS).setValues([[obj.id, m && owner === undefined ? m.owner : owner || '', m && parent === undefined ? m.parent : parent || '', now].concat(cells)]);
  obj.updated = now;
  return obj;
}
/** Replace a whole table in one write. For the product registry. */
function dbReplaceAll(table, objs) {
  var s = sheet_(table), last = s.getLastRow(), now = Date.now();
  var rows = objs.map(function (o) { return [o.id, '', '', now].concat(encode_(o)); });
  if (rows.length) s.getRange(2, 1, rows.length, COLS).setValues(rows);
  if (last - 1 > rows.length) s.deleteRows(rows.length + 2, last - 1 - rows.length);
}
/** Append many new records in one write. */
function dbAddMany(table, objs) {
  if (!objs.length) return;
  var s = sheet_(table), now = Date.now();
  s.getRange(s.getLastRow() + 1, 1, objs.length, COLS).setValues(objs.map(function (o) { return [o.id, '', '', now].concat(encode_(o)); }));
}
function dbDelete(table, id) { var m = dbMeta(table, id); if (m) sheet_(table).deleteRow(m.row); }

/* ---- files: private Drive folder, reachable only through the server ---- */
function folder_() { return DriveApp.getFolderById(prop_('FILES_ID', '')); }
function fileSave_(name, mime, b64) { return folder_().createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, name)).getId(); }
function fileB64_(id) { return Utilities.base64Encode(DriveApp.getFileById(id).getBlob().getBytes()); }
function fileTrash_(id) { DriveApp.getFileById(id).setTrashed(true); }
