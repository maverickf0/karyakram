import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidIsoDate(val: string): boolean {
  if (!isoDateRegex.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function validatePhoneList(phones: string[]): { valid: string[]; invalid: string[] } {
  const valid: string[] = [];
  const invalid: string[] = [];
  for (const raw of phones) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const norm = normalizeIndianPhone(trimmed);
    if (/^[6-9]\d{9}$/.test(norm)) {
      if (!valid.includes(norm)) valid.push(norm);
    } else {
      invalid.push(trimmed);
    }
  }
  return { valid, invalid };
}

export const programInputSchema = z
  .object({
    programTypeId: z.number().int().positive().nullable().optional(),
    locationId: z.number().int().positive({ message: 'Location is required / स्थान चुनें' }),
    cityGroupId: z.number().int().positive().nullable().optional(),
    titleHi: z.string().trim().max(400).default(''),
    titleEn: z.string().trim().max(400).default(''),
    hostPrefix: z.string().trim().max(40).default(''),
    hostNameHi: z.string().trim().max(300).default(''),
    hostNameEn: z.string().trim().max(300).default(''),
    hostRole: z.string().trim().max(100).default(''),
    contactPerson: z.string().trim().max(200).default(''),
    phoneNumbers: z.array(z.string().trim()).default([]),
    venueHi: z.string().trim().max(400).default(''),
    venueEn: z.string().trim().max(400).default(''),
    addressDetail: z.string().trim().max(400).default(''),
    wardNo: z.string().trim().max(40).default(''),
    startDate: z
      .string()
      .refine(isValidIsoDate, { message: 'Invalid start date (YYYY-MM-DD) / गलत प्रारंभ दिनांक' }),
    endDate: z
      .string()
      .refine(isValidIsoDate, { message: 'Invalid end date (YYYY-MM-DD) / गलत समापन दिनांक' }),
    startTime: z
      .string()
      .trim()
      .refine((v) => v === '' || timeRegex.test(v), { message: 'Time must be HH:mm' })
      .default(''),
    endTime: z
      .string()
      .trim()
      .refine((v) => v === '' || timeRegex.test(v), { message: 'Time must be HH:mm' })
      .default(''),
    timeMode: z.enum(['exact', 'open_ended', 'unspecified']).default('unspecified'),
    timeNoteHi: z.string().trim().max(120).default(''),
    timeNoteEn: z.string().trim().max(120).default(''),
    isHighlighted: z.boolean().default(false),
    priority: z.enum(['normal', 'high', 'must_attend']).default('normal'),
    status: z.enum(['pending', 'confirmed', 'visited', 'skipped', 'delegated']).default('pending'),
    delegatedTo: z.string().trim().max(150).default(''),
    notes: z.string().trim().max(800).default(''),
    isArchived: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (!data.titleHi && !data.titleEn) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['titleHi'],
        message: 'Program title is required / कार्यक्रम का नाम लिखें',
      });
    }
    if (data.endDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'End date cannot be before start date / समापन दिनांक प्रारंभ से पहले नहीं हो सकती',
      });
    }
    if (data.phoneNumbers.length > 0) {
      const { valid, invalid } = validatePhoneList(data.phoneNumbers);
      if (invalid.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['phoneNumbers'],
          message: `Invalid 10-digit phone number(s): ${invalid.join(', ')}`,
        });
      }
      if (valid.length > 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['phoneNumbers'],
          message: 'Maximum 2 phone numbers allowed / अधिकतम 2 फ़ोन नंबर ही जोड़ सकते हैं',
        });
      }
    }
  });

export const locationInputSchema = z.object({
  parentId: z.number().int().positive().nullable().optional(),
  nameHi: z.string().trim().min(1, 'Hindi name required').max(150),
  nameEn: z.string().trim().min(1, 'English name required').max(150),
  type: z.enum(['city', 'town', 'tehsil', 'village', 'ward']).default('town'),
  aliases: z.array(z.string().trim().min(1)).default([]),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  sortOrder: z.number().int().min(0).max(9999).default(100),
  isActive: z.boolean().default(true),
});

export const distanceInputSchema = z.object({
  fromLocationId: z.number().int().positive(),
  toLocationId: z.number().int().positive(),
  distanceKm: z.number().min(0).max(5000),
  durationMin: z.number().int().min(0).max(10000).nullable().optional(),
});
