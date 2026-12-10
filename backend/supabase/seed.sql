-- Seed data for emergency guidance and contacts.
--
-- Source: BU Environmental Health & Safety "Emergency Instructions"
-- https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf
--
-- Wording follows the source document. Two adaptations were made for mobile:
--   * The sheet's numbered contact references ("call ①", "call ②", "call ③") are written out
--     as the contact's name (Facilities, BU Public Safety (BUPD), ROHP).
--   * Spelling errors in the source ("unkown", "utilites") are corrected.
--   * The AED step points to the app's "Find an AED" screen instead of maps.bu.edu. AED locations
--     come from the BU AED list (see seeds/aeds.sql).
--   * Phone numbers and addresses in the medical steps are shown as call/directions buttons (see
--     "Contact links" at the end), so the step text no longer repeats them.
--
-- Replace this source's reference dataset atomically, including rows removed from the source.
-- Other sources are left untouched. Guidance IDs are generated again on every run;
-- any seed-managed links to those IDs must be recreated later in this transaction.
begin;

delete from public.guidance_steps
where emergency_type_id in (
  select id from public.emergency_types
  where source_url = 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'
);
delete from public.emergency_types
where source_url = 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf';
delete from public.contacts
where source_url = 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf';

-- ---------------------------------------------------------------------------
-- Emergency types (order matches the Figma dashboard)
-- ---------------------------------------------------------------------------
insert into public.emergency_types (id, name, sort_order, source_url) values
  ('fire',               'Fire',                           1, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('medical',            'Medical Emergencies',            2, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('hazardous-spill',    'Hazardous Materials / Spill',    3, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('violence',           'Violence',                       4, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('suspicious-package', 'Suspicious Package / Bomb Threat', 5, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('utilities',          'Utilities Failure',              6, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('weather',            'Extreme Weather',                7, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf')
on conflict (id) do update set
  name       = excluded.name,
  sort_order = excluded.sort_order,
  source_url = excluded.source_url;

-- ---------------------------------------------------------------------------
-- Guidance steps
-- ---------------------------------------------------------------------------
insert into public.guidance_steps (emergency_type_id, section, step_order, title, body) values
  -- Fire
  ('fire', null, 1, 'Remember R.A.C.E.',  'R.A.C.E. if you detect smoke or fire: Rescue, Alert, Confine, Extinguish.'),
  ('fire', null, 2, 'Rescue',             'Rescue people from scene of fire.'),
  ('fire', null, 3, 'Alert',              'Alert other staff, call 911, then call BU Public Safety (BUPD) to report location and details.'),
  ('fire', null, 4, 'Confine',            'Confine by closing doors and windows.'),
  ('fire', null, 5, 'Extinguish',         'Extinguish only if safe or to escape a large fire. Evacuate building.'),
  ('fire', null, 6, 'Go to rally point',  'Report to department rally point.'),
  ('fire', null, 7, 'Avoid elevators',    'Do NOT use elevators.'),
  ('fire', null, 8, 'Special assistance', 'For special assistance, evacuate to nearest stairwell and notify emergency responders.'),

  -- Medical Emergencies
  ('medical', null, 1, 'Call for help',               'Call BU Public Safety (BUPD) for medical assistance.'),
  ('medical', null, 2, 'Find a defibrillator (AED)',  'Tap "Find an AED" to see defibrillator locations by campus and building.'),
  ('medical', null, 3, 'Minor injuries: students',    'Students: go to Student Health Services.'),
  ('medical', null, 4, 'Minor injuries: employees',   'Employees: go to the Occupational Health Center, and report the injury to Conduent.'),
  ('medical', null, 5, 'Lab injuries and exposures',  'Report lab-related injuries/exposures by calling ROHP.'),

  -- Hazardous Materials / Spill
  ('hazardous-spill', null, 1, 'Notify and isolate', 'Notify personnel and isolate the area.'),
  ('hazardous-spill', null, 2, 'Contain',            'Contain the spill if safe to do so.'),
  ('hazardous-spill', null, 3, 'Protect drains',     'Protect nearby drains.'),
  ('hazardous-spill', null, 4, 'Report the spill',   'Call Facilities to report the spill.'),
  ('hazardous-spill', null, 5, 'Do not clean up',    'Do not attempt to clean unknown chemicals, large spills, highly hazardous spills, or any spill that could result in adverse exposure.'),

  -- step_order is the order across the whole emergency type (it must be unique per type). The app restarts
  -- the step number it shows at each section, so these display as Workplace Violence 1-4, Active Shooter 1-3.

  -- Violence
  ('violence', 'Workplace Violence',                1, 'Secure',              'Secure your area.'),
  ('violence', 'Workplace Violence',                2, 'Alert',               'Alert by calling BU Public Safety (BUPD).'),
  ('violence', 'Workplace Violence',                3, 'Follow',              'Follow directions of emergency responders.'),
  ('violence', 'Workplace Violence',                4, 'Exit',                'Exit when directed.'),
  ('violence', 'Active Shooter: Run, Hide, Fight',  5, 'Run',                 'Escape if possible.'),
  ('violence', 'Active Shooter: Run, Hide, Fight',  6, 'Hide',                'Find place out of sight, lock door, barricade entrance, silence phones.'),
  ('violence', 'Active Shooter: Run, Hide, Fight',  7, 'Fight (last resort)', 'Act aggressively, do not hesitate.'),

  -- Suspicious Package / Bomb Threat
  ('suspicious-package', 'Suspicious Package',     1,  'Do not touch',             'Do not touch or disturb object.'),
  ('suspicious-package', 'Suspicious Package',     2,  'Call BUPD',                'Call BU Public Safety (BUPD). Provide as much information as possible.'),
  ('suspicious-package', 'Suspicious Package',     3,  'Prepare to evacuate',      'Prepare to evacuate.'),
  ('suspicious-package', 'Emailed Bomb Threat',    4,  'Keep the message open',    'Leave the message open on your device and call BU Public Safety (BUPD).'),
  ('suspicious-package', 'Emailed Bomb Threat',    5,  'Save the message',         'Print, screenshot, or copy the message and subject line. Note the date and time.'),
  ('suspicious-package', 'Telephoned Bomb Threat', 6,  'Do not hang up',           'Remain calm and DO NOT HANG UP.'),
  ('suspicious-package', 'Telephoned Bomb Threat', 7,  'Record the conversation',  'Record the conversation.'),
  ('suspicious-package', 'Telephoned Bomb Threat', 8,  'Signal other staff',       'Signal other staff to listen and have them call BU Public Safety (BUPD).'),
  ('suspicious-package', 'Telephoned Bomb Threat', 9,  'Write down details',       'Write down the phone number. Record exact wording of the threat.'),
  ('suspicious-package', 'Telephoned Bomb Threat', 10, 'Gather information',       'Keep caller on the line and gather as much information as possible.'),
  ('suspicious-package', 'Telephoned Bomb Threat', 11, 'Complete the checklist',   'Fill out Bomb Threat Checklist ASAP.'),
  ('suspicious-package', 'Telephoned Bomb Threat', 12, 'Be available',             'Be available for interviews with the building''s emergency response team and law enforcement.'),

  -- Utilities Failure
  ('utilities', null, 1, 'Report the failure', 'Call Facilities to alert of utilities failure.'),
  ('utilities', null, 2, 'Elevator',           'If trapped, call Facilities from telephone.'),
  ('utilities', null, 3, 'Electric',           'Plug essential equipment into red power outlets; unplug all non-essential equipment.'),
  ('utilities', null, 4, 'Water',              'Call Facilities. Alternative water sources will be provided as necessary.'),

  -- Extreme Weather
  ('weather', null, 1, 'Emergency Response Plan',  'Any weather-related event that may affect normal university operations may activate the BU Emergency Response Plan.'),
  ('weather', null, 2, 'Stay informed',            'Check bu.edu, BU Today, BU Alert for information.'),
  ('weather', null, 3, 'Talk to your supervisor',  'Speak to your supervisor about departmental coverage.')
on conflict (emergency_type_id, step_order) do update set
  section = excluded.section,
  title   = excluded.title,
  body    = excluded.body;

-- ---------------------------------------------------------------------------
-- Contacts (CRC = Charles River Campus, MED = Medical Campus)
-- ---------------------------------------------------------------------------
insert into public.contacts (id, name, description, phone, address, campus, sort_order, source_url) values
  ('911',                 'Emergency (911)',                      'Fire. After calling 911, also call BU Public Safety (BUPD).', '911', null, 'ALL', 1, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('bupd-crc',            'BU Public Safety (BUPD)',              'Public safety and medical incidents',                       '+16173532121', null, 'CRC', 2, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('bupd-med',            'BU Public Safety (BUPD)',              'Public safety and medical incidents',                       '+16173584444', null, 'MED', 3, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('facilities-crc',      'Facilities',                           'Facilities events and hazardous material spills',           '+16173532105', null, 'CRC', 4, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('facilities-med',      'Facilities',                           'Facilities events and hazardous material spills',           '+16173584144', null, 'MED', 5, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('rohp',                'ROHP',                                 'Exposures and lab-related incidents',                       '+16173587647', null, 'ALL', 6, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('student-health',      'Student Health Services',              'Minor injuries (students)',                                 '+16173533575', '881 Commonwealth Ave.', 'CRC', 7, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('occupational-health', 'Occupational Health Center',           'Minor injuries (employees)',                                '+16173536630', '930 Commonwealth Ave., #1200', 'CRC', 8, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf'),
  ('employee-injury',     'Employee Injury Reporting (Conduent)', 'Report employee injuries',                                  '+18339512415', null, 'ALL', 9, 'https://www.bu.edu/ehs/files/2020/04/EHS-emergency-instructions-final.pdf')
on conflict (id) do update set
  name        = excluded.name,
  description = excluded.description,
  phone       = excluded.phone,
  address     = excluded.address,
  campus      = excluded.campus,
  sort_order  = excluded.sort_order,
  source_url  = excluded.source_url;

-- ---------------------------------------------------------------------------
-- Contact links
-- ---------------------------------------------------------------------------
-- Steps that open another screen of the app.
update public.guidance_steps set link = null where link is not null;
update public.guidance_steps set link = '/aeds' where emergency_type_id = 'medical' and step_order = 2;

-- Contacts shown by "Call for Help" on each emergency's screen, following the numbered contacts the source
-- sheet refers to in each section. Emergencies with no contacts here (Extreme Weather) show every contact.
delete from public.emergency_contacts;
insert into public.emergency_contacts (emergency_type_id, contact_id) values
  ('fire',               '911'),
  ('fire',               'bupd-crc'),
  ('fire',               'bupd-med'),
  ('medical',            'bupd-crc'),
  ('medical',            'bupd-med'),
  ('medical',            'student-health'),
  ('medical',            'occupational-health'),
  ('medical',            'employee-injury'),
  ('medical',            'rohp'),
  ('hazardous-spill',    'facilities-crc'),
  ('hazardous-spill',    'facilities-med'),
  ('hazardous-spill',    'rohp'),
  ('violence',           'bupd-crc'),
  ('violence',           'bupd-med'),
  ('suspicious-package', 'bupd-crc'),
  ('suspicious-package', 'bupd-med'),
  ('utilities',          'facilities-crc'),
  ('utilities',          'facilities-med');

-- Call buttons inside the steps that tell the user to call someone. Campus-specific numbers (BUPD,
-- Facilities) are listed for both campuses; the app shows the one for the user's campus.
delete from public.guidance_step_contacts;
insert into public.guidance_step_contacts (emergency_type_id, step_order, contact_id, sort_order) values
  ('fire',               3, '911',                 1),
  ('fire',               3, 'bupd-crc',            2),
  ('fire',               3, 'bupd-med',            3),
  ('medical',            1, 'bupd-crc',            1),
  ('medical',            1, 'bupd-med',            2),
  ('medical',            3, 'student-health',      1),
  ('medical',            4, 'occupational-health', 1),
  ('medical',            4, 'employee-injury',     2),
  ('medical',            5, 'rohp',                1),
  ('hazardous-spill',    4, 'facilities-crc',      1),
  ('hazardous-spill',    4, 'facilities-med',      2),
  ('violence',           2, 'bupd-crc',            1),
  ('violence',           2, 'bupd-med',            2),
  ('suspicious-package', 2, 'bupd-crc',            1),
  ('suspicious-package', 2, 'bupd-med',            2),
  ('suspicious-package', 4, 'bupd-crc',            1),
  ('suspicious-package', 4, 'bupd-med',            2),
  ('suspicious-package', 8, 'bupd-crc',            1),
  ('suspicious-package', 8, 'bupd-med',            2),
  ('utilities',          1, 'facilities-crc',      1),
  ('utilities',          1, 'facilities-med',      2),
  ('utilities',          2, 'facilities-crc',      1),
  ('utilities',          2, 'facilities-med',      2),
  ('utilities',          4, 'facilities-crc',      1),
  ('utilities',          4, 'facilities-med',      2);

commit;
