import { Graha } from '../../shared/services';
import { GRAHA_ABBREVIATIONS, RASI_NAMES } from '../../shared/utils';
import {
  BALADI,
  FIXED_KARANA_NAMES,
  HOUSE_ORDINALS,
  JAGRADADI,
  MOVABLE_KARANA_NAMES,
  NAKSHATRA_NAMES,
  TITHI_NAMES,
  WEEKDAY_NAMES,
  YOGA_NAMES,
} from '../pg/pg.data';
import { PgAspectKind } from '../pg/pg.model';
import { DV_TAB_TEXT, DvTabTextKey } from './detailed-view-tabs.i18n';

// Languages of the detailed view (this route only; the rest of the app stays in English).
export type DvLang = 'en' | 'te' | 'hi';

export const DV_LANGUAGES: { value: DvLang; label: string; english: string }[] = [
  { value: 'en', label: 'English', english: 'English' },
  { value: 'te', label: 'తెలుగు', english: 'Telugu' },
  { value: 'hi', label: 'हिन्दी', english: 'Hindi' },
];

const EN_TEXT = {
  skip: 'Skip to charts',
  home: 'Home',
  detailedView: 'Detailed view',
  birthChart: 'Birth chart',
  birthDetails: 'Birth details',
  dateOfBirth: 'Date of birth:',
  timeOfBirth: 'Time of birth:',
  placeOfBirth: 'Place of birth:',
  chartStyle: 'Chart style',
  north: 'North Indian',
  south: 'South Indian',
  textSize: 'Text size',
  smaller: 'Smaller text',
  larger: 'Larger text',
  language: 'Language',
  missingTitle: 'Birth details are missing',
  missingBody:
    'This page needs a birth chart. Go back to the home page, enter the birth details, press Show Chart and then choose Detailed view.',
  goHome: 'Go to the home page',
  errorTitle: 'The chart could not be prepared',
  errorBody: 'Something went wrong while calculating the chart. Please reload the page to try again.',
  preparing: 'Preparing your chart…',
  transitBanner: 'Transits (outer ring) show where the planets are on {time}.',
  updateNow: 'Update to now',
  chartOptions: 'Chart options',
  chartOptionsAria: 'Chart options (used by both charts)',
  showTransits: 'Show transits',
  arudhaPadas: 'Arudha Padas',
  arudhaHint: 'Arudha padas (A1–A12, UL), with Karakamsha Lagna (KL) and Hora Lagna (HL)',
  aspects: 'Aspects',
  clearAspects: 'Clear aspects',
  charts: 'Charts',
  d1Subtitle: 'Rasi · Birth chart',
  d1Label: 'D1 Rasi',
  divisionalChart: 'Divisional chart',
  planetPositions: 'Planet positions',
  colPlanet: 'Planet',
  colSign: 'Sign',
  colDegree: 'Degree',
  colNakshatra: 'Nakshatra',
  colPada: 'Pada',
  colAvastha: 'Avastha',
  colSpeed: 'Speed',
  avasthaHint: 'Jagradadi / Baladi avastha',
  speedHint: 'Daily motion and gati',
  retro: 'Retro',
  retrograde: 'Retrograde',
  combust: 'Combust',
  ketuLink: '{graha} in {nakshatra} (Ketu nakshatra): view predictions',
  nakshatraLink: '{graha} in {nakshatra}: view nakshatra details',
  positionsLegend:
    'Speed is degrees per day. Press a nakshatra to read its details; Ketu nakshatras also have predictions.',
  panchang: 'Panchang',
  tithi: 'Tithi',
  vara: 'Vara',
  nakshatra: 'Nakshatra',
  yoga: 'Yoga',
  karana: 'Karana',
  hora: 'Hora',
  tithiDetail: '{n} of 30 · {p}% elapsed',
  varaDetail: 'Lord {lord} · sunrise {rise}, sunset {set}',
  nakshatraDetail: 'Lord {lord} · {p}% elapsed',
  elapsed: '{p}% elapsed',
  karanaDetail: '{kind} · {p}% elapsed',
  chara: 'Chara',
  sthira: 'Sthira',
  dayHora: 'Day hora {n} of 12',
  nightHora: 'Night hora {n} of 12',
  specialPoints: 'Special points',
  d22: '22nd Dreshkana (Lagna / Moon)',
  d22Detail: 'Dreshkana sign 210° on from the Lagna and the Moon',
  n64: '64th Navamsha (Lagna / Moon)',
  n64Detail: 'Navamsha sign 210° on from the Lagna and the Moon',
  dagdha: 'Dagdha Rashis',
  dagdhaDetail: 'Burnt signs for the birth tithi',
  none: 'None',
  yogiPoint: 'Yogi Point',
  yogiDetail: '{nakshatra} · Yogi planet: {lord}',
  avayogiPoint: 'Avayogi Point',
  avayogiDetail: '{nakshatra} · Avayogi planet: {lord}',
  avayogiDup: 'Avayogi / Duplicate Yogi',
  dupDetail: 'Duplicate Yogi: lord of the Yogi Point’s sign',
  chartAria: '{label} chart. Right-click a sign for transits and aspects.',
  menuSign: 'Sign: {sign}',
  showArudhas: 'Show Arudha Padas',
  aspectsFromSign: 'Show aspects from this sign',
  tipNone: 'Tip: choose an aspect type above, or right-click any sign, to see aspects.',
  tipHover:
    'Move the pointer over a planet to see its aspects, or over a sign to see which planets aspect it.',
  pinnedTitle: '{kind} from {sign}',
  pinnedEmpty: ' (no planet here: the 7th aspect every planet casts)',
  fromIt: '{ord} from it',
  grahaAspects: '{graha} in {sign} aspects {targets}.',
  signAspects: '{sign} aspects {targets}.',
  aspectedBy: '{sign} is aspected by {names}.',
  aspectFrom: '{graha} from {sign} ({ord})',
  noAspect: 'No planet aspects {sign}.',
};

