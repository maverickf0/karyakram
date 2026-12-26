import Fuse from 'fuse.js';
import { transliterateDevanagariToLatin } from './connectors/transliteration';
import type { LocationDTO, ProgramDTO } from './types';

export function normalizeSearchToken(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u093C\u094D]/g, '') // strip nukta & virama for tolerant matching
    .replace(/[।.,\-_/\\()[\]{}:;'"`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildSearchBlob(parts: Array<string | null | undefined>, aliases: string[] = []): string {
  const tokens = new Set<string>();
  for (const raw of [...parts, ...aliases]) {
    if (!raw) continue;
    const norm = normalizeSearchToken(raw);
    if (norm) tokens.add(norm);
    if (/[\u0900-\u097F]/.test(raw)) {
      const latin = normalizeSearchToken(transliterateDevanagariToLatin(raw));
      if (latin) tokens.add(latin);
    }
  }
  return Array.from(tokens).join(' | ');
}

export function matchesLocationQuery(location: LocationDTO, query: string): boolean {
  const q = normalizeSearchToken(query);
  if (!q) return true;
  const haystack = buildSearchBlob(
    [location.nameHi, location.nameEn],
    location.aliases ?? []
  );
  return haystack.includes(q);
}

export function filterProgramsByQuery(
  programs: ProgramDTO[],
  query: string,
  locationsById: Map<number, LocationDTO>
): ProgramDTO[] {
  const q = normalizeSearchToken(query);
  if (!q) return programs;

  const indexed = programs.map((program) => {
    const loc = locationsById.get(program.locationId);
    const city = program.cityGroupId ? locationsById.get(program.cityGroupId) : undefined;
    const aliases = [
      ...(loc?.aliases ?? []),
      ...(city?.aliases ?? []),
    ];
    const searchText = buildSearchBlob(
      [
        program.titleHi,
        program.titleEn,
        program.hostNameHi,
        program.hostNameEn,
        program.hostPrefix,
        program.hostRole,
        program.contactPerson,
        program.venueHi,
        program.venueEn,
        program.addressDetail,
        program.wardNo,
        program.notes,
        program.phoneNumbers.join(' '),
        loc?.nameHi,
        loc?.nameEn,
        city?.nameHi,
        city?.nameEn,
        program.programType?.nameHi,
        program.programType?.nameEn,
        program.programType?.nameHinglish,
      ],
      aliases
    );
    return { program, searchText };
  });

  // Fast exact/substring match first (great for Hindi, phone numbers, aliases like "Babai"/"Barbi")
  const exactHits = indexed.filter((item) => item.searchText.includes(q));
  if (exactHits.length > 0) {
    return exactHits.map((h) => h.program);
  }

  // Fuzzy fallback for spelling mistakes (e.g. "Etarsi", "Makhnnagar", "Bhagvat")
  const fuse = new Fuse(indexed, {
    keys: ['searchText'],
    threshold: 0.36,
    ignoreLocation: true,
    minMatchCharLength: 2,
  });
  return fuse.search(q).map((r) => r.item.program);
}
