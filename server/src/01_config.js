/**
 * Server for the pest-control app. Runs on Google Apps Script (V8).
 * server/Code.gs is generated from server/src by `npm run build`; edit the sources.
 *
 * Script properties (Project settings > Script properties):
 *   ANTHROPIC_API_KEY       optional; without it photo identification is manual
 *   ADMIN_EMAIL             optional; default is the account that deployed the script
 *   APP_URL                 optional; link to the site, used in emails
 *   SUBSCRIPTION_ENFORCED   'true' blocks users without a valid subscription (later phase)
 *   CLAUDE_PHOTO_MODEL      optional; model for photo identification, default PHOTO_MODEL below
 *   GEMINI_API_KEY          optional; free key from Google AI Studio for the findings analysis
 *   GEMINI_MODEL, GEMINI_SEARCH_MODEL   optional; defaults below
 *   CLAUDE_MODEL            optional; model for labels, course files and Ministry updates, default MODEL below
 */
var CONFIG = {
  VERSION: '1.1.0',
  PHOTO_MODEL: 'claude-haiku-5-5',
  MODEL: 'claude-opus-5-6',
  GEMINI_MODEL: 'gemini-3.8-flash',
  GEMINI_SEARCH_MODEL: 'gemini-2.5-flash-lite', // of the free models, the one whose Google Search grounding is free too (checked 2026-12-31)
  VAT: 18,
  REGISTRY_RESOURCE: '2d741cd4-9c54-492c-8607-933deddb3094',
  LICENSED_RESOURCE: '4941fd97-9f9f-4e45-b117-9f71735e9845',
  CKAN: 'https://data.gov.il/api/3/action/datastore_search',
  LABEL_HOST: 'https://documents.sviva.gov.il/',
  SESSION_DAYS: 30,
  TRIAL_DAYS: 30,
  NEW_PRODUCT_DAYS: 120,
  STALE_REGISTRY_DAYS: 7,
  POISON_CENTER: '04-7771900',
  MAX_PHOTO_B64: 6000000,
  MAX_CELL: 45000, // a Sheets cell holds up to 50,000 characters
  DAILY_CODE_LIMIT: 70
};

var LICENSES = {
  home: ['מדביר בדירות', 'Home pest controller'],
  structures_open: ['מדביר במבנים ובשטח פתוח', 'Structures and open areas'],
  structures_insects: ['מבנים ושטח פתוח, מוגבל לחרקים', 'Structures and open areas, insects only'],
  structures_rodents: ['מבנים ושטח פתוח, מוגבל למכרסמים', 'Structures and open areas, rodents only'],
  fumigation: ['מדביר באיוד (מדביר בייעוד)', 'Fumigation (designated)'],
  military: ['מדביר צבאי', 'Military pest controller'],
  special: ['היתר מיוחד', 'Special permit']
};

var SITES = {
  apartment: ['דירת מגורים', 'Apartment'],
  house: ['בית פרטי', 'Private house'],
  yard: ['חצר צמודה לדירה או לבית', 'Yard adjacent to a home'],
  shared_building: ['רכוש משותף בבניין', 'Shared areas of a building'],
  office: ['משרד', 'Office'],
  food_business: ['מסעדה או עסק מזון', 'Restaurant or food business'],
  commercial: ['חנות או עסק אחר', 'Shop or other business'],
  warehouse: ['מחסן או מפעל', 'Warehouse or factory'],
  institution: ['מוסד ציבורי, חינוך או בריאות', 'Public, school or health institution'],
  open_area: ['שטח פתוח', 'Open area'],
  military_base: ['מחנה צה"ל', 'IDF base']
};

/** What each user may do. Only an administrator sees the admin screen. */
var ROLES = {
  admin: ['Admin, גישה מלאה', 'Admin, full access'],
  operator: ['מדביר ברישיון', 'Licensed controller'],
  surveyor: ['סוקר', 'Surveyor']
};

/** Subscription structure only. A payment provider plugs into subscriptionActivate_(). */
var PLANS = {
  trial: { name: ['ניסיון', 'Trial'], priceIls: 0, months: 1 },
  monthly: { name: ['חודשי', 'Monthly'], priceIls: null, months: 1 },
  yearly: { name: ['שנתי', 'Yearly'], priceIls: null, months: 12 }
};

function prop_(key, fallback) {
  var v = PropertiesService.getScriptProperties().getProperty(key);
  return v === null || v === undefined || v === '' ? fallback : v;
}
function setProp_(key, value) { PropertiesService.getScriptProperties().setProperty(key, String(value)); }
function adminEmail_() {
  return String(prop_('ADMIN_EMAIL', '') || Session.getEffectiveUser().getEmail()).trim().toLowerCase();
}