export type DvTextKey = keyof typeof EN_TEXT;

const TE_TEXT: Record<DvTextKey, string> = {
  skip: 'చక్రాలకు వెళ్ళండి',
  home: 'హోమ్',
  detailedView: 'వివరణాత్మక వీక్షణ',
  birthChart: 'జన్మ చక్రం',
  birthDetails: 'జన్మ వివరాలు',
  dateOfBirth: 'జన్మ తేదీ:',
  timeOfBirth: 'జన్మ సమయం:',
  placeOfBirth: 'జన్మ స్థలం:',
  chartStyle: 'చక్ర శైలి',
  north: 'ఉత్తర భారత',
  south: 'దక్షిణ భారత',
  textSize: 'అక్షరాల పరిమాణం',
  smaller: 'చిన్న అక్షరాలు',
  larger: 'పెద్ద అక్షరాలు',
  language: 'భాష',
  missingTitle: 'జన్మ వివరాలు లేవు',
  missingBody:
    'ఈ పేజీకి జన్మ చక్రం అవసరం. హోమ్ పేజీకి వెళ్ళి, జన్మ వివరాలు నమోదు చేసి, Show Chart నొక్కి, ఆపై Detailed view ఎంచుకోండి.',
  goHome: 'హోమ్ పేజీకి వెళ్ళండి',
  errorTitle: 'చక్రాన్ని సిద్ధం చేయలేకపోయాము',
  errorBody: 'చక్రం లెక్కించడంలో లోపం జరిగింది. దయచేసి పేజీని మళ్ళీ లోడ్ చేయండి.',
  preparing: 'మీ చక్రం సిద్ధమవుతోంది…',
  transitBanner: 'గోచారం (బయటి వలయం) {time} నాటి గ్రహ స్థితులను చూపుతుంది.',
  updateNow: 'ఇప్పటికి నవీకరించండి',
  chartOptions: 'చక్ర ఎంపికలు',
  chartOptionsAria: 'చక్ర ఎంపికలు (రెండు చక్రాలకూ)',
  showTransits: 'గోచారం చూపించు',
  arudhaPadas: 'ఆరూఢ పదాలు',
  arudhaHint: 'ఆరూఢ పదాలు (A1–A12, UL), కారకాంశ లగ్నం (KL), హోరా లగ్నం (HL) తో',
  aspects: 'దృష్టులు',
  clearAspects: 'దృష్టులు తొలగించు',
  charts: 'చక్రాలు',
  d1Subtitle: 'రాశి · జన్మ చక్రం',
  d1Label: 'D1 రాశి',
  divisionalChart: 'వర్గ చక్రం',
  planetPositions: 'గ్రహ స్థితులు',
  colPlanet: 'గ్రహం',
  colSign: 'రాశి',
  colDegree: 'అంశలు',
  colNakshatra: 'నక్షత్రం',
  colPada: 'పాదం',
  colAvastha: 'అవస్థ',
  colSpeed: 'వేగం',
  avasthaHint: 'జాగ్రదాది / బాలాది అవస్థ',
  speedHint: 'దైనిక గతి',
  retro: 'వక్రి',
  retrograde: 'వక్రి',
  combust: 'అస్తంగతం',
  ketuLink: '{nakshatra}లో {graha} (కేతు నక్షత్రం): ఫలితాలు చూడండి',
  nakshatraLink: '{nakshatra}లో {graha}: నక్షత్ర వివరాలు చూడండి',
  positionsLegend:
    'వేగం రోజుకు అంశలలో. వివరాల కోసం నక్షత్రాన్ని నొక్కండి; కేతు నక్షత్రాలకు ఫలితాలు కూడా ఉన్నాయి.',
  panchang: 'పంచాంగం',
  tithi: 'తిథి',
  vara: 'వారం',
  nakshatra: 'నక్షత్రం',
  yoga: 'యోగం',
  karana: 'కరణం',
  hora: 'హోర',
  tithiDetail: '30 లో {n} · {p}% గడిచింది',
  varaDetail: 'అధిపతి {lord} · సూర్యోదయం {rise}, సూర్యాస్తమయం {set}',
  nakshatraDetail: 'అధిపతి {lord} · {p}% గడిచింది',
  elapsed: '{p}% గడిచింది',
  karanaDetail: '{kind} · {p}% గడిచింది',
  chara: 'చర',
  sthira: 'స్థిర',
  dayHora: 'పగటి హోర 12 లో {n}',
  nightHora: 'రాత్రి హోర 12 లో {n}',
  specialPoints: 'ప్రత్యేక బిందువులు',
  d22: '22వ ద్రేక్కాణం (లగ్నం / చంద్రుడు)',
  d22Detail: 'లగ్నం, చంద్రుల నుండి 210° తరువాతి ద్రేక్కాణ రాశి',
  n64: '64వ నవాంశ (లగ్నం / చంద్రుడు)',
  n64Detail: 'లగ్నం, చంద్రుల నుండి 210° తరువాతి నవాంశ రాశి',
  dagdha: 'దగ్ధ రాశులు',
  dagdhaDetail: 'జన్మ తిథికి దగ్ధ రాశులు',
  none: 'లేవు',
  yogiPoint: 'యోగి బిందువు',
  yogiDetail: '{nakshatra} · యోగి గ్రహం: {lord}',
  avayogiPoint: 'అవయోగి బిందువు',
  avayogiDetail: '{nakshatra} · అవయోగి గ్రహం: {lord}',
  avayogiDup: 'అవయోగి / ద్వితీయ యోగి',
  dupDetail: 'ద్వితీయ యోగి: యోగి బిందువు రాశి అధిపతి',
  chartAria: '{label} చక్రం. గోచారం, దృష్టుల కోసం రాశిపై రైట్-క్లిక్ చేయండి.',
  menuSign: 'రాశి: {sign}',
  showArudhas: 'ఆరూఢ పదాలు చూపించు',
  aspectsFromSign: 'ఈ రాశి నుండి దృష్టులు',
  tipNone: 'సూచన: దృష్టులు చూడడానికి పైన దృష్టి రకం ఎంచుకోండి, లేదా ఏదైనా రాశిపై రైట్-క్లిక్ చేయండి.',
  tipHover:
    'గ్రహం దృష్టులు చూడడానికి దానిపై, ఏ గ్రహాలు ఒక రాశిని చూస్తున్నాయో తెలుసుకోవడానికి ఆ రాశిపై పాయింటర్ ఉంచండి.',
  pinnedTitle: '{sign} నుండి {kind}',
  pinnedEmpty: ' (ఇక్కడ గ్రహం లేదు: ప్రతి గ్రహం చూసే 7వ దృష్టి)',
  fromIt: 'దీని నుండి {ord}',
  grahaAspects: '{graha} ({sign}) దృష్టి: {targets}.',
  signAspects: '{sign} దృష్టి: {targets}.',
  aspectedBy: '{sign} పై దృష్టి: {names}.',
  aspectFrom: '{graha} — {sign} నుండి ({ord})',
  noAspect: '{sign} పై ఏ గ్రహ దృష్టి లేదు.',
};

