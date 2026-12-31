/**
 * Built-in library: short statements written from the operator's course material, reviewed by a person before release.
 * They join the plan and the photo prompt like approved Drive files, with the name of the source. No doses here.
 * Prevention and treatment lines become steps the operator must tick, so only add what 06_knowledge.js does not already say.
 */
var LIBRARY = [];
function lib_(src, pestIds, rows) { rows.forEach(function (r) { LIBRARY.push({ src: src, pestIds: pestIds, kind: r[0], he: r[1], en: r[2] }); }); }

lib_('סיכום מקוצר - תיקנים', ['american_cockroach'], [
  ['identify', 'בוגר חום אדמדם ומכונף, עם פס צהבהב בשולי הלוח שמכסה את הראש. הנימפה חומה אדמדמה אחידה', 'Winged reddish-brown adult with a yellowish margin on the shield over the head. Nymphs are uniform reddish brown'],
  ['identify', 'הגללים שחורים, מוצקים וניתנים להרמה, כמו פלפל גרוס גס. יש להבדיל אותם מגללי עכבר', 'Droppings are black, solid and can be picked up, like coarse ground pepper. Tell them apart from mouse droppings'],
  ['prevention', 'להתקין פס אטימה מתחת לדלת ומחסום אל-חוזר בצנרת הביוב', 'Fit a door-bottom seal and a non-return barrier in the sewer line'],
  ['chemical', 'קו ההגנה הראשון הוא שוחות, נקזים והיקף המבנה. הטיפול בתוך הבית הוא קו שני', 'Manholes, drains and the building perimeter come first. Indoor treatment is the second line'],
  ['chemical', 'תיק הביצים אטום לתכשירים, ולכן יש לתכנן ביקורת אחרי בקיעה', 'The egg case is sealed against products, so plan a check after hatching']
]);
lib_('סיכום מקוצר - תיקנים', ['german_cockroach'], [
  ['identify', 'בנגיעות נמוכה הצואה נראית כמריחה כהה על המשטח ואי אפשר להרים אותה', 'In a low infestation the droppings look like dark smears that cannot be picked up'],
  ['treatment', 'לסרוק בפנס אזורי מנועים, סדקים וחריצים ולסמן כל מוקד לפני בחירת תכשיר', 'Search motor areas, cracks and crevices with a torch and mark each focus before choosing a product']
]);
lib_('סיכום מקוצר - תיקנים', ['brown_banded_cockroach'], [
  ['identify', 'מוצאים אותו במקומות יבשים: ארונות בגדים, ספריות וארונות מטבח, ולא דווקא ליד מים', 'Found in dry places such as wardrobes, bookcases and kitchen cupboards, not necessarily near water']
]);
lib_('סיכום מקוצר - תיקנים', ['american_cockroach', 'german_cockroach', 'brown_banded_cockroach'], [
  ['chemical', 'להתאים את התכשיר למשטח: על קרמיקה חלקה מתאימים תחליבים, ועל טיח או בטון סופג מתאים תרכיז רחיף', 'Match the product to the surface: emulsions suit smooth tiles, suspensions suit absorbent plaster or concrete'],
  ['chemical', 'תיקנים שנראים ביום מעידים על צפיפות, הפרעה או מחסור במזון. יש לבדוק מוקד נסתר', 'Roaches seen by day point to crowding, disturbance or lack of food. Look for a hidden focus']
]);

lib_('סיכום מקוצר - פשפש מיטה', ['bed_bug'], [
  ['identify', 'גוף שטוח בצבע צהבהב עד חום כהה, 1 עד 5 מ"מ, בלי כנפיים, עם מחושים בני 4 פרקים', 'Flat body, yellowish to dark brown, 1 to 5 mm, wingless, with 4-segment antennae'],
  ['identify', 'ריח אופייני וכתמי צואה על קירות מעבר למיטה מעידים על נגיעות גבוהה', 'A typical smell and faecal spots on walls beyond the bed point to a high infestation'],
  ['identify', 'לפני אישור הזיהוי לשלול גרד ממקור רפואי ועקיצות של פרעושים, יתושים, זבובי חול או קרציונים', 'Before confirming, rule out medical itching and bites from fleas, mosquitoes, sand flies or mites'],
  ['prevention', 'לבדוק רהיטים וחפצים מיד שנייה, ומזוודות אחרי נסיעה, לפני שמכניסים אותם לבית', 'Inspect second-hand items, and luggage after travel, before bringing them in'],
  ['prevention', 'במלון או בבניין לבדוק גם את החדרים משני הצדדים, מעל ומתחת', 'In a hotel or block, also check the rooms on both sides, above and below'],
  ['chemical', 'לנתק מהחשמל מיטות מתכווננות ומכשירים סמוכים לפני יישום תכשיר', 'Disconnect adjustable beds and nearby devices from power before applying a product'],
  ['chemical', 'לא לרסס מזרנים, מצעים וריפודים. אמצעים לא מתאימים עלולים לפזר את הנגיעות', 'Do not spray mattresses, bedding or upholstery. Unsuitable means may spread the infestation']
]);

lib_('סיכום מקוצר - פרעושים', ['fleas'], [
  ['identify', 'גוף כהה פחוס מהצדדים, בלי כנפיים, עם רגליים אחוריות ארוכות לקפיצה. פשפש המיטה פחוס מלמעלה ולא קופץ', 'Dark, wingless body flattened from the sides, with long jumping hind legs. A bed bug is flat from above and does not jump'],
  ['identify', 'הבוגרים הם רק כ-5 אחוזים מהאוכלוסייה. השאר נמצאים בשטיחים, במרבצים ובשכבת הקרקע העליונה', 'Adults are only about 5 percent of the population. The rest are in carpets, resting places and topsoil'],
  ['prevention', 'לכסות ארגזי חול ולפנות חפצים ופסולת ממקלטים וממחסנים', 'Cover sandboxes and clear objects and waste from shelters and storerooms'],
  ['treatment', 'לבדוק את השטח בהליכה עם גרביים או סרבל לבנים ולסמן היכן עולים פרעושים', 'Check the area by walking in white socks or overalls and mark where fleas climb on'],
  ['treatment', 'להעביר את תכולת השואב לשקית סגורה מיד אחרי השאיבה ולסלק אותה', 'Empty the vacuum into a closed bag right after use and dispose of it'],
  ['chemical', 'תכשיר שמכיל גם מווסת גידול עדיף, כי הוא פועל על הדרגות הצעירות', 'A product that also contains a growth regulator is better, because it acts on the young stages'],
  ['chemical', 'הגלמים עמידים לתכשיר. יש להודיע ללקוח מראש על ביקור נוסף כעבור כשבועיים', 'Pupae survive the product. Tell the client in advance about a second visit after about two weeks'],
  ['safety', 'לא לרסס חול בארגז שילדים משחקים בו, ולא ספות, מזרנים או מקום ישיבה ושכיבה', 'Do not spray sand children play in, or sofas, mattresses and places for sitting or lying']
]);

