import { sqliteTable, integer, text, real, primaryKey } from 'drizzle-orm/sqlite-core';

export const locations = sqliteTable('locations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  parentId: integer('parent_id'),
  nameHi: text('name_hi').notNull(),
  nameEn: text('name_en').notNull(),
  type: text('type').notNull().default('town'), // city | town | tehsil | village | ward
  aliases: text('aliases').notNull().default('[]'), // JSON string[]
  latitude: real('latitude'),
  longitude: real('longitude'),
  sortOrder: integer('sort_order').notNull().default(100),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
});

export const venues = sqliteTable('venues', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  locationId: integer('location_id')
    .notNull()
    .references(() => locations.id, { onDelete: 'cascade' }),
  nameHi: text('name_hi').notNull(),
  nameEn: text('name_en').notNull().default(''),
  nameHinglish: text('name_hinglish').notNull().default(''),
  createdAt: text('created_at').notNull(),
});

export const programTypes = sqliteTable('program_types', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nameHi: text('name_hi').notNull(),
  nameEn: text('name_en').notNull(),
  nameHinglish: text('name_hinglish').notNull(),
  colorHex: text('color_hex').notNull().default('#3B82F6'),
  sortOrder: integer('sort_order').notNull().default(100),
});

export const programs = sqliteTable('programs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  programTypeId: integer('program_type_id').references(() => programTypes.id, { onDelete: 'set null' }),
  locationId: integer('location_id')
    .notNull()
    .references(() => locations.id, { onDelete: 'restrict' }),
  cityGroupId: integer('city_group_id').references(() => locations.id, { onDelete: 'set null' }),
  titleHi: text('title_hi').notNull().default(''),
  titleEn: text('title_en').notNull().default(''),
  hostPrefix: text('host_prefix').notNull().default(''),
  hostNameHi: text('host_name_hi').notNull().default(''),
  hostNameEn: text('host_name_en').notNull().default(''),
  hostRole: text('host_role').notNull().default(''),
  contactPerson: text('contact_person').notNull().default(''),
  phoneNumbers: text('phone_numbers').notNull().default('[]'), // JSON string[]
  venueHi: text('venue_hi').notNull().default(''),
  venueEn: text('venue_en').notNull().default(''),
  addressDetail: text('address_detail').notNull().default(''),
  wardNo: text('ward_no').notNull().default(''),
  startDate: text('start_date').notNull(), // YYYY-MM-DD
  endDate: text('end_date').notNull(),     // YYYY-MM-DD
  startTime: text('start_time').notNull().default(''), // HH:mm
  endTime: text('end_time').notNull().default(''),     // HH:mm
  timeMode: text('time_mode').notNull().default('unspecified'), // exact | open_ended | unspecified
  timeNoteHi: text('time_note_hi').notNull().default(''),
  timeNoteEn: text('time_note_en').notNull().default(''),
  isHighlighted: integer('is_highlighted', { mode: 'boolean' }).notNull().default(false),
  priority: text('priority').notNull().default('normal'), // normal | high | must_attend
  status: text('status').notNull().default('pending'), // pending | confirmed | visited | skipped | delegated
  delegatedTo: text('delegated_to').notNull().default(''),
  notes: text('notes').notNull().default(''),
  searchBlob: text('search_blob').notNull().default(''),
  isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const locationDistances = sqliteTable(
  'location_distances',
  {
    fromLocationId: integer('from_location_id')
      .notNull()
      .references(() => locations.id, { onDelete: 'cascade' }),
    toLocationId: integer('to_location_id')
      .notNull()
      .references(() => locations.id, { onDelete: 'cascade' }),
    distanceKm: real('distance_km').notNull(),
    durationMin: integer('duration_min'),
    source: text('source').notNull().default('manual'),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.fromLocationId, table.toLocationId] })]
);

export const listSnapshots = sqliteTable('list_snapshots', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  scopeKey: text('scope_key').notNull(),
  label: text('label').notNull(),
  trigger: text('trigger').notNull().default('manual'),
  itemCount: integer('item_count').notNull().default(0),
  filePath: text('file_path').notNull(),
  dateFrom: text('date_from').notNull().default(''),
  dateTo: text('date_to').notNull().default(''),
  createdAt: text('created_at').notNull(),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const mobileNotes = sqliteTable('mobile_notes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  clientNoteId: text('client_note_id').notNull().unique(),
  deviceLabel: text('device_label').notNull().default('PA Phone'),
  rawText: text('raw_text').notNull().default(''),
  titleHi: text('title_hi').notNull().default(''),
  hostNameHi: text('host_name_hi').notNull().default(''),
  venueHi: text('venue_hi').notNull().default(''),
  locationText: text('location_text').notNull().default(''),
  matchedLocationId: integer('matched_location_id'),
  phoneNumbers: text('phone_numbers').notNull().default('[]'),
  eventDate: text('event_date').notNull().default(''),
  endDate: text('end_date').notNull().default(''),
  startTime: text('start_time').notNull().default(''),
  endTime: text('end_time').notNull().default(''),
  timeMode: text('time_mode').notNull().default('unspecified'),
  isHighlighted: integer('is_highlighted', { mode: 'boolean' }).notNull().default(false),
  status: text('status').notNull().default('pending_review'), // pending_review | imported | dismissed
  linkedProgramId: integer('linked_program_id'),
  createdOnPhoneAt: text('created_on_phone_at').notNull(),
  receivedAt: text('received_at').notNull(),
});