const HI_TEXT: Record<DvTextKey, string> = {
  skip: 'चार्ट पर जाएँ',
  home: 'होम',
  detailedView: 'विस्तृत दृश्य',
  birthChart: 'जन्म कुंडली',
  birthDetails: 'जन्म विवरण',
  dateOfBirth: 'जन्म तिथि:',
  timeOfBirth: 'जन्म समय:',
  placeOfBirth: 'जन्म स्थान:',
  chartStyle: 'कुंडली शैली',
  north: 'उत्तर भारतीय',
  south: 'दक्षिण भारतीय',
  textSize: 'अक्षर आकार',
  smaller: 'छोटे अक्षर',
  larger: 'बड़े अक्षर',
  language: 'भाषा',
  missingTitle: 'जन्म विवरण उपलब्ध नहीं',
  missingBody:
    'इस पृष्ठ के लिए जन्म कुंडली चाहिए। होम पृष्ठ पर जाकर जन्म विवरण भरें, Show Chart दबाएँ और फिर Detailed view चुनें।',
  goHome: 'होम पृष्ठ पर जाएँ',
  errorTitle: 'कुंडली तैयार नहीं हो सकी',
  errorBody: 'कुंडली की गणना में त्रुटि हुई। कृपया पृष्ठ फिर से लोड करें।',
  preparing: 'आपकी कुंडली तैयार हो रही है…',
  transitBanner: 'गोचर (बाहरी घेरा) {time} की ग्रह स्थिति दिखाता है।',
  updateNow: 'अभी के लिए अद्यतन करें',
  chartOptions: 'कुंडली विकल्प',
  chartOptionsAria: 'कुंडली विकल्प (दोनों कुंडलियों के लिए)',
  showTransits: 'गोचर दिखाएँ',
  arudhaPadas: 'आरूढ़ पद',
  arudhaHint: 'आरूढ़ पद (A1–A12, UL), कारकांश लग्न (KL) और होरा लग्न (HL) सहित',
  aspects: 'दृष्टि',
  clearAspects: 'दृष्टि हटाएँ',
  charts: 'कुंडलियाँ',
  d1Subtitle: 'राशि · जन्म कुंडली',
  d1Label: 'D1 राशि',
  divisionalChart: 'वर्ग कुंडली',
  planetPositions: 'ग्रह स्थिति',
  colPlanet: 'ग्रह',
  colSign: 'राशि',
  colDegree: 'अंश',
  colNakshatra: 'नक्षत्र',
  colPada: 'पद',
  colAvastha: 'अवस्था',
  colSpeed: 'गति',
  avasthaHint: 'जाग्रदादि / बालादि अवस्था',
  speedHint: 'दैनिक गति',
  retro: 'वक्री',
  retrograde: 'वक्री',
  combust: 'अस्त',
  ketuLink: '{nakshatra} में {graha} (केतु नक्षत्र): फल देखें',
  nakshatraLink: '{nakshatra} में {graha}: नक्षत्र विवरण देखें',
  positionsLegend:
    'गति अंश प्रति दिन में है। विवरण के लिए नक्षत्र दबाएँ; केतु नक्षत्रों के फल भी दिए गए हैं।',
  panchang: 'पंचांग',
  tithi: 'तिथि',
  vara: 'वार',
  nakshatra: 'नक्षत्र',
  yoga: 'योग',
  karana: 'करण',
  hora: 'होरा',
  tithiDetail: '30 में से {n} · {p}% बीता',
  varaDetail: 'स्वामी {lord} · सूर्योदय {rise}, सूर्यास्त {set}',
  nakshatraDetail: 'स्वामी {lord} · {p}% बीता',
  elapsed: '{p}% बीता',
  karanaDetail: '{kind} · {p}% बीता',
  chara: 'चर',
  sthira: 'स्थिर',
  dayHora: 'दिन होरा 12 में से {n}',
  nightHora: 'रात्रि होरा 12 में से {n}',
  specialPoints: 'विशेष बिंदु',
  d22: '22वाँ द्रेष्काण (लग्न / चंद्र)',
  d22Detail: 'लग्न और चंद्र से 210° आगे की द्रेष्काण राशि',
  n64: '64वाँ नवांश (लग्न / चंद्र)',
  n64Detail: 'लग्न और चंद्र से 210° आगे की नवांश राशि',
  dagdha: 'दग्ध राशियाँ',
  dagdhaDetail: 'जन्म तिथि की दग्ध राशियाँ',
  none: 'कोई नहीं',
  yogiPoint: 'योगी बिंदु',
  yogiDetail: '{nakshatra} · योगी ग्रह: {lord}',
  avayogiPoint: 'अवयोगी बिंदु',
  avayogiDetail: '{nakshatra} · अवयोगी ग्रह: {lord}',
  avayogiDup: 'अवयोगी / द्वितीय योगी',
  dupDetail: 'द्वितीय योगी: योगी बिंदु की राशि का स्वामी',
  chartAria: '{label} कुंडली। गोचर और दृष्टि के लिए राशि पर राइट-क्लिक करें।',
  menuSign: 'राशि: {sign}',
  showArudhas: 'आरूढ़ पद दिखाएँ',
  aspectsFromSign: 'इस राशि से दृष्टि',
  tipNone: 'सुझाव: दृष्टि देखने के लिए ऊपर दृष्टि का प्रकार चुनें, या किसी राशि पर राइट-क्लिक करें।',
  tipHover:
    'ग्रह की दृष्टि देखने के लिए उस पर, और किसी राशि पर कौन-से ग्रह दृष्टि डालते हैं यह देखने के लिए उस राशि पर पॉइंटर रखें।',
  pinnedTitle: '{sign} से {kind}',
  pinnedEmpty: ' (यहाँ कोई ग्रह नहीं: हर ग्रह की 7वीं दृष्टि)',
  fromIt: 'इससे {ord}',
  grahaAspects: '{graha} ({sign}) की दृष्टि: {targets}।',
  signAspects: '{sign} की दृष्टि: {targets}।',
  aspectedBy: '{sign} पर दृष्टि: {names}।',
  aspectFrom: '{graha} — {sign} से ({ord})',
  noAspect: '{sign} पर किसी ग्रह की दृष्टि नहीं।',
};

