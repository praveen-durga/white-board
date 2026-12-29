// Planets in the three Ketu nakshatras (Ashwini, Magha, Moola), from the "Nakshatra Study – Quick Reference" PDF.
// Rows are written as 'topic|ashwini|magha|moola' strings to keep the tables readable; the helpers below split them.
import { Graha } from '../../shared/services';

export type KetuNakshatra = 'Ashwini' | 'Magha' | 'Moola';

export const KETU_NAKSHATRAS: KetuNakshatra[] = ['Ashwini', 'Magha', 'Moola'];

export type KetuNakshatraInfo = {
  no: number;
  sign: string;
  range: string;
  signLord: string;
  deity: string;
  symbol: string;
};

const KETU_NAKSHATRA_INFO: Record<KetuNakshatra, KetuNakshatraInfo> = {
  Ashwini: {
    no: 1,
    sign: 'Aries',
    range: '0°00′–13°20′',
    signLord: 'Mars',
    deity: 'Ashwini Kumaras',
    symbol: "Horse's Head",
  },
  Magha: {
    no: 10,
    sign: 'Leo',
    range: '0°00′–13°20′',
    signLord: 'Sun',
    deity: 'Pitris (Ancestors)',
    symbol: 'Royal Throne',
  },
  Moola: {
    no: 19,
    sign: 'Sagittarius',
    range: '0°00′–13°20′',
    signLord: 'Jupiter',
    deity: 'Nirriti',
    symbol: 'Bundle of Roots',
  },
};

export type KnNavamsa = { rasi: string; lord: string; range: string; theme: string };

// Navamsa of each pada (the same for all three nakshatras), its lord and degree range within the sign.
const KETU_PADA_NAVAMSA: KnNavamsa[] = [
  { rasi: 'Aries', lord: 'Mars', range: '0°00′–3°20′', theme: 'Action, initiative, independence' },
  { rasi: 'Taurus', lord: 'Venus', range: '3°20′–6°40′', theme: 'Stability, finance, materialisation' },
  { rasi: 'Gemini', lord: 'Mercury', range: '6°40′–10°00′', theme: 'Communication, learning, networking' },
  { rasi: 'Cancer', lord: 'Moon', range: '10°00′–13°20′', theme: 'Emotion, family, nurturing' },
];

const KETU_NAKSHATRA_FOOTNOTE =
  'All three nakshatras: ruled by Ketu, Fire element, first 13°20′ of a fire sign — pada 1 always falls in Aries navamsa, pada 4 in Cancer navamsa.';

export type KnPlanetNotes = {
  title: string;
  tagline: string;
  themes: string[];
  // [topic, ashwini, magha, moola]
  rows: string[][];
  // Professional fields per nakshatra (absent for the nodes).
  fields?: Record<KetuNakshatra, string[]>;
  // Professional inclinations, the same whatever the nakshatra (the nodes only).
  inclinations?: string[];
  // padas[pada - 1] = [ashwini, magha, moola]
  padas: string[][];
};

export const split = (rows: string[]) => rows.map((row) => row.split('|'));

export const fields = (ashwini: string, magha: string, moola: string): Record<KetuNakshatra, string[]> => ({
  Ashwini: ashwini.split(' · '),
  Magha: magha.split(' · '),
  Moola: moola.split(' · '),
});

// The pada notes shared by the Sun, Moon, Mars and the nodes.
const COMMON_PADAS = split([
  'Extremely fast pioneer; action first|Strong authority; command first|Fearless investigator; dig first',
  'Turns ideas into practical results; practical healing|Builds material family legacy; wealth & status|Seeks financial / material foundation; research with practical outcome',
  'Quick learner; fast communication; many interests|Family historian; talks lineage & tradition; networks via position|Analytical researcher; questions everything',
  'Emotional healer; caring & protective|Deep ancestral attachment; family-centred|Emotional root-searching; psychological depth',
]);

