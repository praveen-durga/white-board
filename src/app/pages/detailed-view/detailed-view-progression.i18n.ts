// Words of the detailed view's Progression tab in English, Telugu and Hindi.
import type { DvLang } from './detailed-view.i18n';

const EN = {
  systems: 'Progression systems',
  nadi: 'Nadi',
  western: 'Western',
  year: 'Year',
  month: 'Month',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  thisYear: 'This year',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  natal: 'Natal',
  progressed: 'Progressed',
  nadiTitle: 'Nadi main progression',
  nadiAge: '{years} years {months} months from birth',
  nadiNote:
    'Inside: natal chart. Outer ring: progressed planets. Jupiter moves +2.5° a year, Saturn +1° a year, Rahu and Ketu −30° in 18 years (backwards). Houses are counted from the natal Ascendant.',
  westernTitle: 'Western secondary progression',
  westernAt: 'Birthday {birthday} · age {age} · planets of {progressed}',
  westernNote:
    'Tropical zodiac, Placidus houses. Each day after birth stands for one year of life. The Ascendant and Midheaven move by the solar arc. Houses are the natal ones. (R) = retrograde.',
  innerLegend: 'Inside: natal',
  outerLegend: 'Outside: progressed',
  midheaven: 'Midheaven',
  midheavenAbbr: 'MC',
  aspectsTitle: 'Progressed aspects to natal',
  aspectsNote:
    'On the birthday, within 1° of exact: progressed Sun, Moon, Mercury, Venus, Mars, Ascendant and Midheaven.',
  aspectsNone: 'None on this birthday.',
  aspectTo: 'natal {body}',
  orb: 'orb {orb}',
  conjunction: 'conjunction',
  sextile: 'sextile',
  square: 'square',
  trine: 'trine',
  opposition: 'opposition',
  error: 'The progressed positions could not be calculated.',
};

export type DvProgressionTextKey = keyof typeof EN;

const TE: Record<DvProgressionTextKey, string> = {
  systems: 'ప్రోగ్రెషన్ పద్ధతులు',
  nadi: 'నాడి',
  western: 'పాశ్చాత్య',
  year: 'సంవత్సరం',
  month: 'నెల',
  previousYear: 'మునుపటి సంవత్సరం',
  nextYear: 'తదుపరి సంవత్సరం',
  thisYear: 'ఈ సంవత్సరం',
  previousMonth: 'మునుపటి నెల',
  nextMonth: 'తదుపరి నెల',
  natal: 'జన్మ',
  progressed: 'ప్రోగ్రెస్డ్',
  nadiTitle: 'నాడి ప్రధాన ప్రోగ్రెషన్',
  nadiAge: 'జననం నుండి {years} సంవత్సరాల {months} నెలలు',
  nadiNote:
    'లోపల: జన్మ చక్రం. బయటి వలయం: ప్రోగ్రెస్డ్ గ్రహాలు. గురుడు సంవత్సరానికి +2.5°, శని సంవత్సరానికి +1°, రాహు కేతువులు 18 సంవత్సరాలకు −30° (వెనుకకు) కదులుతారు. భావాలు జన్మ లగ్నం నుండి లెక్కించబడ్డాయి.',
  westernTitle: 'పాశ్చాత్య సెకండరీ ప్రోగ్రెషన్',
  westernAt: 'పుట్టినరోజు {birthday} · వయస్సు {age} · {progressed} నాటి గ్రహాలు',
  westernNote:
    'సాయన రాశిచక్రం, ప్లాసిడస్ భావాలు. జననం తర్వాత ప్రతి రోజు జీవితంలో ఒక సంవత్సరానికి సమానం. లగ్నం, దశమ బిందువు సూర్యుని చాపం మేరకు కదులుతాయి. భావాలు జన్మ చక్రానివి. (R) = వక్రి.',
  innerLegend: 'లోపల: జన్మ',
  outerLegend: 'బయట: ప్రోగ్రెస్డ్',
  midheaven: 'దశమ బిందువు (MC)',
  midheavenAbbr: 'MC',
  aspectsTitle: 'జన్మ గ్రహాలతో ప్రోగ్రెస్డ్ దృష్టులు',
  aspectsNote:
    'పుట్టినరోజున, ఖచ్చితమైన దృష్టికి 1° లోపు: ప్రోగ్రెస్డ్ సూర్యుడు, చంద్రుడు, బుధుడు, శుక్రుడు, కుజుడు, లగ్నం, దశమ బిందువు.',
  aspectsNone: 'ఈ పుట్టినరోజున ఏదీ లేదు.',
  aspectTo: 'జన్మ {body}',
  orb: 'తేడా {orb}',
  conjunction: 'యుతి (0°)',
  sextile: 'సెక్స్‌టైల్ (60°)',
  square: 'స్క్వేర్ (90°)',
  trine: 'ట్రైన్ (120°)',
  opposition: 'సమసప్తకం (180°)',
  error: 'ప్రోగ్రెస్డ్ స్థితులను లెక్కించలేకపోయాము.',
};