type DvTerms = {
  locale: string;
  planets: Record<Graha, string>;
  planetAbbr: Record<Graha, string>;
  ascendant: string;
  ascendantAbbr: string;
  // The Ascendant's label inside the charts (short, as it shares the sign with the planets).
  ascendantChart: string;
  rasis: string[];
  nakshatras: string[];
  tithis: string[];
  purnima: string;
  amavasya: string;
  shukla: string;
  krishna: string;
  yogas: string[];
  karanas: Record<string, string>;
  weekdays: string[];
  jagradadi: Record<string, string>;
  baladi: Record<string, string>;
  gati: Record<string, string>;
  vargas: Record<string, string>;
  aspectKinds: Record<PgAspectKind, string>;
  ordinal: (n: number) => string;
};

const identity = (names: readonly string[]) => Object.fromEntries(names.map((name) => [name, name]));

const EN_TERMS: DvTerms = {
  locale: 'en-GB',
  planets: {
    Sun: 'Sun',
    Moon: 'Moon',
    Mars: 'Mars',
    Mercury: 'Mercury',
    Jupiter: 'Jupiter',
    Venus: 'Venus',
    Saturn: 'Saturn',
    Rahu: 'Rahu',
    Ketu: 'Ketu',
  },
  planetAbbr: GRAHA_ABBREVIATIONS,
  ascendant: 'Ascendant',
  ascendantAbbr: 'As',
  ascendantChart: 'Asc',
  rasis: [...RASI_NAMES],
  nakshatras: [...NAKSHATRA_NAMES],
  tithis: [...TITHI_NAMES],
  purnima: 'Purnima',
  amavasya: 'Amavasya',
  shukla: 'Shukla',
  krishna: 'Krishna',
  yogas: [...YOGA_NAMES],
  karanas: identity([...FIXED_KARANA_NAMES, ...MOVABLE_KARANA_NAMES]),
  weekdays: [...WEEKDAY_NAMES],
  jagradadi: identity(Object.values(JAGRADADI)),
  baladi: identity(BALADI),
  gati: identity(['Vikala', 'Vakri', 'Margi', 'Mandatara', 'Manda', 'Sama', 'Chara', 'Atichara']),
  vargas: {},
  aspectKinds: {
    parashari: 'Parashari aspects',
    rasi: 'Rasi aspects (Jaimini)',
    nadi: 'Nadi aspects (5, 7, 9)',
  },
  ordinal: (n) => HOUSE_ORDINALS[n - 1],
};

