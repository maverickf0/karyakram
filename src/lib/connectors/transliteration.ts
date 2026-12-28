import Sanscript from '@indic-transliteration/sanscript';

export interface TransliterationConnector {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly requiresNetwork: boolean;
  isConfigured(): boolean;
  transliterateWord(input: string, target: 'hi' | 'en'): Promise<string[]>;
}

const HINGLISH_TO_HI_GLOSSARY: Record<string, string[]> = {
  // Towns, Cities & Villages (MP & major India cities — 100% offline)
  bhopal: ['भोपाल'],
  indore: ['इंदौर'],
  jabalpur: ['जबलपुर'],
  gwalior: ['ग्वालियर'],
  ujjain: ['उज्जैन'],
  sagar: ['सागर'],
  rewa: ['रीवा'],
  satna: ['सतना'],
  dewas: ['देवास'],
  ratlam: ['रतलाम'],
  betul: ['बैतूल'],
  chhindwara: ['छिंदवाड़ा'],
  vidisha: ['विदिशा'],
  raisen: ['रायसेन'],
  sehore: ['सीहोर'],
  harda: ['हरदा'],
  pipariya: ['पिपरिया'],
  banapura: ['बानापुरा'],
  seoni: ['सिवनी'],
  seonimalwa: ['सिवनी मालवा'],
  timarni: ['टिमरनी'],
  bankhedi: ['बनखेड़ी'],
  khirkiya: ['खिरकिया'],
  bareli: ['बरेली'],
  obedullaganj: ['ओबैदुल्लागंज'],
  mandideep: ['मंडीदीप'],
  budhni: ['बुधनी'],
  nasrullaganj: ['नसरुल्लागंज'],
  shajapur: ['शाजापुर'],
  khandwa: ['खंडवा'],
  khargone: ['खरगोन'],
  dhar: ['धार'],
  katni: ['कटनी'],
  damoh: ['दमोह'],
  delhi: ['दिल्ली', 'नई दिल्ली'],
  mumbai: ['मुंबई'],
  pune: ['पुणे'],
  jaipur: ['जयपुर'],
  nagpur: ['नागपुर'],
  lucknow: ['लखनऊ'],
  ahmedabad: ['अहमदाबाद'],
  surat: ['सूरत'],
  varanasi: ['वाराणसी', 'बनारस'],
  ayodhya: ['अयोध्या'],
  mathura: ['मथुरा'],
  vrindavan: ['वृंदावन'],
  haridwar: ['हरिद्वार'],
  rishikesh: ['ऋषिकेश'],
  narmadapuram: ['नर्मदापुरम'],
  narmdapuram: ['नर्मदापुरम'],
  narmda: ['नर्मदा', 'नर्मदापुरम'],
  narmada: ['नर्मदा', 'नर्मदापुरम'],
  hoshangabad: ['नर्मदापुरम', 'होशंगाबाद'],
  itarsi: ['इटारसी'],
  etarsi: ['इटारसी'],
  makhan: ['माखन'],
  makhannagar: ['माखननगर'],
  'makhan nagar': ['माखननगर'],
  babai: ['बाबई', 'माखननगर'],
  barbi: ['बाबई', 'माखननगर'],
  babi: ['बाबई'],
  sohagpur: ['सोहागपुर'],
  shahganj: ['शाहगंज'],
  pachmarhi: ['पचमढ़ी'],
  pachmari: ['पचमढ़ी'],
  dolariya: ['डोलरिया'],
  dolaria: ['डोलरिया'],
  patni: ['पाटनी'],
  aanchalkheda: ['आंचलखेड़ा'],
  anchalkheda: ['आंचलखेड़ा'],
  managaon: ['मानागांव'],
  maragaon: ['मारागांव'],
  peeparpani: ['पीपरपानी'],
  piparpani: ['पीपरपानी'],
  // Program types & terms
  shri: ['श्री'],
  shree: ['श्री'],
  shrimad: ['श्रीमद्'],
  bhagwat: ['भागवत'],
  bhagavat: ['भागवत'],
  katha: ['कथा'],
  shiv: ['शिव'],
  mahapuran: ['महापुराण'],
  rasoi: ['रसोई'],
  shadi: ['शादी'],
  shaadi: ['शादी'],
  var: ['वर'],
  vadhu: ['वधू'],
  bhandara: ['भण्डारा', 'भंडारा'],
  mahotsav: ['महोत्सव'],
  cricket: ['क्रिकेट'],
  academy: ['एकेडमी'],
  kisan: ['किसान'],
  samman: ['सम्मान'],
  nidhi: ['निधि'],
  gram: ['ग्राम'],
  ward: ['वार्ड'],
  tehsil: ['तह०'],
  niwas: ['निवास'],
  nij: ['निज'],
  mangal: ['मंगल'],
  bhawan: ['भवन'],
  mandir: ['मंदिर'],
  ghat: ['घाट'],
  bazar: ['बाजार'],
  bazaar: ['बाजार'],
  purana: ['पुराना'],
  colony: ['कालोनी'],
  road: ['रोड'],
  high: ['हाई'],
  school: ['स्कूल'],
  ground: ['ग्राउण्ड'],
  mohalla: ['मोहल्ला'],
  samiti: ['समिति'],
  seva: ['सेवा'],
  mandal: ['मंडल'],
  mahila: ['महिला'],
  parshad: ['पार्षद'],
  sarpanch: ['सरपंच'],
  thekedar: ['ठेकेदार'],
  dwara: ['द्वारा'],
  shoka: ['शोका.'],
  sw: ['स्व.'],
  ji: ['जी'],
  prashasan: ['प्रशासन'],
  dop: ['दोप.'],
  dopahar: ['दोप.'],
  subah: ['सुबह'],
  shaam: ['शाम'],
  sham: ['शाम'],
  raat: ['रात'],
  baje: ['बजे'],
  se: ['से'],
  tak: ['तक'],
  prarambh: ['प्रारंभ'],
  shubharambh: ['शुभारंभ'],
  samapan: ['समापन'],
  karyakram: ['कार्यक्रम'],
  suchi: ['सूची'],
  singh: ['सिंह'],
  yadav: ['यादव'],
  rajput: ['राजपूत'],
  malviya: ['मालवीय'],
  sahu: ['साहू'],
  shah: ['शाह'],
  khan: ['खान'],
  nagvanshi: ['नागवंशी'],
  dinesh: ['दिनेश'],
  mohan: ['मोहन'],
  mahesh: ['महेश'],
  raju: ['राजू'],
  narendra: ['नरेन्द्र'],
  ravindra: ['रविन्द्र'],
  premnarayan: ['प्रेमनारायण'],
  ramsnehi: ['रामस्नेही'],
  nitesh: ['नीतेश'],
  vipin: ['विपिन'],
  gajendra: ['गजेन्द्र'],
  rashid: ['रशिद'],
  sardar: ['सरदार'],
  hanuman: ['हनुमान'],
  mahadev: ['महादेव'],
  parvati: ['पार्वती'],
  guru: ['गुरु'],
  reva: ['रेवा'],
};