const HI: Record<DvProgressionTextKey, string> = {
  systems: 'प्रोग्रेशन पद्धतियाँ',
  nadi: 'नाड़ी',
  western: 'पाश्चात्य',
  year: 'वर्ष',
  month: 'महीना',
  previousYear: 'पिछला वर्ष',
  nextYear: 'अगला वर्ष',
  thisYear: 'यह वर्ष',
  previousMonth: 'पिछला महीना',
  nextMonth: 'अगला महीना',
  natal: 'जन्म',
  progressed: 'प्रोग्रेस्ड',
  nadiTitle: 'नाड़ी मुख्य प्रोग्रेशन',
  nadiAge: 'जन्म से {years} वर्ष {months} महीने',
  nadiNote:
    'भीतर: जन्म कुंडली। बाहरी वलय: प्रोग्रेस्ड ग्रह। गुरु हर वर्ष +2.5°, शनि हर वर्ष +1°, राहु और केतु 18 वर्षों में −30° (पीछे की ओर) चलते हैं। भाव जन्म लग्न से गिने गए हैं।',
  westernTitle: 'पाश्चात्य सेकेंडरी प्रोग्रेशन',
  westernAt: 'जन्मदिन {birthday} · आयु {age} · {progressed} के ग्रह',
  westernNote:
    'सायन राशिचक्र, प्लासिडस भाव। जन्म के बाद का हर दिन जीवन के एक वर्ष के बराबर है। लग्न और दशम बिंदु सूर्य के चाप के अनुसार चलते हैं। भाव जन्म कुंडली के हैं। (R) = वक्री।',
  innerLegend: 'भीतर: जन्म',
  outerLegend: 'बाहर: प्रोग्रेस्ड',
  midheaven: 'दशम बिंदु (MC)',
  midheavenAbbr: 'MC',
  aspectsTitle: 'जन्म के ग्रहों से प्रोग्रेस्ड दृष्टियाँ',
  aspectsNote:
    'जन्मदिन पर, सटीक दृष्टि से 1° के भीतर: प्रोग्रेस्ड सूर्य, चंद्र, बुध, शुक्र, मंगल, लग्न और दशम बिंदु।',
  aspectsNone: 'इस जन्मदिन पर कोई नहीं।',
  aspectTo: 'जन्म {body}',
  orb: 'अंतर {orb}',
  conjunction: 'युति (0°)',
  sextile: 'सेक्सटाइल (60°)',
  square: 'स्क्वेयर (90°)',
  trine: 'ट्राइन (120°)',
  opposition: 'प्रतियोग (180°)',
  error: 'प्रोग्रेस्ड स्थितियों की गणना नहीं हो सकी।',
};

const DV_PROGRESSION_TEXT: Record<DvLang, Record<DvProgressionTextKey, string>> = {
  en: EN,
  te: TE,
  hi: HI,
};

export function progressionText(
  lang: DvLang,
  key: DvProgressionTextKey,
  params: Record<string, string | number> = {},
): string {
  return DV_PROGRESSION_TEXT[lang][key].replace(/\{(\w+)\}/g, (match, name) =>
    name in params ? String(params[name]) : match,
  );
}