lib_('סיכום מקוצר - קרציות, קרציונים ואקריות', ['ticks'], [
  ['identify', 'בקרציה קשה חלקי הפה בולטים קדימה ונראים מלמעלה. בקרצינה רכה הם מוסתרים מתחת לגוף', 'In a hard tick the mouthparts project forward and show from above. In a soft tick they are hidden under the body'],
  ['identify', 'קרצינת המערות חיה בקרקע של מערות, בונקרים וחללים מתחת למבנים', 'The cave tick lives in the soil of caves, bunkers and voids under buildings'],
  ['treatment', 'לגרור בד בהיר ומחוספס על הקרקע והצמחייה הנמוכה, ולספור את הקרציות שנצמדו', 'Drag a light rough cloth over soil and low plants, and count the ticks that cling to it'],
  ['chemical', 'לטפל גם בקירות ובצמחייה הנמוכה שסביב המרבץ, לא רק ברצפה, לפי התווית', 'Treat walls and low vegetation around the resting place too, not only the floor, as the label says'],
  ['safety', 'להסיר קרציה בפינצטה מחודדת, קרוב לעור ובמשיכה ישרה. לא לסובב, לשרוף או למרוח עליה חומר', 'Remove a tick with pointed tweezers, close to the skin, pulling straight. Do not twist, burn or coat it'],
  ['safety', 'לא לשבת או לשכב במערה או בחלל החשודים בקרצינות. לעבוד בביגוד סגור, מגפיים ודוחה קרציות', 'Do not sit or lie in a cave or void with suspected soft ticks. Wear closed clothing, boots and repellent']
]);
lib_('סיכום מקוצר - קרציות, קרציונים ואקריות', ['bird_rodent_mites'], [
  ['identify', 'התלונה האופיינית היא עקיצות לא מוסברות ליד חלון, מזגן או עליית גג, בעיקר ממאי עד יולי', 'The typical complaint is unexplained bites near a window, air conditioner or attic, mostly May to July']
]);
lib_('סיכום מקוצר - קרציות, קרציונים ואקריות', ['dust_mite'], [
  ['prevention', 'לצמצם שטיחים, וילונות וריפודים בחדר השינה', 'Reduce carpets, curtains and upholstery in the bedroom'],
  ['treatment', 'לנקות את מסנני המזגן, ולכבס או להקפיא צעצועי בד', 'Clean air-conditioner filters, and wash or freeze fabric toys']
]);

lib_('סיכום מקוצר - נמלים', ['ants'], [
  ['identify', 'לנמלה מכונפת מחושים מכופפים ומותניים צרים. לטרמיט מכונף מחושים ישרים ובטן רחבה בלי מותניים', 'A winged ant has elbowed antennae and a narrow waist. A winged termite has straight antennae and no waist'],
  ['treatment', 'לבקר בשעה שבה הלקוח רואה פעילות, ולבדוק מתחת לאבנים, לעציצים ולאורך צנרת השקיה', 'Visit when the client sees activity, and check under stones, pots and along irrigation pipes'],
  ['chemical', 'להניח פיתיון גרגירי על השביל, במקום יבש, ולא להשקות אחרי הפיזור', 'Place granular bait on the trail in a dry spot, and do not irrigate afterwards'],
  ['chemical', 'לרסס רק קן שנמצא, ישירות לפתח, כשרוב הנמלים בפנים', 'Spray only a nest you have found, into its opening, when most ants are inside']
]);
lib_('סיכום מקוצר - נמלים', ['little_fire_ant'], [
  ['identify', 'אין תלולית קרקע. הנמלים איטיות ומופיעות במקבצים יותר מאשר בשיירה, גם על עצים, בעציצים ובתיבות חשמל', 'No soil mound. The ants are slow and appear in clusters more than trails, also in trees, pots and electric boxes'],
  ['treatment', 'לבדוק את מקלות הפיתיון אחרי 30 עד 60 דקות, להרים בעדינות, ולאסוף את כולם מהשטח בסיום', 'Check the bait sticks after 30 to 60 minutes, lift gently, and collect all of them from the site at the end'],
  ['chemical', 'בקן יש כמה מלכות, ולכן צריך טיפול עקבי ובדיקות חוזרות גם אחרי ירידה בפעילות', 'Nests have several queens, so treat consistently and recheck even after activity drops'],
  ['safety', 'העקיצה דומה לכוויה, ובחיות מחמד עקיצה באזור העין עלולה לפגוע בראייה', 'The sting feels like a burn, and in pets a sting near the eye may harm sight']
]);

