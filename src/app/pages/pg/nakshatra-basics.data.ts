// Deity and symbol of the nakshatras without full notes (all but the Ketu ones, see ketu-nakshatra.data.ts).
// Lord, signs, degrees and navamsas are calculated in the dialog.
import type { KnLang } from './ketu-nakshatra.data';
import type { NAKSHATRA_NAMES } from './pg.data';

type NakshatraName = (typeof NAKSHATRA_NAMES)[number];

export type NakshatraBasics = { deity: string; symbol: string };

export const NAKSHATRA_LORD_LABEL: Record<KnLang, string> = {
  en: 'Nakshatra Lord',
  te: 'నక్షత్రాధిపతి',
  hi: 'नक्षत्र स्वामी',
};

const basics = (en: string, te: string, hi: string): Record<KnLang, NakshatraBasics> => {
  const parse = (text: string): NakshatraBasics => {
    const [deity, symbol] = text.split('|');
    return { deity, symbol };
  };
  return { en: parse(en), te: parse(te), hi: parse(hi) };
};

// Each text is 'deity|symbol', in English, Telugu and Hindi.
export const NAKSHATRA_BASICS: Partial<Record<NakshatraName, Record<KnLang, NakshatraBasics>>> = {
  Bharani: basics('Yama|Yoni (Womb)', 'యముడు|యోని (గర్భం)', 'यम|योनि (गर्भ)'),
  Krittika: basics('Agni|Razor / Flame', 'అగ్ని|క్షురకత్తి / జ్వాల', 'अग्नि|उस्तरा / ज्वाला'),
  Rohini: basics('Brahma (Prajapati)|Ox Cart', 'బ్రహ్మ (ప్రజాపతి)|ఎద్దుల బండి', 'ब्रह्मा (प्रजापति)|बैलगाड़ी'),
  Mrigashira: basics("Soma (Moon God)|Deer's Head", 'సోముడు (చంద్రుడు)|జింక తల', 'सोम (चंद्र देव)|हिरण का सिर'),
  Ardra: basics('Rudra|Teardrop', 'రుద్రుడు|కన్నీటి బొట్టు', 'रुद्र|आँसू की बूँद'),
  Punarvasu: basics('Aditi|Bow and Quiver', 'అదితి|విల్లు, అమ్ములపొది', 'अदिति|धनुष और तरकश'),
  Pushya: basics("Brihaspati|Cow's Udder", 'బృహస్పతి|ఆవు పొదుగు', 'बृहस्पति|गाय का थन'),
  Ashlesha: basics('Nagas (Serpents)|Coiled Serpent', 'నాగదేవతలు (సర్పాలు)|చుట్టుకున్న సర్పం', 'नाग (सर्प)|कुंडली मारे सर्प'),
  'Purva Phalguni': basics('Bhaga|Front Legs of a Bed', 'భగుడు|మంచం ముందు కాళ్ళు', 'भग|पलंग के अगले पाए'),
  'Uttara Phalguni': basics('Aryaman|Back Legs of a Bed', 'అర్యముడు|మంచం వెనుక కాళ్ళు', 'अर्यमा|पलंग के पिछले पाए'),
  Hasta: basics('Savitar (Sun God)|Hand', 'సవిత (సూర్య దేవుడు)|చేయి', 'सविता (सूर्य देव)|हाथ'),
  Chitra: basics('Tvashtar (Vishwakarma)|Bright Jewel', 'త్వష్ట (విశ్వకర్మ)|మెరిసే రత్నం', 'त्वष्टा (विश्वकर्मा)|चमकता रत्न'),
  Swati: basics('Vayu|Young Shoot in the Wind', 'వాయువు|గాలిలో ఊగే మొలక', 'वायु|हवा में झूमता अंकुर'),
  Vishakha: basics('Indra and Agni|Triumphal Arch', 'ఇంద్రాగ్నులు|విజయ తోరణం', 'इंद्र और अग्नि|विजय तोरण'),
  Anuradha: basics('Mitra|Lotus', 'మిత్రుడు|తామర పువ్వు', 'मित्र|कमल'),
  Jyeshta: basics('Indra|Circular Amulet / Earring', 'ఇంద్రుడు|గుండ్రటి తాయెత్తు / చెవిపోగు', 'इंद्र|गोल ताबीज / कुंडल'),
  'Purva Ashadha': basics('Apas (Waters)|Winnowing Basket', 'ఆపః (జల దేవతలు)|చేట', 'आपः (जल देवता)|सूप'),
  'Uttara Ashadha': basics('Vishvedevas|Elephant Tusk', 'విశ్వేదేవతలు|ఏనుగు దంతం', 'विश्वेदेव|हाथी दाँत'),
  Sravana: basics('Vishnu|Ear / Three Footprints', 'విష్ణువు|చెవి / మూడు పాదముద్రలు', 'विष्णु|कान / तीन पदचिह्न'),
  Dhanishta: basics('Eight Vasus|Drum', 'అష్ట వసువులు|మృదంగం', 'अष्ट वसु|मृदंग'),
  Satabhisha: basics('Varuna|Empty Circle', 'వరుణుడు|ఖాళీ వృత్తం', 'वरुण|खाली वृत्त'),
  'Purva Bhadra': basics('Aja Ekapada|Front Legs of a Funeral Cot', 'అజ ఏకపాదుడు|పాడె ముందు కాళ్ళు', 'अज एकपाद|अर्थी के अगले पाए'),
  'Uttara Bhadra': basics('Ahirbudhnya|Back Legs of a Funeral Cot', 'అహిర్బుధ్న్యుడు|పాడె వెనుక కాళ్ళు', 'अहिर्बुध्न्य|अर्थी के पिछले पाए'),
  Revati: basics('Pushan|Fish', 'పూషుడు|చేప', 'पूषा|मछली'),
};