const SUN: KnPlanetNotes = {
  title: 'Sun (Surya)',
  tagline: 'Soul · Self',
  themes: ['Identity', 'Authority', 'Father', 'Leadership'],
  rows: split([
    "Dignity|Exalted sign (exact 10° Aries)|Own sign (Moolatrikona early Leo)|Friend's sign",
    'Core Identity|Pioneer|Authority / inheritor|Truth-seeker / reformer',
    'Motivation|To start|To lead|To understand',
    'Strength · Weakness|Initiative · Impatience|Authority · Ego / pride|Depth · Uprooting / extremism',
    'Spiritual Lesson|Right action|Humility|Truth without destruction',
    'Key Word|BEGIN|RULE|ROOT',
    'Leadership|Fast & pioneering|Commanding & organisational|Reforming & transformational',
  ]),
  fields: fields(
    'Medicine · Emergency response · Military / defence · Government · Politics · Startups · Entrepreneurship · Sports · Automobiles · Aviation · Travel · Innovation',
    'Government · Politics · Administration · Corporate management · Finance · Venture capital · Teaching · History · Genealogy · Astrology · Spiritual leadership · Directorship',
    'Government · Politics · Administration · Corporate management · Finance · Venture capital · Teaching · History · Genealogy · Astrology · Spiritual leadership · Directorship',
  ),
  padas: COMMON_PADAS,
};

const MOON: KnPlanetNotes = {
  title: 'Moon (Chandra)',
  tagline: 'Mind · Emotions',
  themes: ['Mind', 'Emotions', 'Security', 'Relationships'],
  rows: split([
    'Gana · Nature|Deva · Laghu / Kshipra|Rakshasa · Ugra|Rakshasa · Tikshna / Daruna',
    'Psychological Quality|Speed & initiative|Pride & authority|Investigation & transformation',
    'Nature of Mind|Fast & active; instinctive decisions|Proud & commanding; dignity-based decisions|Deep & investigative; root-cause analysis',
    'Emotional Need · Security|Freedom · independence|Recognition · respect & belonging|Truth · understanding the root cause',
    'Primary Fear|Restriction or helplessness|Humiliation or loss of status|Loss of meaning or foundation',
    'Childhood|Energetic; asks “How can I do it?”|Proud; asks “Who is in charge?”|Curious; asks “Why does it happen?”',
    'Relationships|Love through action & protection; lesson: cooperation|Love through loyalty & generosity; lesson: equality|Love through depth & understanding; lesson: trust',
    'Finance|Impulsive spending; lesson: planning|Prestige-oriented; lesson: moderation|Purpose-oriented; lesson: stability',
    'Karmic Theme|Healing & new beginnings; injury into recovery|Ancestors & inherited identity; pride into wisdom|Uprooting & transformation; destruction into renewal',
    'Spiritual Journey|From suffering to healing|From pride to humility|From illusion to truth',
    'Strength · Weakness|Quick response · Impatience|Leadership · Ego attachment|Deep investigation · Emotional intensity',
    'Life Lesson|Patience|Humility|Acceptance',
    'Leadership · Career|Leads through action; independence & action|Leads through authority; authority & recognition|Leads through expertise; knowledge & meaningful work',
  ]),
  fields: fields(
    'Medical professionals · Emergency medicine · Physiotherapy · Sports training · Fitness industry · Transport & logistics · Automotive industry · Entrepreneurship · Healthcare innovation · Technical troubleshooting · Rescue services · Applied technology',
    'Government administration · Corporate management · Political leadership · Business ownership · Institutional management · Law & administration · Financial management · Human resources · Education administration · Corporate consulting · Directors & executives',
    'Research scientists · Professors · Philosophers · Investigators · Historians · Archaeologists · Legal researchers · Financial analysts · Naturopathy & herbal research · Spiritual teachers · Psychologists · Start-up R&D',
  ),
  padas: COMMON_PADAS,
};