function toItransHint(word: string): string {
  // Make plain Hinglish approximate ITRANS slightly better
  return word
    .toLowerCase()
    .replace(/ee/g, 'I')
    .replace(/oo/g, 'U')
    .replace(/aa/g, 'A')
    .replace(/sh/g, 'sh')
    .replace(/chh/g, 'Ch')
    .replace(/w/g, 'v');
}

export function transliterateDevanagariToLatin(input: string): string {
  if (!/[\u0900-\u097F]/.test(input)) return input.toLowerCase();
  try {
    return Sanscript.t(input, 'devanagari', 'itrans')
      .toLowerCase()
      .replace(/[~^]/g, '')
      .replace(/aa/g, 'a')
      .trim();
  } catch {
    return input.toLowerCase();
  }
}

export class OfflinePhoneticConnector implements TransliterationConnector {
  readonly id = 'offline_phonetic';
  readonly label = 'Offline Phonetic + Glossary (Free)';
  readonly description = 'Instant Hinglish↔Hindi suggestions using built-in glossary + Sanscript engine.';
  readonly requiresNetwork = false;

  isConfigured(): boolean {
    return true;
  }

  async transliterateWord(input: string, target: 'hi' | 'en'): Promise<string[]> {
    const clean = input.trim();
    if (!clean) return [];

    if (target === 'en') {
      return [transliterateDevanagariToLatin(clean)];
    }

    const lower = clean.toLowerCase();
    const suggestions: string[] = [];

    if (HINGLISH_TO_HI_GLOSSARY[lower]) {
      suggestions.push(...HINGLISH_TO_HI_GLOSSARY[lower]);
    }

    // Prefix glossary matches (top 3)
    if (suggestions.length < 4 && lower.length >= 2) {
      for (const [key, values] of Object.entries(HINGLISH_TO_HI_GLOSSARY)) {
        if (key !== lower && key.startsWith(lower)) {
          for (const v of values) {
            if (!suggestions.includes(v)) suggestions.push(v);
            if (suggestions.length >= 5) break;
          }
        }
        if (suggestions.length >= 5) break;
      }
    }

    // Algorithmic Sanscript fallback (drop trailing halant virama for cleaner Hindi)
    try {
      const itrans = Sanscript.t(toItransHint(lower), 'itrans', 'devanagari');
      if (itrans) {
        const cleanItrans = itrans.replace(/\u094D$/, '');
        if (cleanItrans && !suggestions.includes(cleanItrans)) suggestions.push(cleanItrans);
        if (!suggestions.includes(itrans)) suggestions.push(itrans);
      }
      const raw = Sanscript.t(lower, 'hk', 'devanagari');
      if (raw) {
        const cleanRaw = raw.replace(/\u094D$/, '');
        if (cleanRaw && !suggestions.includes(cleanRaw)) suggestions.push(cleanRaw);
        if (!suggestions.includes(raw)) suggestions.push(raw);
      }
    } catch {
      // ignore invalid conversion
    }

    return suggestions.slice(0, 5);
  }
}

/**
 * Plugin slot: Optional online transliteration endpoint
 */
export class OnlineTransliterationConnector implements TransliterationConnector {
  readonly id = 'online_translit';
  readonly label = 'Online Transliteration (Plugin Slot)';
  readonly description = 'Optional online Indic transliteration provider. Set TRANSLIT_API_URL to activate.';
  readonly requiresNetwork = true;

  isConfigured(): boolean {
    return Boolean(process.env.TRANSLIT_API_URL);
  }

  async transliterateWord(): Promise<string[]> {
    throw new Error('Online transliteration connector is not configured.');
  }
}

export function getOfflineGlossaryEntries() {
  return HINGLISH_TO_HI_GLOSSARY;
}