lib_('סיכום מקוצר - צרעות', ['wasps'], [
  ['identify', 'צרעה מזרחית: חום אדמדם, 2 עד 3 ס"מ, כתם צהוב בראש ופס צהוב בבטן. מקננת בחור בקרקע, בקיר או בעץ', 'Oriental hornet: reddish brown, 2 to 3 cm, yellow patch on the head and yellow band on the abdomen. Nests in a hole in soil, wall or tree'],
  ['identify', 'צרעה גרמנית: צהובה עם כתמים שחורים, מחושים שחורים ובטן קטומה מלפנים', 'German wasp: yellow with black marks, black antennae and an abdomen cut square at the front'],
  ['identify', 'צרעת הפלך: מחושים צהובים, בטן מחודדת משני הצדדים וקן נייר פתוח של חלה אחת. פחות תוקפנית', 'Paper wasp: yellow antennae, abdomen tapered at both ends and an open single-comb paper nest. Less aggressive'],
  ['treatment', 'לעקוב בצהריים, בשיא הפעילות, אחרי מסלול התעופה עד לפתח הקן', 'Follow the flight path to the nest opening at midday, when activity peaks'],
  ['treatment', 'להציב מלכודות משיכה עם פיתיון בשרי ללא רעל', 'Set attractant traps with non-toxic meat bait'],
  ['chemical', 'לטפל בקן אחרי רדת החשכה, כשהצרעות בפנים. לא בזמן פעילות דבורים, ליד כוורת או על צמח פורח', 'Treat the nest after dark, when the wasps are inside. Not while bees are active, near a hive or on flowering plants']
]);
lib_('סיכום מקוצר - דבורים', ['honey_bee'], [
  ['identify', 'גוף שעיר, הפועלת כ-15 מ"מ. הקן פעיל כל השנה, ולא רק מהאביב עד הסתיו כמו אצל צרעות', 'Hairy body, workers about 15 mm. The nest is active all year, not only spring to autumn as with wasps'],
  ['safety', 'דבורים בדרך כלל אינן תוקפות אם לא מפריעים להן. לא לנער את הנחיל ולא לחסום את הפתח', 'Bees usually do not attack when left alone. Do not shake the swarm or block its opening']
]);

lib_('סיכום מקוצר - זבובאים', ['mosquitoes'], [
  ['identify', 'יתוש הנמר האסייתי: פסים שחורים ולבנים, עוקץ ביום ומתפתח בכלי מים קטנים. קולקס ואנופלס פעילים בלילה', 'Asian tiger mosquito: black and white stripes, bites by day, breeds in small containers. Culex and Anopheles are active at night'],
  ['identify', 'זחלי קולקס ואדס תלויים בזווית לפני המים. זחל אנופלס שוכב במקביל להם', 'Culex and Aedes larvae hang at an angle to the water surface. An Anopheles larva lies parallel to it'],
  ['treatment', 'לדגום מים במצקת ולרשום את דרגת הזחלים. דרגה 3 עד 4 או גלמים מחייבים טיפול מיידי', 'Sample water with a dipper and record the larval stage. Stages 3 to 4 or pupae need immediate treatment'],
  ['chemical', 'BTI פוגע בזחלים ולא בגלמים, ויעילותו יורדת במים עם הרבה חומר אורגני', 'BTI acts on larvae, not pupae, and works less well in water rich in organic matter'],
  ['chemical', 'במקווה מים טבעי או בעל ערך אקולוגי יש לברר עם המשרד להגנת הסביבה אילו תכשירים מותרים', 'For natural or ecologically valuable water, check with the Ministry which products are allowed'],
  ['chemical', 'לא להשתמש בגמבוזיות. דגים מתאימים רק לבריכה מלאכותית שמנותקת ממים טבעיים', 'Do not use Gambusia. Fish suit only an artificial pond cut off from natural water']
]);
lib_('סיכום מקוצר - זבובאים', ['house_fly'], [
  ['identify', 'זבוב הבית אפור, 5 עד 7 מ"מ, עם 4 פסים כהים על החזה', 'The house fly is grey, 5 to 7 mm, with 4 dark stripes on the thorax'],
  ['identify', 'גוף ירוק או כחול מתכתי מעיד על זבובי בשר ועל פגר או בשר סמוך. זבובוני תסיסה מעידים על פרי או משקה תוסס', 'A metallic green or blue body means blow flies and nearby carrion or meat. Fruit flies mean fermenting fruit or drink'],
  ['treatment', 'להפוך ערמות זבל מדי כמה ימים או לכסות אותן בפלסטיק שחור כדי להעלות את החום', 'Turn manure heaps every few days or cover them with black plastic to raise the heat'],
  ['chemical', 'לרסס רק משטחים שהזבובים נחים עליהם, ולא לאוויר או לחלל החדר', 'Spray only surfaces where flies rest, not the air or the room space'],
  ['chemical', 'גלמים כמעט אינם מגיבים לתכשיר, ולכן יש לפנות קודם את מצע הרבייה', 'Pupae hardly respond to products, so remove the breeding material first']
]);
lib_('סיכום מקוצר - זבובאים', ['sand_fly'], [
  ['identify', 'נע בדילוגים נמוכים קרוב למשטחים ומסתתר ביום בסדקים ובמחילות. העונה היא אפריל עד נובמבר', 'Moves in low hops close to surfaces and hides by day in cracks and burrows. The season is April to November']
]);

lib_('סיכום מקוצר - פסוקאים', ['psocids_mites'], [
  ['identify', 'פסוקאים נבדלים מקרציונים ב-6 רגליים. דומות להם גם נימפות צעירות של פשפש מיטה או תיקן', 'Psocids differ from mites by having 6 legs. Young bed bug or cockroach nymphs also look similar'],
  ['identify', 'מופע המוני על קיר מעיד על רטיבות: נזילה, חדר רחצה או טיח שלא התייבש בבניין חדש', 'Large numbers on a wall point to damp: a leak, a bathroom or plaster still drying in a new building'],
  ['treatment', 'לאתר את מקור הרטיבות ולתקן אותו. בלי זה הפסוקאים יחזרו', 'Find and repair the source of damp. Without this, psocids return'],
  ['chemical', 'ריסוס הוא אמצעי אחרון ואינו פותר את הלחות', 'Spraying is a last resort and does not solve the damp']
]);