const MARS: KnPlanetNotes = {
  title: 'Mars (Mangal)',
  tagline: 'Courage · Energy',
  themes: ['Courage', 'Action', 'Siblings', 'Property'],
  rows: split([
    'Dignity|Own sign|Friendly sign|Friendly sign',
    'Primary Energy|Initiative|Authority|Transformation',
    'Anger|Sudden & impulsive|Proud & commanding|Intense & uncompromising',
    'Problem-Solving|Quick solutions|Organised decisions|Root-cause analysis',
    'Symbolic Identity|The Initiator|The Commander|The Transformer',
    'Life Lesson|Patience|Humility|Constructive transformation',
    'Leadership|Operational|Administrative|Transformational',
  ]),
  fields: fields(
    'Start-ups · Emergency care · Defence field operations · Mechanical & civil engineering · Athlete · Practical training · Property development · Tech implementation',
    'Established enterprises · Medical administration · Defence command · Project & infrastructure management · Captain / manager · Institutional leadership · Inherited property · IT management',
    'Restructuring ventures · Surgery & investigation · Defence strategy · Research & systems engineering · Coach / analyst · Higher education · Land redevelopment · Systems analysis & debugging',
  ),
  padas: COMMON_PADAS,
};

const MERCURY: KnPlanetNotes = {
  title: 'Mercury (Budha)',
  tagline: 'Intellect · Speech',
  themes: ['Intellect', 'Communication', 'Learning', 'Commerce'],
  rows: split([
    'Sign Lord Relation|Neutral (Mars)|Friend (Sun)|Neutral (Jupiter)',
    'Intelligence|Quick & practical|Authoritative & organised|Investigative & philosophical',
    'Communication|Fast & direct|Confident & commanding|Deep & questioning',
    'Learning Method|Rapid, through experience|Structured, tradition|Research, root-cause',
    'Symbolic Identity|The Quick Thinker|The Intellectual Leader|The Researcher',
    'Challenge|Impatience|Intellectual ego|Overanalysis',
    'Leadership|Quick coordination|Intellectual authority|Knowledge-based transformation',
  ]),
  fields: fields(
    'Journalism · Digital media · Software development · Technical support · Marketing · Sports commentary · Political communication · Logistics · Teaching · Medical administration · Entrepreneurship',
    'Government administration · Corporate management · Law · Banking · Financial management · Teaching · Publishing · Journalism · Software management · Historical research · Astrology · Media management',
    'Scientific research · Academic teaching · Philosophy · Archaeology · Linguistics · Software & debugging · Data science · Investigative journalism · Law · Financial analysis · Consulting · Astrology',
  ),
  padas: split([
    'Quick practical intelligence|Assertive intellectual leadership|Independent investigation',
    'Financial & practical thinking|Resource management|Methodical research',
    'Communication & analytical ability|Intellectual authority through speech|Research writing & analysis',
    'Emotional communication|Family-oriented knowledge|Psychological & historical inquiry',
  ]),
};