const TE_TERMS: DvTerms = {
  locale: 'te-IN',
  planets: {
    Sun: 'సూర్యుడు',
    Moon: 'చంద్రుడు',
    Mars: 'కుజుడు',
    Mercury: 'బుధుడు',
    Jupiter: 'గురువు',
    Venus: 'శుక్రుడు',
    Saturn: 'శని',
    Rahu: 'రాహువు',
    Ketu: 'కేతువు',
  },
  planetAbbr: {
    Sun: 'సూ',
    Moon: 'చం',
    Mars: 'కు',
    Mercury: 'బు',
    Jupiter: 'గు',
    Venus: 'శు',
    Saturn: 'శ',
    Rahu: 'రా',
    Ketu: 'కే',
  },
  ascendant: 'లగ్నం',
  ascendantAbbr: 'ల',
  ascendantChart: 'లగ్నం',
  rasis: ['మేషం', 'వృషభం', 'మిథునం', 'కర్కాటకం', 'సింహం', 'కన్య', 'తుల', 'వృశ్చికం', 'ధనుస్సు', 'మకరం', 'కుంభం', 'మీనం'],
  nakshatras: [
    'అశ్విని', 'భరణి', 'కృత్తిక', 'రోహిణి', 'మృగశిర', 'ఆర్ద్ర', 'పునర్వసు', 'పుష్యమి', 'ఆశ్లేష',
    'మఘ', 'పుబ్బ', 'ఉత్తర', 'హస్త', 'చిత్త', 'స్వాతి', 'విశాఖ', 'అనూరాధ', 'జ్యేష్ఠ',
    'మూల', 'పూర్వాషాఢ', 'ఉత్తరాషాఢ', 'శ్రవణం', 'ధనిష్ఠ', 'శతభిషం', 'పూర్వాభాద్ర', 'ఉత్తరాభాద్ర', 'రేవతి',
  ],
  tithis: [
    'పాడ్యమి', 'విదియ', 'తదియ', 'చవితి', 'పంచమి', 'షష్ఠి', 'సప్తమి',
    'అష్టమి', 'నవమి', 'దశమి', 'ఏకాదశి', 'ద్వాదశి', 'త్రయోదశి', 'చతుర్దశి',
  ],
  purnima: 'పౌర్ణమి',
  amavasya: 'అమావాస్య',
  shukla: 'శుక్ల',
  krishna: 'కృష్ణ',
  yogas: [
    'విష్కంభ', 'ప్రీతి', 'ఆయుష్మాన్', 'సౌభాగ్య', 'శోభన', 'అతిగండ', 'సుకర్మ', 'ధృతి', 'శూల',
    'గండ', 'వృద్ధి', 'ధ్రువ', 'వ్యాఘాత', 'హర్షణ', 'వజ్ర', 'సిద్ధి', 'వ్యతీపాత', 'వరీయాన్',
    'పరిఘ', 'శివ', 'సిద్ధ', 'సాధ్య', 'శుభ', 'శుక్ల', 'బ్రహ్మ', 'ఐంద్ర', 'వైధృతి',
  ],
  karanas: {
    Bava: 'బవ',
    Balava: 'బాలవ',
    Kaulava: 'కౌలవ',
    Taitila: 'తైతిల',
    Garaja: 'గరజ',
    Vanija: 'వణిజ',
    Vishti: 'విష్టి',
    Shakuni: 'శకుని',
    Chatushpada: 'చతుష్పాద',
    Naga: 'నాగ',
    Kimstughna: 'కింస్తుఘ్న',
  },
  weekdays: ['ఆదివారం', 'సోమవారం', 'మంగళవారం', 'బుధవారం', 'గురువారం', 'శుక్రవారం', 'శనివారం'],
  jagradadi: { Alert: 'జాగ్రత్', Dream: 'స్వప్న', Sleep: 'సుషుప్తి' },
  baladi: { Inf: 'బాల', Yth: 'కుమార', Ado: 'యువ', Old: 'వృద్ధ', Dd: 'మృత' },
  gati: {
    Vikala: 'వికల',
    Vakri: 'వక్రి',
    Margi: 'మార్గి',
    Mandatara: 'మందతర',
    Manda: 'మంద',
    Sama: 'సమ',
    Chara: 'చర',
    Atichara: 'అతిచర',
  },
  vargas: {
    D2: 'D2 - హోర',
    D3: 'D3 - ద్రేక్కాణం',
    D3V: 'D3V - ద్రేక్కాణం (వారణాసి)',
    D3J: 'D3J - ద్రేక్కాణం (జగన్నాథ)',
    D3S: 'D3S - ద్రేక్కాణం (సోమనాథ)',
    D4: 'D4 - చతుర్థాంశ',
    D6: 'D6 - షష్ఠాంశ',
    D8: 'D8 - అష్టాంశ',
    D9: 'D9 - నవాంశ',
    D10: 'D10 - దశాంశ',
    D12: 'D12 - ద్వాదశాంశ',
    D16: 'D16 - షోడశాంశ',
    D24: 'D24 - చతుర్వింశాంశ',
    D30: 'D30 - త్రింశాంశ',
    D60: 'D60 - షష్ట్యంశ',
    'chalit-equal': 'భావ చలితం - సమ (లగ్న మధ్య)',
    'chalit-sripati': 'భావ చలితం - శ్రీపతి',
  },
  aspectKinds: {
    parashari: 'పరాశర దృష్టి',
    rasi: 'రాశి దృష్టి (జైమిని)',
    nadi: 'నాడీ దృష్టి (5, 7, 9)',
  },
  ordinal: (n) => `${n}వ`,
};