lib_('סיכום מקוצר - מזיקי מחסן', ['pantry_moth', 'stored_beetle'], [
  ['treatment', 'לתלות מלכודות לעשים בגובה העיניים, ולהניח מלכודות לחיפושיות על הרצפה ובפינות', 'Hang moth traps at eye level, and place beetle traps on the floor and in corners'],
  ['treatment', 'במקום מאובק להעדיף מלכודות בור או להחליף מלכודות דבק לעתים קרובות', 'In dusty places prefer pitfall traps or replace glue traps often'],
  ['chemical', 'במפעל או במחסן מזון, ערפול או איוד מחייבים מדביר עם רישיון מתאים', 'In a food plant or warehouse, fogging or fumigation needs a controller with the right licence']
]);
lib_('סיכום מקוצר - מזיקי מחסן', ['silverfish'], [
  ['identify', 'חסר כנפיים, עם 3 זיפים ארוכים בקצה הגוף. הצבע הכסוף מופיע רק אחרי הנשל השלישי', 'Wingless, with 3 long bristles at the tail. The silver colour appears only after the third moult']
]);
lib_('סיכום מקוצר - מזיקי מחסן', ['clothes_moth'], [
  ['prevention', 'לאוורר ארונות, לנער בגדים ולחשוף אותם לאור שמש', 'Air wardrobes, shake clothes and expose them to sunlight']
]);
lib_('סיכום מקוצר - מזיקי מחסן', ['carpet_beetle'], [
  ['identify', 'הזחלים בורחים מאור, ובמגע מתחזים למתים', 'Larvae avoid light and play dead when touched']
]);

lib_('טרמיטים בדירות, יוני 2026', ['termites'], [
  ['identify', 'צואה שנראית כמו גרגרי חול, או עץ שנראה שלם וקורס במגע', 'Droppings like grains of sand, or wood that looks whole but collapses when touched'],
  ['identify', 'טרמיט פורמוסי: צבע בהיר והרבה חיילים. המעוף ביוני ויולי בתחילת הערב, ועד כה אותר באזור פתח תקווה', 'Formosan termite: pale, many soldiers. Swarms in June and July in early evening, so far found around Petah Tikva'],
  ['prevention', 'לפנות עצים יבשים ופסולת עץ מסביב לבית, ולסתום סדקים ופתחים', 'Clear dead trees and wood waste around the house, and seal cracks and openings'],
  ['treatment', 'לחשוף את הקירות החיצוניים ולחפש תעלות בוץ, גם על עצים ופרגולות', 'Expose the outer walls and look for mud tubes, also on trees and pergolas'],
  ['chemical', 'מחסום כימי ופיתיון מתאימים לטרמיטי קרקע. בטרמיטי עץ יבש מטפלים בעץ עצמו', 'Soil barriers and bait suit subterranean termites. For drywood termites, treat the wood itself']
]);

lib_('סיכום מקוצר - חולדות ועכבר', ['brown_rat', 'black_rat', 'house_mouse'], [
  ['identify', 'גללים טריים שחורים, מבריקים ורכים. גללים ישנים יבשים', 'Fresh droppings are black, shiny and soft. Old ones are dry'],
  ['identify', 'כתמי שומן כהים לאורך קיר מסמנים מסלול קבוע', 'Dark grease marks along a wall show a regular run'],
  ['chemical', 'לא להניח בלוקים בתוך מחילה, המכרסמים דוחפים אותם החוצה', 'Do not put blocks inside a burrow, rodents push them out'],
  ['chemical', 'אם הפיתיון לא נאכל, לבדוק קודם מזון חלופי ומיקום לא נכון של התחנות', 'If bait is not eaten, first check for other food and wrong station placement']
]);
lib_('סיכום מקוצר - חולדות ועכבר', ['brown_rat'], [
  ['identify', 'שקיעת קרקע או אבני ריצוף ליד קו ביוב מעידה על מחילות של חולדת החוף', 'Sunken soil or paving near a sewer line points to brown rat burrows'],
  ['treatment', 'לסתום את פתחי המחילות בבוקר ולבדוק בערב. פתח שנפתח שוב הוא פעיל', 'Block burrow openings in the morning and check in the evening. A reopened hole is active']
]);
lib_('סיכום מקוצר - חולדות ועכבר', ['house_mouse'], [
  ['identify', 'תחום הפעילות קטן, בדרך כלל 3 עד 10 מטרים, ולכן הקן קרוב לסימנים', 'The home range is small, usually 3 to 10 metres, so the nest is close to the signs'],
  ['treatment', 'מלכודות דבק מתאימות לעכברים בלבד, חולדה בוגרת משתחררת מהן', 'Glue traps suit mice only, an adult rat breaks free']
]);

lib_('תהלוכן האורן, נובמבר 2026', ['pine_processionary'], [
  ['identify', 'קבוצות מחטים חומות-צהבהבות מנובמבר עד דצמבר הן סימן מוקדם. קן קבוע לבן וצפוף נראה מדצמבר עד מרץ', 'Yellow-brown needle clusters in November and December are an early sign. The dense white nest shows from December to March'],
  ['identify', 'דובון הקורים דומה, אבל שערותיו אינן ניתקות ואינן נשארות בקרקע', 'The web-spinning tiger moth caterpillar (Ocnogyna) looks similar, but its hairs do not break off or stay in the soil'],
  ['treatment', 'לקצץ ענפים עם קינים עד אמצע ינואר, לפני שמופיעות השערות הצורבות, ולהשמיד באותו יום', 'Cut branches with nests by mid-January, before the stinging hairs appear, and destroy them the same day'],
  ['treatment', 'כשהזחלים יורדים להתגלם: להרחיק אנשים, להרטיב את הקרקע ולתת להם להיכנס אליה', 'When caterpillars descend to pupate: keep people away, wet the soil and let them enter it'],
  ['chemical', 'לא לרסס זחלים שיורדים מהעץ. הריסוס מפזר את השערות הצורבות ומחמיר את המפגע', 'Do not spray caterpillars leaving the tree. It scatters the stinging hairs and makes the hazard worse'],
  ['chemical', 'ביישוב השיטה המרכזית היא הזרקה לגזע, מאמצע נובמבר עד סוף דצמבר, לפי התווית', 'In built areas the main method is trunk injection, mid-November to the end of December, as the label says'],
  ['safety', 'השערות נשארות ארסיות שנים בקינים ישנים ובקרקע. נדרשים חליפה, כפפות, מסכה ומשקפי מגן', 'The hairs stay venomous for years in old nests and soil. Wear a suit, gloves, mask and goggles']
]);