const JUPITER: KnPlanetNotes = {
  title: 'Jupiter (Guru)',
  tagline: 'Wisdom · Dharma',
  themes: ['Wisdom', 'Knowledge', 'Guidance', 'Growth'],
  rows: split([
    'Dignity|Friendly sign|Friendly sign|Own sign; Moolatrikona in first 10°',
    'Primary Expression|Pioneering wisdom|Authoritative wisdom|Investigative wisdom',
    'Approach to Knowledge|Learns & applies|Preserves & teaches|Questions & investigates',
    'Relationship with Gurus|Inspirational|Traditional & institutional|Philosophical & transformational',
    'Symbolic Identity|The Pioneer of Wisdom|The Guardian of Wisdom|The Seeker of Truth',
    'Life Lesson|Begin with understanding|Guide with humility|Seek truth responsibly',
    'Leadership|Visionary|Advisory|Philosophical',
  ]),
  fields: fields(
    'Professor / teacher · Motivational speaker · Medical education · Healthcare administration · Management consultant · Business administration · Lawyer · Religious teacher · Educational entrepreneur · Financial adviser · Philanthropist',
    'Government & political adviser · Corporate consultant · Professor · University administrator · Lawyer · Financial consultant · Historian · Religious teacher · Astrologer · Institutional director · Author · Cultural administrator',
    'Professor · Research scholar · Philosopher · Sanskrit scholar · Religious teacher · Archaeologist · Historian · Legal scholar · Educational consultant · Scientific researcher · Astrologer · Institutional founder',
  ),
  padas: split([
    'Independent philosophy; pioneering wisdom|Strong leadership; intellectual authority|Independent philosophy; courage to investigate',
    'Practical judgment; financial understanding|Institutional wealth; preserving resources|Practical wisdom; preserving valuable knowledge',
    'Teaching, writing, intellectual versatility|Teaching, writing, academic administration|Scriptural analysis, authorship',
    'Compassionate, nurturing guidance|Compassionate leadership; ancestral devotion|Compassionate spiritual understanding',
  ]),
};

const VENUS: KnPlanetNotes = {
  title: 'Venus (Shukra)',
  tagline: 'Love · Beauty',
  themes: ['Relationships', 'Comforts', 'Aesthetics', 'Prosperity'],
  rows: split([
    'Sign Lord Relation|Neutral|Enemy|Neutral',
    'Relationship Theme|Attraction & excitement|Honour & recognition|Depth & transformation',
    'Expression of Love|Spontaneous|Proud & expressive|Philosophical & intense',
    'Artistic Style|Innovative & energetic|Classical & luxurious|Unconventional & meaningful',
    'Symbolic Identity|The Adventurous Lover|The Royal Lover|The Transformational Lover',
    'Life Lesson|Love requires consistency|Love requires equality|Love requires understanding',
    'Management Style|Project initiation|Corporate leadership|Organisational transformation',
  ]),
  fields: fields(
    'Fashion design · Sculpture · Interior & jewellery design · Healthcare & wellness business · Sports management · Event management · Travel & tourism · Beauty industry · Luxury marketing · Art restoration',
    'Human resources · Corporate management · Luxury brand management · Fashion · Jewellery business · Heritage conservation · Public relations · Events · Financial management · Law · Hospitality · Creative direction',
    'Creative research · Cultural heritage · Fashion · Music · Sculpture · Archaeology · Travel & tourism · Wellness services · Consulting · Art restoration · Publishing · Financial consulting',
  ),
  padas: split([
    'Passionate, independent love; spontaneous relationships|Strong pride; passionate, wants recognition|Independent, unconventional love',
    'Beauty, comfort, luxury; artistic stability|Luxury, heritage, family possessions|Practical relationships; creative stability',
    'Romantic wit; playful communication|Diplomacy; social intelligence; artistic management|Intellectual, philosophical companionship',
    'Emotional attachment; family care; security|Ancestral, family-oriented affection|Emotional transformation; nurturing connection',
  ]),
};

