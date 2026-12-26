import { getDb, getSqlite } from './index';
import { locationDistances, locations, programTypes, programs, settings } from './schema';
import { createListSnapshot } from '../lib/backup';
import { computeProgramSearchBlob, getAllLocations, getAllProgramTypes } from '../lib/programs-service';

export async function seedDatabase(options?: { forceReset?: boolean }) {
  const db = getDb();
  const sqlite = getSqlite();

  if (options?.forceReset) {
    sqlite.exec('DELETE FROM programs; DELETE FROM location_distances; DELETE FROM locations; DELETE FROM program_types;');
  }

  const existingLocs = db.select().from(locations).all();
  if (existingLocs.length > 0 && !options?.forceReset) {
    console.log('Database already seeded. Skipping.');
    return { seeded: false };
  }

  const now = new Date().toISOString();

  // 1. Seed Program Types
  const insertedTypes = db
    .insert(programTypes)
    .values([
      { nameHi: 'श्रीमद् भागवत कथा', nameEn: 'Shrimad Bhagwat Katha', nameHinglish: 'Bhagwat Katha', colorHex: '#D97706', sortOrder: 1 },
      { nameHi: 'शिव महापुराण कथा', nameEn: 'Shiv Mahapuran Katha', nameHinglish: 'Shiv Mahapuran', colorHex: '#EA580C', sortOrder: 2 },
      { nameHi: 'रसोई / शोक सभा', nameEn: 'Rasoi / Condolence', nameHinglish: 'Rasoi', colorHex: '#64748B', sortOrder: 3 },
      { nameHi: 'शादी / विवाह', nameEn: 'Wedding', nameHinglish: 'Shadi', colorHex: '#DB2777', sortOrder: 4 },
      { nameHi: 'भण्डारा', nameEn: 'Bhandara', nameHinglish: 'Bhandara', colorHex: '#16A34A', sortOrder: 5 },
      { nameHi: 'महोत्सव / खेल', nameEn: 'Festival / Sports', nameHinglish: 'Mahotsav / Khel', colorHex: '#2563EB', sortOrder: 6 },
      { nameHi: 'सरकारी / अन्य', nameEn: 'Public / Other', nameHinglish: 'Anya', colorHex: '#475569', sortOrder: 7 },
    ])
    .returning()
    .all();

  const typeByEn = new Map(insertedTypes.map((t) => [t.nameEn, t.id]));

  // 2. Seed Locations (City/Town route order matching the uploaded sheet)
  const insertLoc = (v: {
    parentId?: number | null;
    nameHi: string;
    nameEn: string;
    type: 'city' | 'town' | 'tehsil' | 'village' | 'ward';
    aliases: string[];
    latitude: number | null;
    longitude: number | null;
    sortOrder: number;
  }) =>
    db
      .insert(locations)
      .values({
        parentId: v.parentId ?? null,
        nameHi: v.nameHi,
        nameEn: v.nameEn,
        type: v.type,
        aliases: JSON.stringify(v.aliases),
        latitude: v.latitude,
        longitude: v.longitude,
        sortOrder: v.sortOrder,
        isActive: true,
      })
      .returning()
      .get();

  const narmadapuram = insertLoc({
    nameHi: 'नर्मदापुरम',
    nameEn: 'Narmadapuram',
    type: 'city',
    aliases: ['Narmadapuram', 'Hoshangabad', 'होशंगाबाद', 'नर्मदापुरम्'],
    latitude: 22.7524,
    longitude: 77.7241,
    sortOrder: 10,
  });

  const itarsi = insertLoc({
    nameHi: 'इटारसी',
    nameEn: 'Itarsi',
    type: 'city',
    aliases: ['Itarsi', 'Etarsi', 'इटारसी'],
    latitude: 22.6134,
    longitude: 77.7629,
    sortOrder: 20,
  });

  const makhannagar = insertLoc({
    nameHi: 'माखननगर',
    nameEn: 'Makhan Nagar (Babai)',
    type: 'town',
    aliases: ['Makhan Nagar', 'Makhannagar', 'Babai', 'Barbi', 'Babi', 'बाबई', 'माखननग', 'माखन नगर'],
    latitude: 22.7073,
    longitude: 77.9355,
    sortOrder: 30,
  });

  const sohagpur = insertLoc({
    nameHi: 'सोहागपुर',
    nameEn: 'Sohagpur',
    type: 'town',
    aliases: ['Sohagpur', 'Suhagpur', 'सोहागपुर'],
    latitude: 22.7016,
    longitude: 78.2036,
    sortOrder: 40,
  });

  const dolariya = insertLoc({
    parentId: itarsi.id,
    nameHi: 'डोलरिया',
    nameEn: 'Dolariya',
    type: 'village',
    aliases: ['Dolariya', 'Dolaria', 'डोलरिया'],
    latitude: 22.677,
    longitude: 77.674,
    sortOrder: 22,
  });

  const patni = insertLoc({
    parentId: makhannagar.id,
    nameHi: 'पाटनी',
    nameEn: 'Patni',
    type: 'village',
    aliases: ['Patni', 'ग्राम पाटनी'],
    latitude: 22.728,
    longitude: 77.968,
    sortOrder: 32,
  });

  const aanchalkheda = insertLoc({
    parentId: makhannagar.id,
    nameHi: 'आंचलखेड़ा',
    nameEn: 'Aanchalkheda',
    type: 'village',
    aliases: ['Aanchalkheda', 'Anchalkheda', 'आंचलखेडा'],
    latitude: 22.735,
    longitude: 77.91,
    sortOrder: 34,
  });

  const maragaon = insertLoc({
    parentId: makhannagar.id,
    nameHi: 'मारागांव',
    nameEn: 'Maragaon',
    type: 'village',
    aliases: ['Maragaon', 'मारागांव'],
    latitude: 22.712,
    longitude: 77.99,
    sortOrder: 36,
  });

  const managaon = insertLoc({
    parentId: makhannagar.id,
    nameHi: 'मानागांव',
    nameEn: 'Managaon',
    type: 'village',
    aliases: ['Managaon', 'मानागांव'],
    latitude: 22.718,
    longitude: 77.95,
    sortOrder: 35,
  });

  const shahganj = insertLoc({
    parentId: sohagpur.id,
    nameHi: 'शाहगंज',
    nameEn: 'Shahganj',
    type: 'town',
    aliases: ['Shahganj', 'शाहगंज'],
    latitude: 22.845,
    longitude: 77.798,
    sortOrder: 42,
  });

  const pachmarhi = insertLoc({
    parentId: sohagpur.id,
    nameHi: 'पचमढ़ी',
    nameEn: 'Pachmarhi',
    type: 'town',
    aliases: ['Pachmarhi', 'Pachmari', 'पचमढी'],
    latitude: 22.4674,
    longitude: 78.4346,
    sortOrder: 45,
  });

  // 3. Seed Reference Manual Distances (example starter values from Narmadapuram — editable by user)
  const seedDistances = [
    { from: narmadapuram.id, to: itarsi.id, km: 19, min: 30 },
    { from: narmadapuram.id, to: makhannagar.id, km: 28, min: 45 },
    { from: narmadapuram.id, to: sohagpur.id, km: 56, min: 80 },
    { from: narmadapuram.id, to: shahganj.id, km: 25, min: 40 },
    { from: narmadapuram.id, to: pachmarhi.id, km: 108, min: 170 },
  ];
  for (const d of seedDistances) {
    db.insert(locationDistances)
      .values({
        fromLocationId: d.from,
        toLocationId: d.to,
        distanceKm: d.km,
        durationMin: d.min,
        source: 'manual',
        updatedAt: now,
      })
      .onConflictDoNothing()
      .run();
  }

  // 4. Default settings (base location = Narmadapuram, generic header OFF by default)
  const defaultKV: Array<[string, unknown]> = [
    ['baseLocationId', narmadapuram.id],
    ['uiLanguage', 'hi'],
    ['highlightLabelHi', 'चिन्हित'],
    ['highlightLabelEn', 'Highlighted'],
    ['highlightLabelHinglish', 'Chinhit'],
    ['customHeaderEnabled', false],
    ['distanceConnector', 'manual'],
    ['lastUpdatedAt', now],
  ];
  for (const [k, v] of defaultKV) {
    db.insert(settings)
      .values({ key: k, value: JSON.stringify(v) })
      .onConflictDoNothing()
      .run();
  }

  // 5. Seed Programs transcribed accurately from the uploaded 26.12.26 & 27.12.26 sheet
  const locMap = new Map(getAllLocations().map((l) => [l.id, l]));
  const typeMap = new Map(getAllProgramTypes().map((t) => [t.id, t]));

  const seedPrograms = [
    // Narmadapuram
    {
      programTypeId: typeByEn.get('Shrimad Bhagwat Katha') ?? null,
      locationId: narmadapuram.id,
      cityGroupId: narmadapuram.id,
      titleHi: 'श्रीमद् भागवत कथा',
      titleEn: 'Shrimad Bhagwat Katha',
      hostPrefix: '',
      hostNameHi: 'श्री रेवा सेवा समिति मंगलवारा घाट एवं महिला मंडल नर्मदापुरम',
      hostNameEn: 'Shri Reva Seva Samiti Mangalwara Ghat & Mahila Mandal',
      hostRole: '',
      contactPerson: 'श्री दिनेश',
      phoneNumbers: ['9098636841'],
      venueHi: 'मंगलवारा घाट नर्मदापुरम',
      venueEn: 'Mangalwara Ghat Narmadapuram',
      addressDetail: '',
      wardNo: '',
      startDate: '2026-12-20',
      endDate: '2026-12-26',
      startTime: '14:00',
      endTime: '17:00',
      timeMode: 'exact',
      timeNoteHi: 'दोप. 02 से 5 तक।',
      timeNoteEn: '2:00 PM – 5:00 PM',
      isHighlighted: true,
      priority: 'high',
      status: 'pending',
      notes: '',
    },
    // Itarsi
    {
      programTypeId: typeByEn.get('Shrimad Bhagwat Katha') ?? null,
      locationId: dolariya.id,
      cityGroupId: itarsi.id,
      titleHi: 'श्रीमद् भागवत कथा प्रारंभ',
      titleEn: 'Shrimad Bhagwat Katha Starts',
      hostPrefix: 'द्वारा',
      hostNameHi: 'मोहन सिंह राजपूत',
      hostNameEn: 'Mohan Singh Rajput',
      hostRole: '',
      contactPerson: '',
      phoneNumbers: [],
      venueHi: 'निज निवास इटारसी रोड डोलरिया',
      venueEn: 'Residence, Itarsi Road Dolariya',
      addressDetail: '',
      wardNo: '',
      startDate: '2026-12-26',
      endDate: '2027-01-01',
      startTime: '13:00',
      endTime: '16:00',
      timeMode: 'exact',
      timeNoteHi: 'दोप. 1 से 4',
      timeNoteEn: '1:00 PM – 4:00 PM',
      isHighlighted: true,
      priority: 'normal',
      status: 'pending',
      notes: 'शीट पर दिनांक 26.13.26 से 01.07.27 (मुद्रण त्रुटि) थी — सुधारी गई: 26.12.26 से 01.01.27।',
    },
    // Makhan Nagar (Babai)
    {
      programTypeId: typeByEn.get('Rasoi / Condolence') ?? null,
      locationId: patni.id,
      cityGroupId: makhannagar.id,
      titleHi: 'रसोई',
      titleEn: 'Rasoi',
      hostPrefix: 'स्व.',
      hostNameHi: 'श्री रामस्नेही यादव, शोका. श्री प्रेमनारायण यादव ग्राम पाटनी',
      hostNameEn: 'Late Shri Ramsnehi Yadav (Host: Shri Premnarayan Yadav)',
      hostRole: '',
      contactPerson: '',
      phoneNumbers: ['6263949737'],
      venueHi: 'ग्राम पाटनी तह० माखननगर',
      venueEn: 'Village Patni, Tehsil Makhan Nagar',
      addressDetail: '',
      wardNo: '',
      startDate: '2026-12-26',
      endDate: '2026-12-26',
      startTime: '12:00',
      endTime: '',
      timeMode: 'open_ended',
      timeNoteHi: 'दोप. 12 बजे से।',
      timeNoteEn: '12:00 PM onwards',
      isHighlighted: false,
      priority: 'normal',
      status: 'pending',
      notes: '',
    },
    {
      programTypeId: typeByEn.get('Festival / Sports') ?? null,
      locationId: makhannagar.id,
      cityGroupId: makhannagar.id,
      titleHi: 'श्री गजेन्द्र यादव नर्मदा क्रिकेट एकेडमी बाबई',
      titleEn: 'Shri Gajendra Yadav Narmada Cricket Academy Babai',
      hostPrefix: 'द्वारा',
      hostNameHi: 'श्री विपिन यादव जी',
      hostNameEn: 'Shri Vipin Yadav Ji',
      hostRole: '',
      contactPerson: '',
      phoneNumbers: [],
      venueHi: 'हाई स्कूल ग्राउण्ड माखननगर',
      venueEn: 'High School Ground Makhan Nagar',
      addressDetail: '',
      wardNo: '',
      startDate: '2026-12-25',
      endDate: '2026-12-27',
      startTime: '',
      endTime: '',
      timeMode: 'unspecified',
      timeNoteHi: '',
      timeNoteEn: '',
      isHighlighted: true,
      priority: 'normal',
      status: 'pending',
      notes: '',
    },
    {
      programTypeId: typeByEn.get('Shrimad Bhagwat Katha') ?? null,
      locationId: makhannagar.id,
      cityGroupId: makhannagar.id,
      titleHi: 'श्रीमद् भागवत कथा',
      titleEn: 'Shrimad Bhagwat Katha (Closing)',
      hostPrefix: 'द्वारा',
      hostNameHi: 'महिला मंडल एवं श्री महेश साहू जी पार्षद',
      hostNameEn: 'Mahila Mandal & Shri Mahesh Sahu Ji',
      hostRole: 'पार्षद',
      contactPerson: '',
      phoneNumbers: [],
      venueHi: 'छोटे हनुमान मंदिर के पास माखननगर',
      venueEn: 'Near Chhote Hanuman Mandir, Makhan Nagar',
      addressDetail: '',
      wardNo: '12',
      startDate: '2026-12-20',
      endDate: '2026-12-26',
      startTime: '14:00',
      endTime: '17:00',
      timeMode: 'exact',
      timeNoteHi: 'दोप. 02 से 5 तक।',
      timeNoteEn: '2:00 PM – 5:00 PM',
      isHighlighted: true,
      priority: 'normal',
      status: 'pending',
      notes: '26 को समापन।',
    },
    {
      programTypeId: typeByEn.get('Shiv Mahapuran Katha') ?? null,
      locationId: makhannagar.id,
      cityGroupId: makhannagar.id,
      titleHi: 'श्री शिव महापुराण कथा',
      titleEn: 'Shri Shiv Mahapuran Katha',
      hostPrefix: '',
      hostNameHi: 'श्री राजू नागवंशी माखननगर',
      hostNameEn: 'Shri Raju Nagvanshi Makhan Nagar',
      hostRole: 'ठेकेदार',
      contactPerson: '',
      phoneNumbers: ['9179428448'],
      venueHi: 'सिद्धेश्वर महादेव मंदिर गुरू कालोनी बागरा रोड माखननगर',
      venueEn: 'Siddheshwar Mahadev Mandir, Guru Colony, Bagra Road, Makhan Nagar',
      addressDetail: '',
      wardNo: '',
      startDate: '2026-12-25',
      endDate: '2026-12-31',
      startTime: '13:00',
      endTime: '16:00',
      timeMode: 'exact',
      timeNoteHi: 'दोप. 01 से 4 बजे तक।',
      timeNoteEn: '1:00 PM – 4:00 PM',
      isHighlighted: true,
      priority: 'normal',
      status: 'pending',
      notes: 'मूल शीट पर 11 अंक (91794288448) थे — कृपया सही नंबर सत्यापित करें।',
    },
    {
      programTypeId: typeByEn.get('Shrimad Bhagwat Katha') ?? null,
      locationId: aanchalkheda.id,
      cityGroupId: makhannagar.id,
      titleHi: 'श्रीमद् भागवत कथा',
      titleEn: 'Shrimad Bhagwat Katha',
      hostPrefix: '',
      hostNameHi: 'ग्राम आंचलखेड़ा',
      hostNameEn: 'Village Aanchalkheda',
      hostRole: '',
      contactPerson: '',
      phoneNumbers: [],
      venueHi: 'ग्राम आंचलखेड़ा',
      venueEn: 'Village Aanchalkheda',
      addressDetail: '',
      wardNo: '',
      startDate: '2026-12-25',
      endDate: '2026-12-31',
      startTime: '',
      endTime: '',
      timeMode: 'unspecified',
      timeNoteHi: '',
      timeNoteEn: '',
      isHighlighted: true,
      priority: 'normal',
      status: 'pending',
      notes: '',
    },
    {
      programTypeId: typeByEn.get('Bhandara') ?? null,
      locationId: maragaon.id,
      cityGroupId: makhannagar.id,
      titleHi: 'भण्डारा',
      titleEn: 'Bhandara',
      hostPrefix: '',
      hostNameHi: 'श्री नीतेश राजपूत पीपरपानी',
      hostNameEn: 'Shri Nitesh Rajput Peeparpani',
      hostRole: '',
      contactPerson: '',
      phoneNumbers: ['9926723048'],
      venueHi: 'ग्राम मारागांव में भण्डारा',
      venueEn: 'Village Maragaon',
      addressDetail: '',
      wardNo: '',
      startDate: '2026-12-26',
      endDate: '2026-12-26',
      startTime: '12:00',
      endTime: '',
      timeMode: 'open_ended',
      timeNoteHi: 'दोप. 12 से।',
      timeNoteEn: '12:00 PM onwards',
      isHighlighted: true,
      priority: 'normal',
      status: 'pending',
      notes: '',
    },
    // Handwritten addition on 26th
    {
      programTypeId: typeByEn.get('Wedding') ?? null,
      locationId: makhannagar.id,
      cityGroupId: makhannagar.id,
      titleHi: 'वर की शादी',
      titleEn: 'Wedding (Groom)',
      hostPrefix: '',
      hostNameHi: 'श्री मरहूम सरदार खान माखननगर',
      hostNameEn: 'Shri Marhoom Sardar Khan Makhan Nagar',
      hostRole: '',
      contactPerson: '',
      phoneNumbers: [],
      venueHi: 'पिपरिया रोड माखननगर',
      venueEn: 'Pipariya Road Makhan Nagar',
      addressDetail: 'हस्तलिखित प्रविष्टि',
      wardNo: '',
      startDate: '2026-12-26',
      endDate: '2026-12-26',
      startTime: '12:00',
      endTime: '',
      timeMode: 'open_ended',
      timeNoteHi: 'दोप. 12 बजे से',
      timeNoteEn: '12:00 PM onwards',
      isHighlighted: false,
      priority: 'normal',
      status: 'pending',
      notes: 'शीट पर हाथ से जोड़ा गया था।',
    },
    // 27th Makhan Nagar Rasoi
    {
      programTypeId: typeByEn.get('Rasoi / Condolence') ?? null,
      locationId: managaon.id,
      cityGroupId: makhannagar.id,
      titleHi: 'रसोई',
      titleEn: 'Rasoi',
      hostPrefix: 'स्व.',
      hostNameHi: 'श्री रविन्द्र सिंह मालवीय, शोका. श्री नरेन्द्र मालवीय ग्राम मानागांव',
      hostNameEn: 'Late Shri Ravindra Singh Malviya (Host: Shri Narendra Malviya)',
      hostRole: 'सरपंच',
      contactPerson: '',
      phoneNumbers: ['8349929892'],
      venueHi: 'बाजार मोहल्ला शिव पार्वती मंदिर के सामने मानागांव',
      venueEn: 'In front of Shiv Parvati Mandir, Bazar Mohalla, Managaon',
      addressDetail: '',
      wardNo: '',
      startDate: '2026-12-27',
      endDate: '2026-12-27',
      startTime: '12:00',
      endTime: '',
      timeMode: 'open_ended',
      timeNoteHi: 'दोप. 12 बजे से।',
      timeNoteEn: '12:00 PM onwards',
      isHighlighted: false,
      priority: 'normal',
      status: 'pending',
      notes: '',
    },
    // Sohagpur & Shahganj & Pachmarhi
    {
      programTypeId: typeByEn.get('Wedding') ?? null,
      locationId: sohagpur.id,
      cityGroupId: sohagpur.id,
      titleHi: 'वर की शादी',
      titleEn: 'Wedding (Groom)',
      hostPrefix: '',
      hostNameHi: 'श्री रशिद शाह सरदार वार्ड सोहागपुर',
      hostNameEn: 'Shri Rashid Shah Sardar Ward Sohagpur',
      hostRole: '',
      contactPerson: '',
      phoneNumbers: ['9575861077', '7479449442'],
      venueHi: 'मंगल भवन सरदार वार्ड सोहागपुर',
      venueEn: 'Mangal Bhawan Sardar Ward Sohagpur',
      addressDetail: '',
      wardNo: '',
      startDate: '2026-12-27',
      endDate: '2026-12-27',
      startTime: '19:00',
      endTime: '',
      timeMode: 'open_ended',
      timeNoteHi: 'शाम 7 बजे से।',
      timeNoteEn: '7:00 PM onwards',
      isHighlighted: false,
      priority: 'normal',
      status: 'pending',
      notes: '',
    },
    {
      programTypeId: typeByEn.get('Shrimad Bhagwat Katha') ?? null,
      locationId: shahganj.id,
      cityGroupId: sohagpur.id,
      titleHi: 'श्रीमद् भागवत कथा प्रारंभ',
      titleEn: 'Shrimad Bhagwat Katha',
      hostPrefix: '',
      hostNameHi: 'पुराना बाजार शाहगंज',
      hostNameEn: 'Purana Bazar Shahganj',
      hostRole: '',
      contactPerson: '',
      phoneNumbers: [],
      venueHi: 'पुराना बाजार शाहगंज',
      venueEn: 'Purana Bazar Shahganj',
      addressDetail: '',
      wardNo: '12',
      startDate: '2026-12-24',
      endDate: '2026-12-30',
      startTime: '13:00',
      endTime: '',
      timeMode: 'open_ended',
      timeNoteHi: 'दोप. 1 से',
      timeNoteEn: '1:00 PM onwards',
      isHighlighted: true,
      priority: 'normal',
      status: 'pending',
      notes: '',
    },
    {
      programTypeId: typeByEn.get('Festival / Sports') ?? null,
      locationId: pachmarhi.id,
      cityGroupId: sohagpur.id,
      titleHi: 'पचमढ़ी महोत्सव',
      titleEn: 'Pachmarhi Mahotsav',
      hostPrefix: '',
      hostNameHi: '',
      hostNameEn: '',
      hostRole: '',
      contactPerson: '',
      phoneNumbers: [],
      venueHi: 'पचमढ़ी',
      venueEn: 'Pachmarhi',
      addressDetail: '',
      wardNo: '',
      startDate: '2026-12-25',
      endDate: '2026-12-28',
      startTime: '',
      endTime: '',
      timeMode: 'unspecified',
      timeNoteHi: '',
      timeNoteEn: '',
      isHighlighted: true,
      priority: 'high',
      status: 'pending',
      notes: 'शुभारंभ 25 से 28 तक।',
    },
  ];

  for (const item of seedPrograms) {
    const searchBlob = computeProgramSearchBlob(item, locMap, typeMap);
    db.insert(programs)
      .values({
        programTypeId: item.programTypeId,
        locationId: item.locationId,
        cityGroupId: item.cityGroupId,
        titleHi: item.titleHi,
        titleEn: item.titleEn,
        hostPrefix: item.hostPrefix,
        hostNameHi: item.hostNameHi,
        hostNameEn: item.hostNameEn,
        hostRole: item.hostRole,
        contactPerson: item.contactPerson,
        phoneNumbers: JSON.stringify(item.phoneNumbers),
        venueHi: item.venueHi,
        venueEn: item.venueEn,
        addressDetail: item.addressDetail,
        wardNo: item.wardNo,
        startDate: item.startDate,
        endDate: item.endDate,
        startTime: item.startTime,
        endTime: item.endTime,
        timeMode: item.timeMode,
        timeNoteHi: item.timeNoteHi,
        timeNoteEn: item.timeNoteEn,
        isHighlighted: item.isHighlighted,
        priority: item.priority,
        status: item.status,
        delegatedTo: '',
        notes: item.notes,
        searchBlob,
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      })
      .run();
  }

  // Create initial baseline snapshot (so Backups page immediately shows a valid snapshot)
  await createListSnapshot({
    label: 'प्रारंभिक सूची (26–27.12.26)',
    trigger: 'manual',
    dateFrom: '2026-12-26',
    dateTo: '2026-12-27',
  });

  console.log(`Seeded ${insertedTypes.length} types, ${locMap.size} locations, ${seedPrograms.length} programs.`);
  return { seeded: true, count: seedPrograms.length };
}

// Run when executed directly via `tsx src/db/seed.ts`
const isDirectRun = process.argv[1]?.replace(/\\/g, '/').endsWith('src/db/seed.ts');
if (isDirectRun) {
  seedDatabase({ forceReset: process.argv.includes('--reset') })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