lib_('סיכום מקוצר - עופות', ['pest_birds'], [
  ['identify', 'קן יונה הוא זרדים בודדים שדבוקים בלשלשת, על משטח צר, גבוה ומוגן מגשם', 'A pigeon nest is a few twigs stuck with droppings, on a narrow, high ledge sheltered from rain'],
  ['identify', 'צוצלת היא יונה קטנה שמקננת בחצרות, ואינה ברשימת המזיקים', 'The laughing dove is a small dove that nests in yards, and is not on the pest list']
]);
lib_('כלל בטיחות', ['wasps', 'honey_bee', 'little_fire_ant'], [
  ['safety', 'קוצר נשימה או נפיחות נרחבת אחרי עקיצה מחייבים קריאה מיידית למד"א 101', 'Trouble breathing or widespread swelling after a sting means calling emergency services at once, 101']
]);

/* ---- from the full presentations ---- */
lib_('מצגת נמלים, נובמבר 2026', ['little_fire_ant'], [
  ['identify', 'כתומה אחידה, כ-1.5 מ"מ, גוף עמום ולא מבריק, ונופלת בקלות ממקל כשמנערים אותו. מורית פרעה צהבהבה עם קצה בטן שחור, מהירה ונאחזת', 'Uniform orange, about 1.5 mm, dull body, drops easily when the stick is shaken. The pharaoh ant is yellowish with a black abdomen tip, fast and clings on'],
  ['identify', 'בבינוקולר: מחוש של 11 פרקים עם אלה של 2, תלמים עמוקים בראש, שני קוצים ארוכים בחזה וגבעולון מרובע', 'Under a microscope: 11-segment antenna with a 2-segment club, deep grooves on the head, two long spines on the thorax and a square waist node'],
  ['prevention', 'לבודד עציץ חדש על משטח מרוצף ולבדוק אותו בפיתיון לפני שתילה', 'Keep a new plant on a paved surface and check it with bait before planting'],
  ['chemical', 'אסור לרסס או לאבק נגד נמלת האש הקטנה. רק פיתיון שרשום לה: גרגירים בחוץ, ג\'ל בתוך הבית, על עצים ובמקום לח', 'Never spray or dust against the little fire ant. Only bait registered for it: granules outdoors, gel indoors, on trees and in damp spots'],
  ['chemical', 'לטפל בכל החצר באותו יום. להפסיק השקיה מיומיים לפני פיזור הגרגירים ועד יומיים אחריו', 'Treat the whole yard on the same day. Stop irrigation from two days before spreading granules until two days after'],
  ['chemical', 'לפזר גרגירים דק ואחיד, בלי ערמות, בבוקר מוקדם או אחר הצהריים. לא לנקות ליד נקודות ג\'ל כשבועיים', 'Spread granules thin and even, no piles, early morning or late afternoon. Do not clean near gel spots for about two weeks'],
  ['chemical', 'לנטר שוב אחרי 3 עד 4 שבועות. אם יש עדיין נמלים, לחזור על הטיפול ורצוי עם חומר פעיל אחר', 'Monitor again after 3 to 4 weeks. If ants remain, repeat, preferably with a different active ingredient']
]);
lib_('מצגת נמלים, נובמבר 2026', ['ants'], [
  ['identify', 'מורית פרעה: 1.5 עד 2 מ"מ, צהבהבה עם קצה בטן כהה, בתוך מבנים, במטבחים ובחדרי רחצה', 'Pharaoh ant: 1.5 to 2 mm, yellowish with a dark abdomen tip, indoors, in kitchens and bathrooms'],
  ['identify', 'קמפונית: נמלה גדולה, 6 עד 14 מ"מ, פעילה בלילה ומשאירה נסורת גסה עם חלקי חרקים. היא חופרת בעץ לח ואינה אוכלת אותו', 'Carpenter ant: large, 6 to 14 mm, active at night, leaves coarse sawdust with insect parts. It digs in damp wood but does not eat it'],
  ['identify', 'נמלת הקציר: 4 עד 12 מ"מ, קן בקרקע עם טבעת קליפות זרעים סביב הפתח', 'Harvester ant: 4 to 12 mm, soil nest with a ring of seed husks around the opening'],
  ['identify', 'נמלים עם ראש ענקי בצורת לב לצד נמלים קטנות עלולות להיות אסמית גדולת-ראש, מין פולש שאותר בחיפה ב-2026. לאסוף דגימה עם נמלים גדולות ולדווח למשרד', 'Ants with a huge heart-shaped head beside small ones may be the big-headed ant, an invasive species found in Haifa in 2026. Collect a sample with the large ants and report to the Ministry'],
  ['treatment', 'לגזום ענפים שנוגעים בבניין ולהרחיק עציצים, כדי לנתק את דרך הכניסה', 'Trim branches touching the building and move pots away to cut the way in'],
  ['chemical', 'לא לרסס מורית פרעה או מינים אחרים שמתפצלים. הריסוס מפזר את המושבה, ולכן משתמשים רק בג\'ל', 'Do not spray pharaoh ants or other splitting species. Spraying scatters the colony, so use gel only'],
  ['chemical', 'בקמפונית לאתר את קן האם בחוץ. טיפול בתוך הבית פוגע בדרך כלל רק בקן משני', 'For carpenter ants find the main nest outside. Indoor treatment usually hits only a satellite nest'],
  ['chemical', 'הדברת נמלים מקומיות מותרת במבנה ובחצר הצמודה בלבד. המטרה היא הרחקה, לא חיסול הנמלים בטבע', 'Local ants may be controlled only in a building and its attached yard. The aim is exclusion, not removing them from nature']
]);
lib_('מצגת דבורים וצרעות', ['wasps'], [
  ['identify', 'כדיות וטייחות בונות קן בוץ קטן, חיות ביחידות ואינן ברשימת המזיקים', 'Potter and mud wasps build a small mud nest, live alone and are not on the pest list'],
  ['treatment', 'לאתר ביום את כל פתחי הקן ולסמן אותם. לא לאטום פתח לפני הטיפול, הצרעות עלולות לפרוץ לתוך הבית', 'Find and mark all nest openings by day. Do not seal an opening before treatment, the wasps may break into the home'],
  ['chemical', 'אחרי הטיפול להשאיר את הפתח פתוח ולבדוק למחרת. אם אין פעילות, לפנות את הקן ולאטום את החלל', 'After treatment leave the opening open and check the next day. If there is no activity, remove the nest and seal the void'],
  ['chemical', 'אין פיתיון רעיל רשום לצרעות', 'No toxic bait is registered for wasps'],
  ['safety', 'לפנות אנשים וחיות מהמבנה כשיש חשש שהצרעות ייכנסו פנימה', 'Clear people and pets from the building when wasps may get inside']
]);
lib_('מצגת דבורים וצרעות', ['honey_bee'], [
  ['identify', 'נחיל תלוי מעיד על דבורים. צרעות אינן יוצרות נחיל', 'A hanging swarm means bees. Wasps do not swarm'],
  ['chemical', 'הדברה מותרת רק כשהנחיל התנחל במבנה ואין דרך אחרת לסלק אותו, ורק למדביר במבנים ובשטח פתוח. דבורת הדבש הננסית היא מין פולש ודינה שונה', 'Control is allowed only when a swarm has settled in a building and cannot be removed otherwise, and only by a structures and open-area controller. The dwarf honey bee is invasive and treated differently'],
  ['safety', 'עוקץ של דבורה נשאר בעור וממשיך להזריק ארס. לגרד אותו החוצה מיד', 'A bee sting stays in the skin and keeps injecting venom. Scrape it out at once']
]);