const SATURN: KnPlanetNotes = {
  title: 'Saturn (Shani)',
  tagline: 'Karma · Discipline',
  themes: ['Discipline', 'Responsibility', 'Karma', 'Long-term Growth'],
  rows: split([
    'Dignity|Debilitation sign|Enemy sign|Neutral sign',
    'Karmic Theme|Discipline & independent action|Authority & ancestral responsibility|Transformation & reconstruction',
    'Professional Strength|Starting & developing projects|Managing established institutions|Investigating & restructuring systems',
    'Inner Conflict|Freedom vs restriction|Pride vs humility|Stability vs change',
    'Symbolic Identity|The Disciplined Pioneer|The Guardian of Responsibility|The Karmic Rebuilder',
    'Life Lesson|Learn patience|Learn humility|Learn when to rebuild',
    'Working Style|Active · initiation|Organised · management|Investigative · reconstruction',
  ]),
  fields: fields(
    'Medicine · Emergency services · Logistics · Aviation · Engineering · Sports · Corporate management · Entrepreneurship · Agriculture · Real estate · Rehabilitation · Veterinary · Research & occult',
    'Government services · Administration · Politics · Law & judiciary · Banking & finance · Education · Medicine · Social entrepreneurship · Historical research · Archaeology · Astrology · Religious administration · Social welfare',
    'Scientific & medical research · Ayurveda · Legal & financial consulting · Auditing · Professorship · Archaeology · Psychology · Agriculture & botany · Mining & geology · Corporate restructuring · Astrology & occult',
  ),
  padas: split([
    'Debilitated in both Rāśi & Navamsa; action vs restraint|Debilitation Navamsa; authority, ego, impatience|Debilitation Navamsa; sudden changes, career instability',
    'Financial stability; gradual accumulation|Ancestral assets; family reputation|Financial reconstruction; land, agriculture',
    'Technical knowledge, business, networking|Administration, documentation, traditional education|Research, documentation, investigation',
    'Family duties; emotional maturity; homeland|Duty to ancestors; family traditions|Transformation of family roots & homeland',
  ]),
};

const RAHU: KnPlanetNotes = {
  title: 'Rahu',
  tagline: 'North Node',
  themes: ['Desire', 'Ambition', 'Innovation', 'Unconventional Path'],
  rows: split([
    'Symbolic Identity|The Innovator|The Ambitious Leader|The Investigator',
    'Primary Expression|Innovation & new experiences|Ambition for recognition|Search for hidden knowledge',
    'Motivation · Desire|Innovation · New experiences|Recognition|Discovery',
    'Thinking Style|Quick & unconventional|Ambitious & strategic|Investigative',
    'Social Behaviour|Active|Influential|Independent',
    'Leadership|Entrepreneurial|Public authority|Transformational',
    'Main Attachment|New experiences|Status|Hidden knowledge',
    'Greatest Strength|Innovation|Ambition|Research',
    'Challenge|Impatience|Ego · Pride|Obsession',
    'Higher Expression|Purposeful innovation|Responsible leadership · Responsible authority|Constructive discovery · Constructive research',
    'Family Theme|Independence|Ancestral reputation|Family origins',
    'Ancestral Pattern|Expansion beyond family patterns|Pursuit of recognition|Exploration of family roots',
    'Wealth Motivation|New opportunities|Status & expansion|Research & innovation',
    'Business Interest|Technology start-ups|Established enterprises|Research ventures',
    'Wealth Challenge → Remedy|Impulsive risk → disciplined innovation|Excessive ambition → ethical growth|Speculative decisions → evidence-based planning',
    'Spiritual Direction|Experience & innovation|Recognition & authority|Knowledge & discovery',
    'Life Lesson|Explore responsibly|Lead ethically|Investigate carefully',
    'Professional Direction|Technology|Leadership|Scientific research',
  ]),
  fields: fields(
    'Technology: Innovation · Business: Start-ups · Government: Emerging services · Healthcare: Medical technology · Education: Innovation · Finance: Emerging markets · Spiritual Studies: Exploration',
    'Technology: Leadership · Business: Expansion · Government: Administration · Healthcare: Institutional leadership · Education: Academic leadership · Finance: Institutional finance · Spiritual Studies: Ancestral traditions',
    'Technology: Research · Business: New systems · Government: Policy research · Healthcare: Research · Education: Research institutions · Finance: Financial research · Spiritual Studies: Occult research',
  ),
  inclinations: 'Artificial Intelligence · Machine Learning · Mechanical Engineering · Software Development · Healthcare Technology · Emergency Services · Transportation · Entrepreneurship · Robotics · Mathematics · Technical Consulting · International Business · Research & Development'.split(' · '),
  padas: split([
    'Strong ambition, initiative & innovation|Assertion of authority|Independent investigation',
    'Material opportunities & practical innovation|Wealth & social recognition|Financial & structural research',
    'Technology, communication & analytical ability|Strategic communication|Research & intellectual experimentation',
    'Emotional ambition & family responsibilities|Ancestral recognition|Emotional & philosophical investigation',
  ]),
};

