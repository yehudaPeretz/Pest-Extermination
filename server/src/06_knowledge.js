/**
 * Pest knowledge base: IPM actions per pest, in Hebrew and English. No doses here, ever:
 * a dose comes only from an approved label. Review of this file by a licensed professional is part of the release checklist.
 * forms: preferred product forms, best first. never: forms that must not be offered for this pest. purposes: names in the registry's vocabulary.
 */
var COMMON = {
  crawling: {
    prevention: [
      ['לאטום סדקים, מעברי צנרת וחשמל, ורווחים מתחת למשקופים', 'Seal cracks, pipe and cable openings and gaps under door frames'],
      ['לתקן נזילות ולייבש מקורות מים עומדים', 'Fix leaks and dry standing water'],
      ['לשמור מזון בכלים סגורים, לנקות פירורים ושומן ולרוקן פח מדי ערב', 'Keep food in sealed containers, clean crumbs and grease, empty bins nightly']
    ]
  },
  rodent: {
    prevention: [
      ['לאטום כל פתח: מעל 6 מ"מ לעכבר ומעל 12 מ"מ לחולדה, ברשת מתכת, צמר פלדה או בטון', 'Seal every opening: over 6 mm for mice and over 12 mm for rats, with metal mesh, steel wool or concrete'],
      ['להתקין סף דלת תחתון ורשתות בפתחי אוורור וניקוז', 'Fit door sweeps and mesh on vents and drains'],
      ['לסלק מקורות מזון ומים: פחים סגורים, מזון חיות שלא נשאר בלילה, פירות שנשרו', 'Remove food and water: closed bins, no pet food overnight, clear fallen fruit'],
      ['לפנות גרוטאות וצמחייה צמודה לקירות ולגזום ענפים שנוגעים בגג', 'Clear junk and vegetation next to walls and trim branches touching the roof']
    ]
  },
  flying: {
    prevention: [
      ['להתקין או לתקן רשתות בחלונות ובפתחים', 'Fit or repair window and vent screens'],
      ['לסלק את מקור הרבייה', 'Remove the breeding source']
    ]
  },
  stored: {
    prevention: [
      ['לאתר ולהשליך כל מוצר נגוע בשקית אטומה', 'Find and discard every infested item in a sealed bag'],
      ['לאחסן מוצרים יבשים בכלים אטומים ולנהל מלאי לפי תאריך', 'Store dry goods in airtight containers and rotate stock by date'],
      ['לשאוב אבק מהמדפים, מהסדקים ומחורי המדפים', 'Vacuum shelves, cracks and shelf-pin holes']
    ]
  }
};

var ROACH_TREAT = [
  ['לשאוב תיקנים, תטולות וגללים בשואב עם מסנן HEPA', 'Vacuum roaches, egg cases and droppings with a HEPA vacuum'],
  ['להציב מלכודות דבק ממוספרות לאיתור המוקד ולמדידת הנגיעות', 'Place numbered glue traps to locate the source and measure the infestation']
];
var RODENT_TREAT = [
  ['להציב מלכודות מכניות לאורך הקירות, בניצב לקיר, במקומות מוגנים מילדים ומחיות', 'Set mechanical traps along walls, at a right angle, protected from children and pets'],
  ['להרטיב גללים בחומר חיטוי לפני איסוף, עם כפפות ומסכה, ולא לטאטא יבש', 'Wet droppings with disinfectant before removal, with gloves and a mask, never dry-sweep'],
  ['לאסוף פגרים בשקית כפולה', 'Collect carcasses in a double bag']
];
var RODENT_CHEM = [
  ['פיתיון רק בתחנות האכלה נעולות, מקובעות ומסומנות', 'Bait only in locked, secured and labelled stations'],
  ['למפות ולמספר את התחנות, ולאסוף את הפיתיון בסוף הטיפול', 'Map and number the stations, and collect the bait when treatment ends']
];