lib_('מצגת פשפש מיטה', ['bed_bug'], [
  ['identify', 'אי אפשר לזהות פשפש לפי העקיצה בלבד. חייבים למצוא חרק, נשל, ביצים או צואה', 'Bites alone cannot identify bed bugs. An insect, shed skin, eggs or droppings must be found'],
  ['identify', 'הנימפה הצעירה כ-1 מ"מ, חיוורת, ואחרי מציצת דם אדומה ואז כהה במרכז הבטן', 'A young nymph is about 1 mm and pale, turning red after feeding and then dark in the belly'],
  ['treatment', 'לחלק את החדר לשניים: לפנות, לשאוב ולטפל בקיטור בצד אחד עד שהוא נקי, ורק אז לעבור לצד השני', 'Split the room in two: clear, vacuum and steam one side until clean, and only then move to the other'],
  ['treatment', 'לבדוק גם מאחורי תמונות, פנלים רופפים ושקעי חשמל. פנס UV עוזר לגלות סימני צואה', 'Also check behind pictures, loose skirting and sockets. A UV torch helps reveal faecal marks'],
  ['chemical', 'קיטור ושאיבה לפני התכשיר. ריסוס אינו פוגע בביצים, ותרסיסים שמגרים את הפשפשים מבריחים אותם לחדרים אחרים', 'Steam and vacuum before the product. Sprays do not affect eggs, and irritant aerosols drive bed bugs to other rooms']
]);
lib_('מצגת תיקנים', ['american_cockroach'], [
  ['identify', 'תיק הביצים 8 עד 10 מ"מ, חום אדמדם עם רכסים, מודבק בפינה חשוכה', 'The egg case is 8 to 10 mm, reddish brown with ridges, glued in a dark corner'],
  ['chemical', 'לטפל קודם בתוך הבית ואחר כך בחוץ ובשוחות', 'Treat indoors first and then outside and the manholes']
]);
lib_('מצגת תיקנים', ['german_cockroach'], [
  ['identify', 'הנקבה נושאת את תיק הביצים עד סמוך לבקיעה. התיק בהיר, 6 עד 9 מ"מ', 'The female carries the egg case until just before hatching. The case is pale, 6 to 9 mm'],
  ['identify', 'תיקן נר הלילה דומה אבל בהיר, כמעט שקוף, וחי בחוץ. הוא אינו מזיק ואסור להדביר אותו', 'The evening-primrose cockroach looks similar but is pale, almost clear, and lives outdoors. It is not a pest and must not be treated'],
  ['treatment', 'להצמיד מלכודות דבק לקירות ליד מנועים ושקעי חשמל, ולא על רצפה רטובה', 'Fix glue traps to walls near motors and sockets, not on a wet floor'],
  ['chemical', 'ג\'ל הוא הבחירה הראשונה. ריסוס לבדו לא יחסל תיקן גרמני בדירה', 'Gel is the first choice. Spraying alone will not eliminate German roaches in a flat']
]);
lib_('מצגת תיקנים', ['brown_banded_cockroach'], [
  ['identify', 'צורת אגס, ותיק ביצים קטן של 4 עד 5 מ"מ, קטן מזה של הגרמני', 'Pear-shaped, with a small egg case of 4 to 5 mm, smaller than the German one']
]);
lib_('מצגת תיקנים', ['oriental_cockroach'], [
  ['identify', 'לזכר כנפיים קצרות ולנקבה שרידי כנפיים בלבד. אינו עף ואינו מטפס על משטח חלק', 'The male has short wings and the female only wing stubs. It cannot fly or climb smooth surfaces'],
  ['chemical', 'המין אינו ברשימת המזיקים בחוק. לברר עם המשרד להגנת הסביבה לפני הדברה', 'This species is not on the pest list in the law. Check with the Ministry before chemical control']
]);