const HI_TERMS: DvTerms = {
  locale: 'hi-IN',
  planets: {
    Sun: 'सूर्य',
    Moon: 'चंद्र',
    Mars: 'मंगल',
    Mercury: 'बुध',
    Jupiter: 'गुरु',
    Venus: 'शुक्र',
    Saturn: 'शनि',
    Rahu: 'राहु',
    Ketu: 'केतु',
  },
  planetAbbr: {
    Sun: 'सू',
    Moon: 'चं',
    Mars: 'मं',
    Mercury: 'बु',
    Jupiter: 'गु',
    Venus: 'शु',
    Saturn: 'श',
    Rahu: 'रा',
    Ketu: 'के',
  },
  ascendant: 'लग्न',
  ascendantAbbr: 'ल',
  ascendantChart: 'लग्न',
  rasis: ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'],
  nakshatras: [
    'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु', 'पुष्य', 'आश्लेषा',
    'मघा', 'पूर्वा फाल्गुनी', 'उत्तरा फाल्गुनी', 'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
    'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वा भाद्रपद', 'उत्तरा भाद्रपद', 'रेवती',
  ],
  tithis: [
    'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी',
    'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी',
  ],
  purnima: 'पूर्णिमा',
  amavasya: 'अमावस्या',
  shukla: 'शुक्ल',
  krishna: 'कृष्ण',
  yogas: [
    'विष्कम्भ', 'प्रीति', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगण्ड', 'सुकर्मा', 'धृति', 'शूल',
    'गण्ड', 'वृद्धि', 'ध्रुव', 'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान',
    'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल', 'ब्रह्म', 'इन्द्र', 'वैधृति',
  ],
  karanas: {
    Bava: 'बव',
    Balava: 'बालव',
    Kaulava: 'कौलव',
    Taitila: 'तैतिल',
    Garaja: 'गर',
    Vanija: 'वणिज',
    Vishti: 'विष्टि',
    Shakuni: 'शकुनि',
    Chatushpada: 'चतुष्पाद',
    Naga: 'नाग',
    Kimstughna: 'किंस्तुघ्न',
  },
  weekdays: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  jagradadi: { Alert: 'जाग्रत', Dream: 'स्वप्न', Sleep: 'सुषुप्ति' },
  baladi: { Inf: 'बाल', Yth: 'कुमार', Ado: 'युवा', Old: 'वृद्ध', Dd: 'मृत' },
  gati: {
    Vikala: 'विकल',
    Vakri: 'वक्री',
    Margi: 'मार्गी',
    Mandatara: 'मंदतर',
    Manda: 'मंद',
    Sama: 'सम',
    Chara: 'चर',
    Atichara: 'अतिचर',
  },
  vargas: {
    D2: 'D2 - होरा',
    D3: 'D3 - द्रेष्काण',
    D3V: 'D3V - द्रेष्काण (वाराणसी)',
    D3J: 'D3J - द्रेष्काण (जगन्नाथ)',
    D3S: 'D3S - द्रेष्काण (सोमनाथ)',
    D4: 'D4 - चतुर्थांश',
    D6: 'D6 - षष्ठांश',
    D8: 'D8 - अष्टांश',
    D9: 'D9 - नवांश',
    D10: 'D10 - दशांश',
    D12: 'D12 - द्वादशांश',
    D16: 'D16 - षोडशांश',
    D24: 'D24 - चतुर्विंशांश',
    D30: 'D30 - त्रिंशांश',
    D60: 'D60 - षष्ट्यंश',
    'chalit-equal': 'भाव चलित - सम (लग्न मध्य)',
    'chalit-sripati': 'भाव चलित - श्रीपति',
  },
  aspectKinds: {
    parashari: 'पाराशरी दृष्टि',
    rasi: 'राशि दृष्टि (जैमिनी)',
    nadi: 'नाड़ी दृष्टि (5, 7, 9)',
  },
  ordinal: (n) => `${n}वाँ`,
};