const KETU: KnPlanetNotes = {
  title: 'Ketu',
  tagline: 'South Node',
  themes: ['Detachment', 'Karmic Lessons', 'Release', 'Transformation'],
  rows: split([
    'Symbolic Identity|The Spiritual Pioneer|The Ancestral Guardian|The Seeker of Liberation',
    'Primary Expression|Detachment through healing & action|Detachment from status & ancestry|Spiritual investigation & release',
    'Motivation · Desire|Independence · Inner freedom|Detachment from status · Release from status|Liberation · Fundamental understanding',
    'Thinking Style|Intuitive & specialised|Reflective & traditional|Philosophical',
    'Social Behaviour|Selective|Reserved|Detached',
    'Leadership|Behind the scenes|Advisory|Intellectual',
    'Main Attachment|Personal independence|Tradition|Spiritual conclusions',
    'Greatest Strength|Specialisation|Detachment|Self-inquiry',
    'Challenge|Withdrawal|Disconnection · Excessive detachment|Excessive detachment · Isolation',
    'Higher Expression|Selfless service · Selfless action|Humble wisdom · Humble guidance|Mature self-inquiry · Wise detachment',
    'Family Theme|Reduced attachment to expectations|Ancestral wisdom|Transformation of inherited patterns',
    'Ancestral Pattern|Detachment from inherited expectations|Preservation without status attachment|Release of unnecessary inherited patterns',
    'Wealth Motivation|Limited interest in recognition|Preservation|Reduced material attachment',
    'Business Interest|Specialised services|Traditional institutions|Independent consulting',
    'Wealth Challenge → Remedy|Neglect of financial planning → responsible simplicity|Disinterest in management → sustainable management|Withdrawal from practical responsibilities → balanced detachment',
    'Spiritual Direction|Selfless service|Detachment from status|Spiritual investigation',
    'Life Lesson|Act without attachment|Honour without pride|Release wisely',
    'Professional Direction|Healing & specialised work|Traditional knowledge|Philosophy',
  ]),
  fields: fields(
    'Technology: Specialisation · Business: Independent work · Government: Technical support · Healthcare: Healing traditions · Education: Specialised training · Finance: Technical analysis · Spiritual Studies: Practice',
    'Technology: Technical advising · Business: Institutional support · Government: Advisory roles · Healthcare: Service · Education: Classical studies · Finance: Resource preservation · Spiritual Studies: Preservation',
    'Technology: Deep technical analysis · Business: Specialised consulting · Government: Independent analysis · Healthcare: Historical knowledge · Education: Philosophical study · Finance: Specialised analysis · Spiritual Studies: Self-inquiry',
  ),
  inclinations: 'Politics · Government Administration · Corporate Management · Public Relations · Media Management · Entrepreneurship · International Business · Financial Management · Real Estate · Heritage Management · Strategic Consulting · Social Leadership'.split(' · '),
  padas: COMMON_PADAS,
};

