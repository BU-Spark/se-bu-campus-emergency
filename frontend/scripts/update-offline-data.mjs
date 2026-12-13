// Saves the app's content from Supabase to src/data/offline-data.json, the copy built into the app for
// when the server can't be reached (no signal, or the Supabase project is paused).
//
// Usage, from the frontend/ directory (reads the Supabase URL and key from .env):
//   npm run offline-data
//
// Run it whenever guidance, contacts or AEDs change in Supabase, and commit the JSON file. The queries
// and reshaping match src/services/emergency-data.ts; keep the two in step (the OfflineData type there
// checks the file's shape when the app is type-checked).

import { createClient } from '@supabase/supabase-js';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const outPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'offline-data.json');
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error('Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env');
const supabase = createClient(url, key, { auth: { persistSession: false } });

const contactColumns = 'id, name, description, phone, address, campus, sort_order';
const bySortOrder = (a, b) => a.sort_order - b.sort_order;

async function query(name, request) {
  const { data, error } = await request;
  if (error) throw new Error(`Failed to load ${name}: ${error.message}`);
  return data;
}

const emergencyTypes = await query(
  'emergency types',
  supabase.from('emergency_types').select('id, name, sort_order').order('sort_order', { ascending: true })
);

const steps = await query(
  'guidance',
  supabase
    .from('guidance_steps')
    .select(
      `emergency_type_id, id, section, step_order, title, body, link, guidance_step_contacts(sort_order, contacts(${contactColumns}))`
    )
    .order('step_order', { ascending: true })
);
const guidance = Object.fromEntries(emergencyTypes.map((type) => [type.id, []]));
for (const { emergency_type_id, guidance_step_contacts, ...step } of steps) {
  guidance[emergency_type_id]?.push({
    ...step,
    contacts: [...guidance_step_contacts].sort(bySortOrder).map((link) => link.contacts),
  });
}

const contacts = (
  await query(
    'contacts',
    supabase
      .from('contacts')
      .select(`${contactColumns}, emergency_contacts(emergency_type_id)`)
      .order('sort_order', { ascending: true })
  )
).map(({ emergency_contacts, ...contact }) => ({
  ...contact,
  emergencies: emergency_contacts.map((link) => link.emergency_type_id),
}));

const aedBuildings = (
  await query(
    'AED locations',
    supabase
      .from('buildings')
      .select('id, name, address, campus, latitude, longitude, aeds(id, floor, room, location_note, sort_order)')
      .order('name', { ascending: true })
  )
).map((building) => ({ ...building, aeds: [...building.aeds].sort(bySortOrder) }));

if (!contacts.some((contact) => contact.phone === '911')) throw new Error('No 911 contact in Supabase');

const data = { generatedAt: new Date().toISOString(), emergencyTypes, guidance, contacts, aedBuildings };
writeFileSync(outPath, JSON.stringify(data, null, 2) + '\n');
console.log(
  `Wrote ${outPath}: ${emergencyTypes.length} emergency types, ${steps.length} steps, ` +
    `${contacts.length} contacts, ${aedBuildings.length} buildings, ` +
    `${aedBuildings.reduce((sum, building) => sum + building.aeds.length, 0)} AEDs.`
);