const BY_LANG: Record<DvLang, { text: Record<DvTextKey, string>; terms: DvTerms }> = {
  en: { text: EN_TEXT, terms: EN_TERMS },
  te: { text: TE_TEXT, terms: TE_TERMS },
  hi: { text: HI_TEXT, terms: HI_TERMS },
};

// Every word the detailed view shows, in one language. English names from the shared calculations (signs,
// nakshatras, avasthas, gati…) are looked up by their English form, so those calculations stay untouched.
export class DvTranslator {
  readonly text: Record<DvTextKey, string>;
  readonly terms: DvTerms;
  // Words of the tabs below the charts (Dasha, Shadbala…).
  readonly tab: Record<DvTabTextKey, string>;

  constructor(readonly lang: DvLang) {
    ({ text: this.text, terms: this.terms } = BY_LANG[lang]);
    this.tab = DV_TAB_TEXT[lang];
  }

  get locale(): string {
    return this.terms.locale;
  }

  // A text with {name} placeholders filled in.
  t(key: DvTextKey, params: Record<string, string | number> = {}): string {
    return this.text[key].replace(/\{(\w+)\}/g, (match, name) =>
      name in params ? String(params[name]) : match,
    );
  }

  // A tab text with {name} placeholders filled in.
  tt(key: DvTabTextKey, params: Record<string, string | number> = {}): string {
    return this.tab[key].replace(/\{(\w+)\}/g, (match, name) =>
      name in params ? String(params[name]) : match,
    );
  }