// Rahu vs Ketu – Shared Nakshatra Themes: [topic, ashwini, magha, moola].
const NODE_THEMES = split([
  'Fundamental Theme|Beginnings & restoration|Ancestry & authority|Origins & transformation',
  'Family Theme|Immediate family; independent growth|Grandparents & ancestral heritage|Family foundations & inherited beliefs',
  'Family Role · Lesson|Independence · Responsible freedom|Preservation · Gratitude|Investigation · Understanding',
  'Professional Theme|Entrepreneurship, technology, innovation|Government, leadership, positions of recognition|Research, hidden knowledge, institutional reform',
  'Spiritual Theme|Healing|Ancestral responsibility|Liberation',
  'Spiritual Attachment|Speed & novelty|Power & heritage|Personal beliefs',
  'Spiritual Practice|Seva & disciplined action|Gratitude & responsible leadership|Meditation & self-inquiry',
  'Spiritual Challenge → Higher|Impatience → purposeful action|Ego → humble authority|Excessive intensity → wisdom-guided detachment',
  'Challenge → Higher|Impatience → purposeful innovation|Ego → responsible leadership|Destructive intensity → constructive transformation',
]);

// Rahu vs Ketu – Core Difference: [factor, rahu, ketu].
const RAHU_VS_KETU = split([
  'Symbolism|Desire|Detachment',
  'Direction|Outward expansion|Inward withdrawal',
  'Material Motivation|Achievement & acquisition|Reduced attachment',
  'Intellect|Innovation & experimentation|Investigation & specialisation',
  'Professional Expression|Expansion & unconventional success|Specialisation & independent inquiry',
  'Strength · Weakness|Innovation · Obsession|Discrimination · Disconnection',
  'Ultimate Lesson|Experience without obsession|Release without irresponsibility',
]);

const KETU_NAKSHATRA_NOTES: Record<Graha, KnPlanetNotes> = {
  Sun: SUN,
  Moon: MOON,
  Mars: MARS,
  Mercury: MERCURY,
  Jupiter: JUPITER,
  Venus: VENUS,
  Saturn: SATURN,
  Rahu: RAHU,
  Ketu: KETU,
};

// Languages the dialog can be shown in (the detailed view offers all three; other pages use English).
export type KnLang = 'en' | 'te' | 'hi';

export const EN_KN_LABELS = {
  title: '{graha} in {nakshatra} · Pada {pada}',
  ketuNakshatra: 'Ketu nakshatra',
  no: 'No. {no}',
  sign: 'Sign',
  signLord: 'Sign Lord',
  deity: 'Deity',
  symbol: 'Symbol',
  navamsaLine: '{rasi} navamsa (lord {lord})',
  currentPada: 'Pada {pada} · {rasi} navamsa',
  themes: 'Themes',
  topic: 'Topic',
  professionalFields: 'Professional Fields',
  padaWise: 'Pada-wise notes',
  pada: 'Pada',
  navamsa: 'Navamsa',
  rahuVsKetu: 'Rahu vs Ketu – Core Difference',
  sharedThemes: 'Rahu vs Ketu – Shared Nakshatra Themes',
  professionalInclinations: 'Professional Inclinations',
  factor: 'Factor',
  rahu: 'Rahu (North Node)',
  ketu: 'Ketu (South Node)',
  close: 'Close',
};

export type KnLabelKey = keyof typeof EN_KN_LABELS;

// Everything the dialog shows, in one language.
export type KnContent = {
  labels: Record<KnLabelKey, string>;
  planets: Record<Graha, string>;
  nakshatras: Record<KetuNakshatra, string>;
  info: Record<KetuNakshatra, KetuNakshatraInfo>;
  navamsa: KnNavamsa[];
  footnote: string;
  notes: Record<Graha, KnPlanetNotes>;
  rahuVsKetu: string[][];
  nodeThemes: string[][];
};

export const EN_KN_CONTENT: KnContent = {
  labels: EN_KN_LABELS,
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
  nakshatras: { Ashwini: 'Ashwini', Magha: 'Magha', Moola: 'Moola' },
  info: KETU_NAKSHATRA_INFO,
  navamsa: KETU_PADA_NAVAMSA,
  footnote: KETU_NAKSHATRA_FOOTNOTE,
  notes: KETU_NAKSHATRA_NOTES,
  rahuVsKetu: RAHU_VS_KETU,
  nodeThemes: NODE_THEMES,
};