var PESTS = {
  german_cockroach: {
    name: ['תיקן גרמני', 'German cockroach'], group: 'insect', base: 'crawling', purposes: ['תיקנים'], forms: ['gel', 'bait', 'dust', 'spray', 'aerosol'], days: 14,
    signs: ['גוף חום בהיר 13 עד 16 מ"מ עם שני פסים כהים; גללים כמו גרגרי פלפל; ריכוז במטבח ובאמבטיה', 'Light brown, 13 to 16 mm, two dark stripes; pepper-like droppings; clusters in kitchens and bathrooms'],
    prevention: [['לבדוק ציוד, קרטונים ומכשירים שנכנסים לבית, מקור נפוץ להחדרה', 'Inspect incoming appliances and cartons, a common way in'], ['לנקות מאחורי המקרר, התנור והמדיח ובמנועים שלהם', 'Clean behind and under the fridge, oven and dishwasher, including motor areas']],
    treat: ROACH_TREAT, chem: [['לא לרסס ליד פיתיון או ג\'ל, הריסוס דוחה את התיקנים מהפיתיון', 'Do not spray near gel or bait, it repels roaches from it'], ['להחליף קבוצת חומר פעיל אם טיפול קודם נכשל', 'Rotate to a different active group if earlier treatment failed']]
  },
  american_cockroach: {
    name: ['תיקן אמריקאי', 'American cockroach'], group: 'insect', base: 'crawling', purposes: ['תיקנים'], forms: ['gel', 'bait', 'spray', 'dust', 'aerosol'], days: 30,
    signs: ['גוף חום אדמדם 35 עד 40 מ"מ; גללים שחורים, מוצקים ומעוגלים כמו פלפל גרוס גס; מגיע מביוב ומשוחות', 'Reddish brown, 35 to 40 mm; black, solid, rounded droppings like coarse ground pepper; comes from sewers and manholes'],
    prevention: [['להתקין מלכודות מים ורשתות בנקזים ולוודא שמכסי השוחות אטומים', 'Fit traps and screens on drains and make sure manhole covers seal'], ['להזרים מים בנקזים שאינם בשימוש', 'Run water in unused drains']],
    treat: ROACH_TREAT, chem: [['להתמקד בשוחות, בנקזים ובמעברי צנרת ולא בריסוס כללי של הדירה', 'Focus on manholes, drains and pipe chases, not on spraying the whole home']]
  },
  oriental_cockroach: {
    name: ['תיקן מזרחי', 'Oriental cockroach'], group: 'insect', base: 'crawling', purposes: ['תיקנים'], forms: ['gel', 'bait', 'spray', 'dust'], days: 30,
    signs: ['גוף כהה עד שחור 20 עד 27 מ"מ; במרתפים ובמקומות לחים וקרירים', 'Dark to black, 20 to 27 mm; basements and cool damp places'],
    prevention: [['להפחית לחות במרתפים ובחללים טכניים', 'Reduce damp in basements and service voids']], treat: ROACH_TREAT, chem: []
  },
  brown_banded_cockroach: {
    name: ['תיקן חום-פסים', 'Brown-banded cockroach'], group: 'insect', base: 'crawling', purposes: ['תיקנים'], forms: ['gel', 'bait', 'dust', 'spray'], days: 14,
    signs: ['גוף 10 עד 14 מ"מ עם פסים בהירים לרוחב; בחדרים יבשים וחמים, בארונות גבוהים ובמכשירי חשמל', '10 to 14 mm with pale cross bands; warm dry rooms, high cupboards and electronics'],
    prevention: [], treat: ROACH_TREAT, chem: [['לפזר נקודות פיתיון גם גבוה: ארונות עליונים, מסגרות ומכשירים', 'Place bait high too: upper cupboards, frames and appliances']]
  },
  house_mouse: {
    name: ['עכבר הבית', 'House mouse'], group: 'rodent', base: 'rodent', purposes: ['עכברים'], forms: ['bait', 'granule'], days: 7,
    signs: ['גללים 3 עד 7 מ"מ עם קצוות מחודדים; כרסום דק; ריח חריף', 'Droppings 3 to 7 mm with pointed ends; fine gnawing; sharp smell'],
    prevention: [], treat: RODENT_TREAT.concat([['להציב מלכודות צפופות, במרחק של 2 עד 3 מטרים זו מזו', 'Set traps densely, 2 to 3 metres apart']]), chem: RODENT_CHEM
  },
  brown_rat: {
    name: ['חולדה חומה (חולדת ביוב)', 'Brown rat'], group: 'rodent', base: 'rodent', purposes: ['חולדות'], forms: ['bait', 'granule'], days: 7,
    signs: ['גללים 15 עד 20 מ"מ עם קצוות קהים; מחילות בקרקע; שבילים שומניים צמוד לקירות', 'Droppings 15 to 20 mm with blunt ends; ground burrows; greasy runs along walls'],
    prevention: [['לבדוק שברים בקו הביוב ולהתקין שסתום אל-חוזר', 'Check for sewer line breaks and fit a non-return valve']],
    treat: RODENT_TREAT.concat([['להשאיר מלכודות לא דרוכות כמה ימים, חולדות חושדות בחפצים חדשים', 'Leave traps unset for a few days, rats are wary of new objects']]), chem: RODENT_CHEM
  },
  black_rat: {
    name: ['חולדה מצויה (חולדת גגות)', 'Black rat (roof rat)'], group: 'rodent', base: 'rodent', purposes: ['חולדות'], forms: ['bait', 'granule'], days: 7,
    signs: ['גללים 10 עד 13 מ"מ עם קצוות מחודדים; פעילות בגג, בעצי פרי ובתקרות', 'Droppings 10 to 13 mm with pointed ends; activity in roofs, fruit trees and ceilings'],
    prevention: [['לחסום גישה לגג: כבלים, צנרת, מטפסים ורעפים שבורים', 'Block roof access: cables, pipes, climbers and broken tiles']],
    treat: RODENT_TREAT.concat([['להציב מלכודות גם בגובה: קורות, מדפים ומסלולי צנרת', 'Set traps high as well: beams, shelves and pipe runs']]), chem: RODENT_CHEM
  },
  ants: {
    name: ['נמלים', 'Ants'], group: 'insect', base: 'crawling', purposes: ['נמלים'], forms: ['gel', 'bait', 'spray', 'dust'], days: 14,
    signs: ['שבילים קבועים אל מזון ומים; ערימות חול בסדקים', 'Steady trails to food and water; small soil piles in cracks'],
    prevention: [['לגזום צמחים שנוגעים בקיר ולטפל בכנימות בגינה', 'Trim plants touching the wall and treat aphids in the garden']],
    treat: [['לעקוב אחרי השביל ולאתר את הקן', 'Follow the trail and locate the nest'], ['לשטוף את השביל במים וסבון כדי למחוק את סימון הריח', 'Wash the trail with soapy water to erase the scent mark']],
    chem: [['פיתיון עדיף על ריסוס, הריסוס עלול לפצל את הקן', 'Bait is better than spray, which may split the colony']]
  },
  little_fire_ant: {
    name: ['נמלת האש הקטנה', 'Little fire ant'], group: 'insect', base: 'crawling', purposes: ['נמלת האש הקטנה'], forms: ['bait', 'granule', 'gel'], never: ['spray', 'aerosol', 'dust', 'fog'], days: 28,
    signs: ['נמלה כתומה זעירה, כ-1.5 מ"מ, איטית; עקיצה כואבת; קנים שטוחים בגינה לחה', 'Tiny orange ant, about 1.5 mm, slow; painful sting; shallow nests in damp gardens'],
    prevention: [['לא להעביר אדמה, עציצים או גזם מהאתר הנגוע', 'Do not move soil, pots or cuttings from the infested site'], ['להפחית השקיה ולפנות מצע לח ועלים', 'Reduce irrigation and clear damp litter']],
    treat: [['לברר אלרגיה לבוטנים, ואז למפות את התפוצה עם מקלות פיתיון לא רעיל. בגן, בבית ספר או ליד אדם אלרגי להשתמש בטונה בשמן או בנקניק, לא בבוטנים', 'Ask about peanut allergy, then map the spread with non-toxic bait sticks. In a school, kindergarten or near an allergic person use tuna in oil or sausage, not peanut'], ['לתאם טיפול עם השכנים, טיפול בחצר אחת אינו מספיק', 'Coordinate with neighbours, treating one yard is not enough']], chem: []
  },
  bed_bug: {
    name: ['פשפש המיטה', 'Bed bug'], group: 'insect', base: null, purposes: ['פשפשי מיטה'], forms: ['spray', 'dust', 'aerosol'], days: 14, secondSchedule: true,
    signs: ['נקודות צואה כהות בתפרי המזרן; נשלים; כתמי דם; עקיצות בשורה', 'Dark faecal dots in mattress seams; shed skins; blood stains; bites in a line'],
    prevention: [['לא להוציא רהיטים וכלי מיטה מהחדר לפני טיפול', 'Do not move furniture or bedding out of the room before treatment'], ['לעטוף מזרן ובסיס בכיסוי ייעודי ולהרחיק את המיטה מהקיר', 'Encase the mattress and base and move the bed away from the wall'], ['לבדוק חדרים ודירות צמודים', 'Inspect adjoining rooms and flats']],
    treat: [['לכבס ולייבש ב-60 מעלות לפחות', 'Wash and dry at 60°C or more'], ['לטפל בקיטור איטי בתפרים, במסגרת המיטה ובפנלים', 'Apply slow steam to seams, bed frame and skirting'], ['לשאוב את המוקדים ולהשליך את השקית אטומה', 'Vacuum harbourages and discard the bag sealed'], ['להציב מלכודות מתחת לרגלי המיטה', 'Place interceptor traps under the bed legs']],
    chem: [['לא לרסס משטחי שינה אם התווית לא מתירה זאת במפורש', 'Do not spray sleeping surfaces unless the label explicitly allows it'], ['לתאם מראש ביקור חוזר, ביצים שורדות טיפול ראשון', 'Schedule a second visit in advance, eggs survive the first treatment']]
  },
  fleas: {
    name: ['פרעושים', 'Fleas'], group: 'insect', base: null, purposes: ['פרעושים', 'זחלי פרעושים'], forms: ['spray', 'aerosol', 'dust'], days: 14,
    signs: ['חרק קופץ 2 עד 3 מ"מ; עקיצות בקרסוליים; גללים שמאדימים בנייר לח', 'Jumping insect, 2 to 3 mm; ankle bites; droppings that turn red on damp paper'],
    prevention: [['להפנות את חיות הבית לטיפול וטרינרי באותו יום', 'Refer pets for veterinary treatment on the same day'], ['למנוע כניסת חתולי רחוב ומכרסמים לחללים מתחת לבית', 'Keep stray cats and rodents out of voids under the house']],
    treat: [['לשאוב שטיחים, ספות וסדקים מדי יום במשך שבועיים', 'Vacuum carpets, sofas and cracks daily for two weeks'], ['לכבס מצעי חיות ב-60 מעלות', 'Wash pet bedding at 60°C']], chem: [['הגחה מגלמים נמשכת כשבועיים אחרי הטיפול, להסביר ללקוח', 'Adults keep emerging for about two weeks after treatment, tell the client']]
  },
  ticks: {
    name: ['קרציות', 'Hard ticks'], group: 'other', base: null, purposes: ['קרציות קשות'], forms: ['spray', 'dust'], days: 21,
    signs: ['גוף שטוח, 8 רגליים; טיפוס על קירות ליד מקום מרבץ של כלב', 'Flat body, 8 legs; climbing walls near a dog\'s resting place'],
    prevention: [['טיפול וטרינרי בחיות הבית', 'Veterinary treatment for pets'], ['לכסח צמחייה ולאטום סדקים בקירות החצר', 'Mow vegetation and seal cracks in yard walls']],
    treat: [['לשאוב ולאסוף ידנית עם פינצטה, בלי למעוך', 'Vacuum and collect with tweezers, without crushing']], chem: []
  },
  termites: {
    name: ['טרמיטים', 'Termites'], group: 'insect', base: null, purposes: ['טרמיטים'], forms: ['bait', 'spray', 'dust'], days: 60, secondSchedule: true,
    signs: ['צינורות בוץ על קירות; עץ חלול; כנפיים שנשרו', 'Mud tubes on walls; hollow wood; shed wings'],
    prevention: [['להרחיק עץ וקרטון ממגע בקרקע', 'Keep wood and cardboard off the soil'], ['לתקן נזילות ורטיבות ביסודות', 'Fix leaks and damp at the foundations']],
    treat: [['למפות את היקף הנזק בהקשה, במד לחות או במצלמה', 'Map the damage by tapping, moisture meter or camera'], ['להחליף עץ פגוע ולבדוק את הסיבה', 'Replace damaged timber and check the cause']], chem: [['לבחור בין תחנות פיתיון לבין מחסום בקרקע לפי מבנה היסודות', 'Choose between bait stations and a soil barrier by foundation type']]
  },
  mosquitoes: {
    name: ['יתושים', 'Mosquitoes'], group: 'insect', base: 'flying', purposes: ['זחלי יתושים', 'יתושים בוגרים'], forms: ['granule', 'spray', 'aerosol', 'fog'], days: 7,
    signs: ['זחלים מתפתלים במים עומדים; עקיצות', 'Wriggling larvae in standing water; bites'],
    prevention: [['לרוקן כל מים עומדים אחת לשבוע: עציצים, דליים, מרזבים', 'Empty all standing water weekly: pots, buckets, gutters']],
    treat: [['לאתר ולמפות את מוקדי הדגירה', 'Find and map breeding sites'], ['לייבש או לכסות מקורות מים, ובבריכות נוי לשקול דגים אוכלי זחלים', 'Drain or cover water, and consider larva-eating fish in ornamental ponds']], chem: [['טיפול בזחלים עדיף על ריסוס בוגרים', 'Treating larvae is better than spraying adults']]
  },
  house_fly: {
    name: ['זבובים', 'Flies'], group: 'insect', base: 'flying', purposes: ['זבובים בוגרים', 'רימות זבובים'], forms: ['bait', 'granule', 'spray', 'aerosol'], days: 7,
    signs: ['ריכוז ליד אשפה וגללי בעלי חיים; נקודות צואה על משטחים', 'Clusters near waste and animal manure; faecal spots on surfaces'],
    prevention: [['לפנות אשפה וזבל אורגני פעמיים בשבוע לפחות ולשטוף פחים', 'Remove refuse and organic waste at least twice a week and wash bins']],
    treat: [['להציב מלכודות אור או דבק הרחק ממזון', 'Place light or glue traps away from food']], chem: []
  },
  drain_fly: {
    name: ['זבובוני ביוב', 'Drain flies'], group: 'insect', base: 'flying', purposes: ['חרקים מעופפים אחרים'], forms: ['aerosol', 'spray'], days: 14,
    signs: ['זבובון שעיר דמוי עש, 2 עד 5 מ"מ, על קירות ליד נקזים', 'Hairy moth-like fly, 2 to 5 mm, on walls near drains'],
    prevention: [['לתקן נזילות מתחת לריצוף ומקלחות', 'Fix leaks under floors and showers']],
    treat: [['לקרצף את הביופילם בנקז במברשת ובחומר אנזימטי', 'Scrub the drain biofilm with a brush and enzymatic cleaner'], ['לזהות את הנקז הפעיל בנייר דבק על הפתח למשך לילה', 'Identify the active drain with sticky tape over the opening overnight']], chem: [['ריסוס בוגרים אינו פותר את הבעיה בלי ניקוי הנקז', 'Spraying adults does not solve it without cleaning the drain']]
  },
  wasps: {
    name: ['צרעות', 'Wasps'], group: 'insect', base: null, purposes: ['צרעות'], forms: ['aerosol', 'dust', 'spray'], days: 7,
    signs: ['קן נייר תלוי או פתח פעיל בקיר, בגג או בקרקע', 'Hanging paper nest or an active opening in a wall, roof or soil'],
    prevention: [['לכסות פחים ומזון בחוץ', 'Cover bins and food outdoors'], ['לאטום פתחים בגג ובתריסים בחורף', 'Seal roof and shutter openings in winter']],
    treat: [['לזהות את הקן ולוודא שלא מדובר בדבורי דבש', 'Identify the nest and make sure they are not honey bees'], ['להרחיק אנשים, ולברר רגישות לעקיצות', 'Keep people away and ask about sting allergies'], ['להסיר קן קטן פיזית, בשעות החשכה ובביגוד מגן', 'Remove a small nest physically, after dark and in protective clothing']], chem: []
  },
  honey_bee: {
    name: ['דבורת הדבש', 'Honey bee'], group: 'insect', base: null, purposes: [], forms: [], days: 1, secondSchedule: true,
    signs: ['נחיל תלוי או כוורת בחלל קיר; חרק שעיר חום-זהוב', 'Hanging swarm or a hive in a wall void; hairy golden-brown insect'],
    prevention: [['לאטום את החלל אחרי שהנחיל והחלות פונו', 'Seal the void after the swarm and combs are removed']],
    treat: [['להזמין דבוראי לפינוי הנחיל בחיים', 'Call a beekeeper to relocate the swarm alive'], ['לגדר את המקום ולהרחיק אנשים', 'Cordon off the area and keep people away']], chem: [['המערכת לא מציעה תכשיר נגד דבורי דבש', 'The app offers no product against honey bees']]
  },
  pantry_moth: {
    name: ['עש מזון', 'Pantry moth'], group: 'insect', base: 'stored', purposes: ['עשי מזון'], forms: ['aerosol', 'spray'], days: 21,
    signs: ['קורים בקמח ובאגוזים; זחלים על תקרת המזווה', 'Webbing in flour and nuts; larvae on the pantry ceiling'],
    prevention: [], treat: [['להציב מלכודות פרומון לניטור', 'Place pheromone traps for monitoring'], ['להקפיא מוצרים חשודים לשבוע במינוס 18', 'Freeze suspect goods for a week at -18°C']], chem: [['אין ליישם תכשיר על מזון או על משטח שבא איתו במגע', 'Never apply a product to food or food-contact surfaces']]
  },
  stored_beetle: {
    name: ['חיפושיות מחסן', 'Stored-product beetles'], group: 'insect', base: 'stored', purposes: ['חיפושיות מחסן'], forms: ['spray', 'aerosol'], days: 21,
    signs: ['חיפושיות חומות 2 עד 4 מ"מ בקמח, באורז, בתבלינים או במזון חיות', 'Brown beetles, 2 to 4 mm, in flour, rice, spices or pet food'],
    prevention: [], treat: [['להקפיא מוצרים חשודים לשבוע במינוס 18', 'Freeze suspect goods for a week at -18°C'], ['להציב מלכודות ניטור', 'Place monitoring traps']], chem: [['אין ליישם תכשיר על מזון או על משטח שבא איתו במגע', 'Never apply a product to food or food-contact surfaces']]
  },
  psocids_mites: {
    name: ['פסוקאים ואקריות מזון', 'Psocids and food mites'], group: 'other', base: 'stored', purposes: ['אקריות ופסוקאים מזיקים למזון'], forms: ['spray', 'aerosol'], days: 21,
    signs: ['חרקים בהירים זעירים, כ-1 מ"מ, במקום לח ועל עובש', 'Tiny pale insects, about 1 mm, in damp places and on mould'],
    prevention: [['להוריד לחות מתחת ל-50 אחוז ולטפל בעובש', 'Lower humidity below 50 percent and treat mould']], treat: [['לאוורר, לייבש ולנגב משטחים', 'Ventilate, dry and wipe surfaces']], chem: []
  },
  clothes_moth: {
    name: ['עש בגדים', 'Clothes moth'], group: 'insect', base: null, purposes: ['עשי בגדים'], forms: ['aerosol', 'spray'], days: 21,
    signs: ['חורים בצמר ובמשי; קורים ונרתיקי זחלים', 'Holes in wool and silk; webbing and larval cases'],
    prevention: [['לאחסן בגדי צמר נקיים בשקיות אטומות', 'Store clean woollens in sealed bags']],
    treat: [['לכבס ב-60 מעלות או להקפיא שבוע במינוס 18', 'Wash at 60°C or freeze for a week at -18°C'], ['לשאוב ארונות, שטיחים וסדקים', 'Vacuum wardrobes, carpets and cracks'], ['להציב מלכודות פרומון', 'Place pheromone traps']], chem: []
  },
  carpet_beetle: {
    name: ['חיפושית שטיחים', 'Carpet beetle'], group: 'insect', base: null, purposes: ['חיפושיות מזיקות לבד'], forms: ['spray', 'aerosol'], days: 21,
    signs: ['זחלים שעירים ונשלים ליד טקסטיל; חיפושית עגולה 2 עד 4 מ"מ בחלונות', 'Hairy larvae and skins near textiles; round beetle, 2 to 4 mm, at windows'],
    prevention: [['לפנות קיני ציפורים ופגרים מחללי גג', 'Remove bird nests and carcasses from roof voids']], treat: [['לשאוב ולנקות בקיטור שטיחים וריפודים', 'Vacuum and steam-clean carpets and upholstery']], chem: []
  },
  silverfish: {
    name: ['דג הכסף ומזיקי נייר', 'Silverfish and paper pests'], group: 'insect', base: 'crawling', purposes: ['מזיקי נייר', 'חרקים זוחלים אחרים'], forms: ['bait', 'dust', 'spray', 'aerosol'], days: 30,
    signs: ['חרק כסוף דמוי דג 10 עד 15 מ"מ; כרסום שטחי בנייר ובטפטים', 'Silvery fish-shaped insect, 10 to 15 mm; surface grazing on paper and wallpaper'],
    prevention: [['להוריד לחות ולאוורר חדרים רטובים', 'Lower humidity and ventilate wet rooms']], treat: [['להציב מלכודות דבק ליד ספרים ובחדרי רחצה', 'Place glue traps near books and in bathrooms']], chem: []
  },
  dust_mite: {
    name: ['קרדית אבק הבית', 'House dust mite'], group: 'other', base: null, purposes: ['קרדית אבק הבית'], forms: ['spray', 'aerosol'], days: 60,
    signs: ['לא נראית בעין; תלונות על אלרגיה', 'Not visible to the eye; allergy complaints'],
    prevention: [['כיסויים אטומים למזרן ולכריות', 'Allergen-proof mattress and pillow covers'], ['לחות מתחת ל-50 אחוז', 'Humidity below 50 percent']], treat: [['לכבס מצעים מדי שבוע ב-60 מעלות', 'Wash bedding weekly at 60°C'], ['לשאוב בשואב HEPA', 'Vacuum with a HEPA filter']], chem: []
  },
  pine_processionary: {
    name: ['תהלוכן האורן', 'Pine processionary'], group: 'insect', base: null, purposes: ['תהלוכן האורן'], forms: ['spray', 'granule'], days: 30, secondSchedule: true,
    signs: ['קיני משי לבנים באורנים; זחלים שעירים בתהלוכה; פריחה בעור', 'White silk nests in pines; hairy caterpillars in procession; skin rash'],
    prevention: [['להרחיק ילדים וחיות מהאורנים בתקופת הירידה', 'Keep children and pets away from pines while caterpillars descend']], treat: [['לגזום ולהשמיד קינים בציוד מגן מלא', 'Prune and destroy nests in full protective gear'], ['להתקין טבעות לכידה על הגזע', 'Fit trunk trap collars']], chem: []
  },
  sand_fly: {
    name: ['זבוב חול', 'Sand fly'], group: 'insect', base: null, purposes: [], forms: [], days: 14,
    signs: ['חרק בהיר ושעיר, 1 עד 3 מ"מ, כנפיים מורמות במנוחה; פעיל בחושך', 'Pale hairy insect, 1 to 3 mm, wings held up at rest; active in the dark'],
    prevention: [['להתקין רשתות צפופות, רשת רגילה נגד יתושים אינה מספיקה', 'Fit fine-mesh screens, ordinary mosquito mesh is not enough'], ['לסלק מזון ומסתור של מכרסמי בר ושפני סלע ליד הבית', 'Remove food and shelter for wild rodents and rock hyraxes near the house']],
    treat: [['להפעיל מאוורר באזור השינה ולהמליץ על ביגוד ארוך ודוחה חרקים', 'Run a fan in the sleeping area and advise long clothing and repellent']], chem: [['ההגנה האישית היא האמצעי היעיל ביותר. ערפול לא הוכיח יעילות בארץ', 'Personal protection works best. Fogging has not proved effective in Israel']]
  },
  bird_rodent_mites: {
    name: ['קרציוני עופות ומכרסמים', 'Bird and rodent mites'], group: 'other', base: null, purposes: [], forms: [], days: 7,
    signs: ['נקודות זעירות נעות, עד 1 מ"מ, ליד קן יונים או מכרסמים; עקיצות לא מוסברות', 'Tiny moving dots, up to 1 mm, near a pigeon or rodent nest; unexplained bites'],
    prevention: [['לאטום את מקום הקינון אחרי הפינוי', 'Seal the nesting place after clearing it']],
    treat: [['לאתר ולפנות את הקן ולחטא את סביבתו', 'Find and remove the nest and disinfect around it'], ['לשאוב קירות, ריפודים ומסגרות חלון', 'Vacuum walls, upholstery and window frames']], chem: [['אחרי סילוק המקור הנגיעות נעלמת בדרך כלל בלי תכשיר. בלי המקור הריסוס לא יעזור', 'Once the source is gone the mites usually disappear without a product. With the source in place, spraying will not help']]
  },
  pest_birds: {
    name: ['יונים, דרורים ועורבים', 'Pigeons, sparrows and crows'], group: 'other', base: null, purposes: [], forms: [], days: 30,
    signs: ['לשלשת על אדנים ומזגנים; קנים על משטחים גבוהים וצרים', 'Droppings on sills and air conditioners; nests on high narrow ledges'],
    prevention: [['לסגור מרפסות, עליות גג ופתחים ברשת', 'Close balconies, attics and openings with netting'], ['להפסיק האכלה ולסגור פחים ומקורות מזון', 'Stop feeding and close bins and food sources']],
    treat: [['להתקין דוקרנים או רשת במקומות הישיבה', 'Fit spikes or netting where birds perch'], ['להרטיב לשלשת בחומר חיטוי לפני איסוף, עם מסכה וכפפות', 'Wet droppings with disinfectant before removal, with a mask and gloves'], ['לברר מול רשות הטבע והגנים איזה היתר נדרש לפני לכידה או פגיעה בביצים', 'Check with the Nature and Parks Authority which permit is needed before trapping or handling eggs']], chem: [['אין תכשיר רשום נגד עופות', 'No product is registered against birds']]
  },
  field_rodents: {
    name: ['מריון, נברן, חולד ונוטריה', 'Jird, vole, mole rat and nutria'], group: 'rodent', base: null, purposes: [], forms: [], days: 14,
    signs: ['נברן: זנב קצר ופתחי מחילות צפופים; מריון: זנב שעיר עם קצה שחור; חולד: תלוליות עפר בלי פתח; נוטריה: מכרסם גדול ליד מים', 'Vole: short tail, dense burrow openings; jird: hairy tail with black tip; mole rat: soil mounds with no opening; nutria: large rodent near water'],
    prevention: [['לפנות עשבייה, גזם ופסולת צמחית משולי היישוב', 'Clear weeds, cuttings and plant waste from the edge of the settlement']],
    treat: [['להציב מלכודת בפתח המחילה לנברן, ומלכודת כלוב על הגדה לנוטריה', 'Set a trap at the burrow opening for voles, and a cage trap on the bank for nutria'], ['לשקול תיבות קינון לתנשמות ולבזים כאמצעי משלים', 'Consider nest boxes for barn owls and kestrels as a supporting measure']], chem: [['פגר מורעל מסכן עופות דורסים וחיות בר. אין תכשיר רשום לנוטריה', 'A poisoned carcass endangers raptors and wildlife. No product is registered for nutria']]
  },
  african_snail: {
    name: ['חילזון אפריקני ענק', 'Giant African snail'], group: 'other', base: null, purposes: [], forms: [], days: 14,
    signs: ['קונכייה חרוטית צהבהבה עם פסים חומים, עד כ-20 ס"מ; שבלול הגינה מגיע ל-4 ס"מ בלבד', 'Conical yellowish shell with brown stripes, up to about 20 cm; the garden snail reaches only 4 cm'],
    prevention: [['לא להעביר אדמה, צמחים או חלזונות מהמקום', 'Do not move soil, plants or snails from the site']],
    treat: [['לתעד ולדווח למשרד להגנת הסביבה ולרשות הטבע והגנים, זה מין פולש', 'Document and report to the Ministry and the Nature and Parks Authority, it is an invasive species'], ['לא לגעת בידיים חשופות, החילזון עלול לשאת טפיל שפוגע במוח', 'Do not touch with bare hands, the snail may carry a parasite that harms the brain']], chem: [['אין תכשיר רשום לפי חומר הלימוד. לבדוק במאגר', 'No registered product according to the course material. Check the registry']]
  },
  venomous_arthropods: {
    name: ['עקרבים, עכבישים ונדלים', 'Scorpions, spiders and centipedes'], group: 'other', base: null, purposes: [], forms: [], days: 14,
    signs: ['עקרב: צבתות וזנב עם עוקץ; נדל: גוף שטוח ופרוק עם זוג רגליים בכל פרק; עכביש: 8 רגליים וקורים', 'Scorpion: pincers and a stinging tail; centipede: flat segmented body, one leg pair per segment; spider: 8 legs and webs'],
    prevention: [['להתקין סף דלת ולסתום סדקים ופתחים', 'Fit a door sweep and seal cracks and openings'], ['לפנות אבנים, גרוטאות וערמות עץ שצמודות לבית', 'Clear stones, junk and woodpiles next to the house']],
    treat: [['להוציא פרט בודד בכלי סגור, בלי מגע ישיר', 'Remove a single animal in a closed container, without direct contact']], chem: [['אחרי עקיצת עקרב או הכשת עכביש לפנות מיד לעזרה רפואית: מד"א 101', 'After a scorpion sting or spider bite get medical help at once: emergency services, 101']]
  },
  nuisance_arthropods: {
    name: ['סרחן חום, רבי-רגליים וטחביות', 'Stink bugs, millipedes and woodlice'], group: 'other', base: null, purposes: ['חרקים זוחלים אחרים'], forms: ['spray'], days: 14,
    signs: ['סרחן: גוף רחב כמגן וריח חריף; רב-רגל: גוף גלילי שחור; טחבית: אפורה, במקומות לחים', 'Stink bug: shield-shaped body, strong smell; millipede: black cylindrical body; woodlouse: grey, in damp places'],
    prevention: [['לסגור סדקים, חלונות וסף דלת לפני הסתיו, כשהסרחן מחפש מחסה', 'Close cracks, windows and door gaps before autumn, when stink bugs seek shelter'], ['להפחית לחות, עלים ופסולת צמחית ליד הקירות', 'Reduce damp, leaves and plant waste near walls']],
    treat: [['לטאטא או לשאוב פרטים בודדים ולהוציא אותם', 'Sweep or vacuum single animals and take them out']], chem: [['תכשיר מתאים רק למופע המוני שגורם מטרד בפועל', 'A product is justified only for a mass appearance that causes an actual nuisance']]
  },
  other_crawling: {
    name: ['חרק זוחל אחר', 'Other crawling insect'], group: 'insect', base: 'crawling', purposes: ['חרקים זוחלים אחרים', 'פרוקי רגלים אחרים'], forms: ['spray', 'dust', 'aerosol', 'bait'], days: 14,
    signs: ['לא זוהה מין מדויק', 'Exact species not identified'], prevention: [], treat: [['לאסוף דגימה לזיהוי מעבדה לפני בחירת תכשיר', 'Collect a sample for lab identification before choosing a product'], ['להציב מלכודות דבק', 'Place glue traps']], chem: []
  },
  other_flying: {
    name: ['חרק מעופף אחר', 'Other flying insect'], group: 'insect', base: 'flying', purposes: ['חרקים מעופפים אחרים'], forms: ['aerosol', 'spray'], days: 14,
    signs: ['לא זוהה מין מדויק', 'Exact species not identified'], prevention: [], treat: [['לאסוף דגימה לזיהוי לפני בחירת תכשיר', 'Collect a sample for identification before choosing a product'], ['להציב מלכודות אור או דבק', 'Place light or glue traps']], chem: []
  }
};
Object.keys(PESTS).forEach(function (id) { PESTS[id].id = id; });

var FINDING_TYPES = {
  live: ['פרט חי', 'Live pest'], dead: ['פרט מת', 'Dead pest'], droppings: ['גללים', 'Droppings'], secretion: ['הפרשה או כתם', 'Secretion or stain'],
  nest: ['קן', 'Nest'], eggs: ['ביצים או תטולות', 'Eggs or egg cases'], skin: ['נשל', 'Shed skin'], damage: ['נזק או כרסום', 'Damage or gnawing'],
  entry: ['נקודת כניסה', 'Entry point'], conducive: ['תנאי שמושך מזיקים', 'Conducive condition']
};