lib_('מצגת פסוקאים', ['psocids_mites'], [
  ['identify', 'פסוקאי: ראש בולט, חזה צר ממנו ומחושים ארוכים. נימפת פשפש שטוחה ורחבה עם מחושים קצרים', 'Psocid: bulging head, thorax narrower than it, long antennae. A bed bug nymph is flat and wide with short antennae'],
  ['identify', 'אם יש גם עקיצות, אלה לא פסוקאים. לבדוק קרציוני יונים או פשפש מיטה', 'If there are bites too, these are not psocids. Check for bird mites or bed bugs']
]);
lib_('מצגת פרעושים', ['fleas'], [
  ['identify', 'רוב העקיצות בין הקרסול לברך', 'Most bites are between the ankle and the knee'],
  ['chemical', 'אם יש גם חולדות, להדביר חולדות ופרעושים באותו זמן.', 'If rats are present too, control rats and fleas at the same time.']
]);
lib_('מצגת קרציות', ['ticks'], [
  ['chemical', 'לקרצינות בחלל מתחת לבית: לסגור את הגישה לחלל ולטפל בקרקע. בסביבה טבעית נדרש אישור מיוחד', 'For soft ticks in a void under the house: close access and treat the soil. A natural site needs special approval']
]);

lib_('מצגת זבוב הבית, אוקטובר 2026', ['house_fly'], [
  ['identify', 'זבוב הבית הקטן מרחף ללא הפסקה במרכז החדר ומקפל כנף על כנף. מקורו בדרך כלל בלשלשת עופות', 'The lesser house fly hovers non-stop in mid-room and folds its wings one over the other. It usually comes from poultry droppings'],
  ['identify', 'זבוב האורווה דומה לזבוב הבית אבל עם חדק נוקשה, ועוקץ ברגליים', 'The stable fly looks like a house fly but has a stiff proboscis and bites the legs'],
  ['treatment', 'להתקין רשתות או וילון אוויר, ומלכודת UV עם לוח דבק. מלכודת חשמל מפזרת חלקי חרקים ואינה מתאימה מעל מזון', 'Fit screens or an air curtain, and a UV trap with a glue board. An electric grid scatters insect parts and does not suit food areas'],
  ['chemical', 'להעדיף תכשיר שרשום במיוחד לזבובים בוגרים, על קירות, חוטים ומסגרות שבהם רואים כתמי צואה', 'Prefer a product registered specifically for adult flies, on walls, wires and frames where faecal spots show'],
  ['chemical', 'מווסת גידול כמעט אינו פועל על זבוב הבית הקטן. בלול לפנות את הלשלשת ואז לטפל בקרקע', 'Growth regulators barely work on the lesser house fly. In a poultry house remove droppings and then treat the soil']
]);
lib_('מצגת זבובי חול, אוקטובר 2026', ['drain_fly'], [
  ['identify', 'הזחלים חיים בשכבה הרירית שבנקז. אם אין נקז פעיל, לחפש נזילה סמויה', 'Larvae live in the slimy layer inside the drain. If no drain is active, look for a hidden leak'],
  ['chemical', 'אקונומיקה ותכשירי הדברה מחליקים מעל הרירית ולא פוגעים בזחלים. תכשיר ביולוגי לניקוי נקזים מיישמים בלילה, כשלא זורמים מים', 'Bleach and pesticides slide over the slime and miss the larvae. Apply a biological drain cleaner at night, when no water runs']
]);
lib_('מצגת זבובי חול, אוקטובר 2026', ['sand_fly'], [
  ['identify', 'במנוחה הכנפיים זקופות בצורת V. זבובון הביוב מחזיק אותן שטוחות או כמו גג', 'At rest the wings stand up in a V. A drain fly holds them flat or like a roof'],
  ['prevention', 'להימנע ממסלעות ומערמות אבנים ליד בתים, הן מסתור לשפני סלע ולזבובי חול', 'Avoid rockeries and stone heaps near homes, they shelter hyraxes and sand flies'],
  ['chemical', 'אין תכשיר שרשום במיוחד לזבובי חול. לברר עם המשרד להגנת הסביבה לפני ריסוס', 'No product is registered specifically for sand flies. Check with the Ministry before spraying'],
  ['safety', 'זבובי חול מעבירים לישמניה. פצע שאינו נרפא אחרי עקיצה מחייב רופא', 'Sand flies carry leishmaniasis. A sore that does not heal after a bite needs a doctor']
]);
lib_('מצגת יתושים, ספטמבר 2026', ['mosquitoes'], [
  ['identify', 'אנופלס בוגר עומד בזווית לקיר. קולקס ואדס עומדים במקביל לו', 'An adult Anopheles rests at an angle to the wall. Culex and Aedes rest parallel to it'],
  ['identify', 'ימשושים ויתושי טיפולה גדולים או זעירים נראים כמו יתושים ואינם עוקצים', 'Non-biting midges and crane flies look like mosquitoes and do not bite'],
  ['treatment', 'לחזור לדגום מדי שבוע ממרץ עד הסתיו, ולמחרת כל הדברה לבדוק אם הצליחה', 'Sample again every week from March to autumn, and check the result the day after every treatment'],
  ['chemical', 'סדר הבחירה במים: תכשיר בצילוס, תכשיר סיליקון, שמן מינרלי או מווסת גידול, ופירתרואיד אחרון', 'Order of choice in water: Bacillus product, silicone film, mineral oil or growth regulator, pyrethroid last'],
  ['chemical', 'ערפול בשכונת מגורים מחייב אישור. ריסוס בוגרים רק לפנות ערב, בלי רוח, הרחק מכוורות ומצמחים פורחים', 'Fogging in a residential area needs approval. Spray adults only toward evening, without wind, away from hives and flowering plants']
]);