  // A number written the way the page's locale writes it, with a fixed number of decimals.
  num(value: number, digits = 2): string {
    return value.toLocaleString(this.locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  }

  planet(graha: Graha): string {
    return this.terms.planets[graha];
  }

  abbr(graha: Graha): string {
    return this.terms.planetAbbr[graha];
  }

  rasi(index: number): string {
    return this.terms.rasis[index];
  }

  // "Leo (5)": the sign and its number.
  sign(index: number): string {
    return `${this.rasi(index)} (${index + 1})`;
  }

  rasiFromEnglish(name: string): string {
    const index = RASI_NAMES.indexOf(name as (typeof RASI_NAMES)[number]);
    return index < 0 ? name : this.rasi(index);
  }

  nakshatra(index: number): string {
    return this.terms.nakshatras[index];
  }

  nakshatraFromEnglish(name: string): string {
    const index = (NAKSHATRA_NAMES as readonly string[]).indexOf(name);
    return index < 0 ? name : this.nakshatra(index);
  }

  // tithi 1..30 (Shukla Pratipada … Amavasya).
  tithi(tithi: number): string {
    const isShukla = tithi <= 15;
    const day = isShukla ? tithi : tithi - 15;
    const name =
      day === 15 ? (isShukla ? this.terms.purnima : this.terms.amavasya) : this.terms.tithis[day - 1];
    return `${isShukla ? this.terms.shukla : this.terms.krishna} ${name}`;
  }

  yoga(index: number): string {
    return this.terms.yogas[index];
  }

  karana(english: string): string {
    return this.terms.karanas[english] ?? english;
  }

  weekday(index: number): string {
    return this.terms.weekdays[index];
  }

  jagradadi(english: string): string {
    return this.terms.jagradadi[english] ?? english;
  }

  baladi(english: string): string {
    return this.terms.baladi[english] ?? english;
  }

  gati(english: string): string {
    return this.terms.gati[english] ?? english;
  }

  varga(key: string, english: string): string {
    return this.terms.vargas[key] ?? english;
  }

  aspectKind(kind: PgAspectKind): string {
    return this.terms.aspectKinds[kind];
  }

  ordinal(n: number): string {
    return this.terms.ordinal(n);
  }
}

const TRANSLATORS = new Map<DvLang, DvTranslator>();

export function dvTranslator(lang: DvLang): DvTranslator {
  let translator = TRANSLATORS.get(lang);
  if (!translator) {
    translator = new DvTranslator(lang);
    TRANSLATORS.set(lang, translator);
  }
  return translator;
}
