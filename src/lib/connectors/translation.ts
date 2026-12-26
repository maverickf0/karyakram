export interface TranslationResult {
  text: string;
  provider: string;
  isApproximate: boolean;
}

export interface TranslationConnector {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly requiresNetwork: boolean;
  readonly isPaid: boolean;
  isConfigured(): boolean;
  translate(text: string, from: 'hi' | 'en' | 'auto', to: 'hi' | 'en'): Promise<TranslationResult>;
}

const OFFLINE_PHRASE_DICT: Array<[string, string]> = [
  ['श्रीमद् भागवत कथा', 'Shrimad Bhagwat Katha'],
  ['श्री शिव महापुराण कथा', 'Shri Shiv Mahapuran Katha'],
  ['वर की शादी', 'Wedding (Groom)'],
  ['वधू की शादी', 'Wedding (Bride)'],
  ['शादी', 'Wedding'],
  ['रसोई', 'Rasoi / Condolence Feast'],
  ['भण्डारा', 'Bhandara (Community Feast)'],
  ['भंडारा', 'Bhandara (Community Feast)'],
  ['पचमढ़ी महोत्सव', 'Pachmarhi Festival'],
  ['क्रिकेट एकेडमी', 'Cricket Academy'],
  ['महोत्सव', 'Festival'],
  ['किसान सम्मान निधि', 'Kisan Samman Nidhi'],
  ['नर्मदापुरम', 'Narmadapuram'],
  ['इटारसी', 'Itarsi'],
  ['माखननगर', 'Makhan Nagar'],
  ['बाबई', 'Babai'],
  ['सोहागपुर', 'Sohagpur'],
  ['शाहगंज', 'Shahganj'],
  ['पचमढ़ी', 'Pachmarhi'],
  ['डोलरिया', 'Dolariya'],
  ['पाटनी', 'Patni'],
  ['आंचलखेड़ा', 'Aanchalkheda'],
  ['मानागांव', 'Managaon'],
  ['मारागांव', 'Maragaon'],
  ['पीपरपानी', 'Peeparpani'],
  ['निज निवास', 'Residence'],
  ['मंगल भवन', 'Mangal Bhawan'],
  ['हाई स्कूल ग्राउण्ड', 'High School Ground'],
  ['हाई स्कूल ग्राउंड', 'High School Ground'],
  ['मंगलवारा घाट', 'Mangalwara Ghat'],
  ['पुराना बाजार', 'Purana Bazar'],
  ['बाजार मोहल्ला', 'Bazar Mohalla'],
  ['सरदार वार्ड', 'Sardar Ward'],
  ['गुरु कालोनी', 'Guru Colony'],
  ['गुरू कालोनी', 'Guru Colony'],
  ['वार्ड नं.', 'Ward No.'],
  ['ग्राम', 'Village'],
  ['तह०', 'Tehsil'],
  ['तह.', 'Tehsil'],
  ['स्व.श्री', 'Late Shri'],
  ['स्व.', 'Late'],
  ['शोका.', 'Bereaved'],
  ['द्वारा', 'By'],
  ['श्री', 'Shri'],
  ['जी', 'Ji'],
  ['पार्षद', 'Councillor'],
  ['सरपंच', 'Sarpanch'],
  ['ठेकेदार', 'Contractor'],
  ['महिला मंडल', 'Mahila Mandal'],
  ['सेवा समिति', 'Seva Samiti'],
  ['दोप.', 'Afternoon'],
  ['सुबह', 'Morning'],
  ['शाम', 'Evening'],
  ['रात', 'Night'],
  ['बजे से', 'onwards'],
  ['तक', 'to'],
  ['प्रारंभ', 'Starts'],
  ['शुभारंभ', 'Inauguration'],
  ['समापन', 'Concludes'],
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class OfflineGlossaryConnector implements TranslationConnector {
  readonly id = 'offline_glossary';
  readonly label = 'Offline Glossary (Free)';
  readonly description = 'Translates known program types, towns, venues, honorifics & terms offline.';
  readonly requiresNetwork = false;
  readonly isPaid = false;

  isConfigured(): boolean {
    return true;
  }

  async translate(text: string, from: 'hi' | 'en' | 'auto', to: 'hi' | 'en'): Promise<TranslationResult> {
    const trimmed = text.trim();
    if (!trimmed) return { text: '', provider: this.id, isApproximate: false };

    const detectedFrom =
      from === 'auto' ? (/[\u0900-\u097F]/.test(trimmed) ? 'hi' : 'en') : from;

    if (detectedFrom === to) {
      return { text: trimmed, provider: this.id, isApproximate: false };
    }

    let result = trimmed;
    let changed = false;

    const sortedPairs = [...OFFLINE_PHRASE_DICT].sort((a, b) =>
      detectedFrom === 'hi' ? b[0].length - a[0].length : b[1].length - a[1].length
    );

    for (const [hi, en] of sortedPairs) {
      const src = detectedFrom === 'hi' ? hi : en;
      const dst = detectedFrom === 'hi' ? en : hi;
      if (detectedFrom === 'hi') {
        if (result.includes(src)) {
          result = result.split(src).join(dst);
          changed = true;
        }
      } else {
        const re = new RegExp(`\\b${escapeRegex(src)}\\b`, 'gi');
        if (re.test(result)) {
          result = result.replace(re, dst);
          changed = true;
        }
      }
    }

    return {
      text: result,
      provider: this.id,
      isApproximate: !changed || /[\u0900-\u097F]/.test(result) === (to === 'en'),
    };
  }
}

/**
 * Plugin slot: LibreTranslate (free / self-hosted)
 * Implement fetch(`${process.env.LIBRETRANSLATE_URL}/translate`, ...) when ready.
 */
export class LibreTranslateConnector implements TranslationConnector {
  readonly id = 'libre_translate';
  readonly label = 'LibreTranslate (Plugin Slot)';
  readonly description = 'Optional free/self-hosted translation API. Set LIBRETRANSLATE_URL to activate.';
  readonly requiresNetwork = true;
  readonly isPaid = false;

  isConfigured(): boolean {
    return Boolean(process.env.LIBRETRANSLATE_URL);
  }

  async translate(text: string): Promise<TranslationResult> {
    throw new Error(`LibreTranslate plugin not yet enabled for: "${text.slice(0, 20)}"`);
  }
}

/**
 * Plugin slot: Bhashini (Govt. of India Indic Translation API)
 */
export class BhashiniConnector implements TranslationConnector {
  readonly id = 'bhashini';
  readonly label = 'Bhashini Indic API (Plugin Slot)';
  readonly description = 'Optional Government of India Indic translation API. Set BHASHINI_API_KEY to activate.';
  readonly requiresNetwork = true;
  readonly isPaid = false;

  isConfigured(): boolean {
    return Boolean(process.env.BHASHINI_API_KEY);
  }

  async translate(text: string): Promise<TranslationResult> {
    throw new Error(`Bhashini plugin not yet enabled for: "${text.slice(0, 20)}"`);
  }
}

/**
 * Plugin slot: Google Cloud Translate (paid optional)
 */
export class GoogleTranslateConnector implements TranslationConnector {
  readonly id = 'google_translate';
  readonly label = 'Google Translate (Plugin Slot)';
  readonly description = 'Optional Google Cloud Translate API. Set GOOGLE_TRANSLATE_API_KEY to activate.';
  readonly requiresNetwork = true;
  readonly isPaid = true;

  isConfigured(): boolean {
    return Boolean(process.env.GOOGLE_TRANSLATE_API_KEY);
  }

  async translate(text: string): Promise<TranslationResult> {
    throw new Error(`Google Translate plugin not yet enabled for: "${text.slice(0, 20)}"`);
  }
}
