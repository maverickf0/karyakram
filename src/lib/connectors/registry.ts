import {
  DistanceConnector,
  GoogleMapsDistanceConnector,
  HaversineConnector,
  ManualDistanceConnector,
  OSRMConnector,
} from './distance';
import {
  BhashiniConnector,
  GoogleTranslateConnector,
  LibreTranslateConnector,
  OfflineGlossaryConnector,
  TranslationConnector,
} from './translation';
import {
  OfflinePhoneticConnector,
  OnlineTransliterationConnector,
  TransliterationConnector,
} from './transliteration';

export const translationConnectors: TranslationConnector[] = [
  new OfflineGlossaryConnector(),
  new LibreTranslateConnector(),
  new BhashiniConnector(),
  new GoogleTranslateConnector(),
];

export const transliterationConnectors: TransliterationConnector[] = [
  new OfflinePhoneticConnector(),
  new OnlineTransliterationConnector(),
];

export const distanceConnectors: DistanceConnector[] = [
  new ManualDistanceConnector(),
  new HaversineConnector(),
  new OSRMConnector(),
  new GoogleMapsDistanceConnector(),
];

export function getTranslationConnector(id = 'offline_glossary'): TranslationConnector {
  return translationConnectors.find((c) => c.id === id && c.isConfigured()) ?? translationConnectors[0];
}

export function getTransliterationConnector(id = 'offline_phonetic'): TransliterationConnector {
  return transliterationConnectors.find((c) => c.id === id && c.isConfigured()) ?? transliterationConnectors[0];
}

export function getDistanceConnector(id = 'manual'): DistanceConnector {
  return distanceConnectors.find((c) => c.id === id && c.isConfigured()) ?? distanceConnectors[0];
}

export function getConnectorStatusSummary() {
  return {
    translation: translationConnectors.map((c) => ({
      id: c.id,
      label: c.label,
      description: c.description,
      requiresNetwork: c.requiresNetwork,
      isPaid: c.isPaid,
      configured: c.isConfigured(),
    })),
    transliteration: transliterationConnectors.map((c) => ({
      id: c.id,
      label: c.label,
      description: c.description,
      requiresNetwork: c.requiresNetwork,
      isPaid: false,
      configured: c.isConfigured(),
    })),
    distance: distanceConnectors.map((c) => ({
      id: c.id,
      label: c.label,
      description: c.description,
      requiresNetwork: c.requiresNetwork,
      isPaid: c.isPaid,
      configured: c.isConfigured(),
    })),
  };
}