lib_('מצגת חולדות ועכבר', ['brown_rat', 'black_rat', 'house_mouse'], [
  ['identify', 'פעילות ביום מעידה על אוכלוסייה גדולה או על מחסור במזון', 'Activity by day points to a large population or lack of food'],
  ['identify', 'לפזר טלק או אבקת גיר בנתיב חשוד ולבדוק עקבות וסימני זנב למחרת', 'Dust talc or chalk on a suspected run and check for footprints and tail marks the next day'],
  ['chemical', 'לבדוק את התחנות מדי שבוע, לקבע את הפיתיון ולהחליף פיתיון מקולקל. תמותה מתחילה כ-3 ימים אחרי האכילה ונמשכת עד 3 שבועות', 'Check stations weekly, fix the bait in place and replace spoiled bait. Death starts about 3 days after feeding and may take up to 3 weeks'],
  ['chemical', 'במקום שאסור להציב בו רעל להשתמש בבלוק ניטור לא רעיל ובמלכודות', 'Where poison is not allowed use non-toxic monitoring blocks and traps'],
  ['safety', 'לעבוד עם כפפות. שתן וגללים מעבירים עכברת וסלמונלה', 'Work with gloves. Urine and droppings carry leptospirosis and salmonella']
]);
lib_('מצגת חולדות ועכבר', ['brown_rat', 'black_rat'], [
  ['identify', 'חולדה מצויה: זנב ארוך מהגוף וגלל בצורת בננה. חולדת החוף: זנב קצר מהגוף, דו-גוני, וגוף כבד', 'Black rat: tail longer than the body, banana-shaped droppings. Brown rat: two-tone tail shorter than the body, heavy build']
]);
lib_('מצגת חולדות ועכבר', ['brown_rat'], [
  ['chemical', 'במחילה פעילה להחדיר לעומק קצף, ג\'ל או כופתיות. בביוב לתלות את הפיתיון על חוט ברזל מעל המים', 'In an active burrow place foam, gel or pellets deep inside. In a sewer hang the bait on a wire above the water']
]);
lib_('מצגת חולדות ועכבר', ['black_rat'], [
  ['prevention', 'להרחיק ענפים ומדפים מקירות ומגגות, חולדה מצויה קופצת עד כ-90 ס"מ', 'Keep branches and shelves away from walls and roofs, a black rat can jump about 90 cm']
]);
lib_('מצגת מריון, נברן, חולד ונוטריה', ['field_rodents'], [
  ['identify', 'נברן פעיל ליד המחילה וגם ביום בעשב גבוה. מריון מתרחק עשרות מטרים ופעיל בלילה', 'A vole stays near its burrow and is also active by day in tall grass. A jird ranges tens of metres and is active at night'],
  ['chemical', 'לא להשאיר ערמות של גרגירים רעילים על פני השטח', 'Do not leave heaps of toxic grain on the surface']
]);
lib_('מצגת מזיקים בתנאים מיוחדים', ['venomous_arthropods'], [
  ['identify', 'עקצן צהוב: צהוב בהיר, הגב והפרק האחרון בזנב כהים, 5.5 עד 9.5 ס"מ. מהעקרבים המסוכנים בארץ', 'Deathstalker: pale yellow, back and last tail segment dark, 5.5 to 9.5 cm. Among the most dangerous scorpions in Israel'],
  ['identify', 'צבע העקרב אינו מלמד על הסכנה. ארבעה מינים מסוכנים, ובעיקר לילדים', 'A scorpion\'s colour does not show how dangerous it is. Four species are dangerous, mainly to children'],
  ['identify', 'אלמנה שחורה: עכביש שחור מבריק עם סימן אדום. כדורית אדומה דומה לה ועקיצתה פחות מסוכנת', 'Black widow: shiny black spider with a red mark. The false widow looks similar and is less dangerous'],
  ['identify', 'ששן חום: כ-1 ס"מ, צהבהב-חום, 6 עיניים, מסתתר ברהיטים ובסדקים. הפצע עלול להופיע רק שעות או ימים אחרי', 'Brown recluse type: about 1 cm, yellow-brown, 6 eyes, hides in furniture and cracks. The wound may appear only hours or days later'],
  ['identify', 'עכשוב נראה מאיים אבל אינו ארסי. אצנדל ארוך רגליים מועיל ואוכל תיקנים', 'A camel spider looks threatening but is not venomous. The house centipede with long legs is useful and eats roaches']
]);

lib_('מצגת מזיקי מחסן', ['stored_beetle'], [
  ['identify', 'חדקונית מתפתחת בתוך גרגר שלם ומשאירה חור. חיפושית קמח חומה-אדמדמה תוקפת קמח ומוצרים טחונים', 'Weevils develop inside whole grain and leave a hole. Reddish-brown flour beetles attack flour and ground goods']
]);
lib_('מצגת מזיקי מחסן', ['pantry_moth'], [
  ['identify', 'קורים במזון מעידים על עש, לא על חיפושית', 'Webbing in food means a moth, not a beetle']
]);
lib_('מצגת מזיקי מחסן', ['clothes_moth'], [
  ['identify', 'הזחל נושא נרתיק ומשאיר הפרשות כמו פלפל טחון, חורים וקורים', 'The larva carries a case and leaves pepper-like droppings, holes and webbing'],
  ['treatment', 'לתלות מלכודת בגובה ולבדוק צמר, פרווה, משי ושטיחים', 'Hang a trap high and check wool, fur, silk and carpets']
]);
lib_('מצגת מזיקי מחסן', ['carpet_beetle'], [
  ['treatment', 'לבדוק לעתים קרובות מתחת לשטיחים ובארונות חשוכים, הנגיעות סמויה עד שמופיע נזק', 'Check often under carpets and in dark cupboards, the infestation stays hidden until damage shows']
]);
lib_('מצגת מזיקי מחסן', ['silverfish'], [
  ['prevention', 'לפנות ערמות ניירות וספרים ממקום לח', 'Move piles of paper and books out of damp places']
]);

lib_('מצגת טרמיטים שטח פתוח, יוני 2026', ['termites'], [
  ['identify', 'גוף רך וחיוור, מחושים ישרים כמו שרשרת חרוזים וארבע כנפיים שוות', 'Soft pale body, straight bead-like antennae and four equal wings'],
  ['identify', 'חורי גיחה עגולים עם אבקה דקה מעידים על חיפושיות עץ, לא על טרמיטים', 'Round exit holes with fine powder mean wood-boring beetles, not termites'],
  ['treatment', 'להציב כמה תחנות ניטור עם עץ או קרטון ללא רעל סביב המבנה, ולבדוק אותן לאורך זמן', 'Place several non-toxic wood or cardboard monitoring stations around the building and check them over time'],
  ['chemical', 'בחשד לטרמיט פורמוסי לשמור דגימה באלכוהול ולדווח למשרד להגנת הסביבה', 'If you suspect Formosan termites keep a sample in alcohol and report to the Ministry']
]);
