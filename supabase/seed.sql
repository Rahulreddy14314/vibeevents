-- CrewPass Seed Data
-- Run after 0001_init.sql in Supabase SQL Editor or via `supabase db reset`
-- Demo passwords (change immediately in production!):
--   Admins: CrewPassAdmin!2026
--   Volunteers: Volunteer!2026

DO $$
DECLARE
  v_admin1 UUID := '10000000-0000-4000-8000-000000000001';
  v_admin2 UUID := '10000000-0000-4000-8000-000000000002';

  v_vol01 UUID := '20000000-0000-4000-8000-000000000001';
  v_vol02 UUID := '20000000-0000-4000-8000-000000000002';
  v_vol03 UUID := '20000000-0000-4000-8000-000000000003';
  v_vol04 UUID := '20000000-0000-4000-8000-000000000004';
  v_vol05 UUID := '20000000-0000-4000-8000-000000000005';
  v_vol06 UUID := '20000000-0000-4000-8000-000000000006';
  v_vol07 UUID := '20000000-0000-4000-8000-000000000007';
  v_vol08 UUID := '20000000-0000-4000-8000-000000000008';
  v_vol09 UUID := '20000000-0000-4000-8000-000000000009';
  v_vol10 UUID := '20000000-0000-4000-8000-000000000010';
  v_vol11 UUID := '20000000-0000-4000-8000-000000000011';
  v_vol12 UUID := '20000000-0000-4000-8000-000000000012';

  v_ev_sunidhi UUID := '30000000-0000-4000-8000-000000000001';
  v_ev_comiccon UUID := '30000000-0000-4000-8000-000000000002';
  v_ev_indie UUID := '30000000-0000-4000-8000-000000000003';
  v_ev_cosplay UUID := '30000000-0000-4000-8000-000000000004';

  v_d_sunidhi_1 UUID := '40000000-0000-4000-8000-000000000001';
  v_d_cc_1 UUID := '40000000-0000-4000-8000-000000000002';
  v_d_cc_2 UUID := '40000000-0000-4000-8000-000000000003';
  v_d_cc_3 UUID := '40000000-0000-4000-8000-000000000004';
  v_d_indie_1 UUID := '40000000-0000-4000-8000-000000000005';
  v_d_cosplay_1 UUID := '40000000-0000-4000-8000-000000000006';
  v_d_cosplay_2 UUID := '40000000-0000-4000-8000-000000000007';

  -- Event roles
  v_r_s_reg UUID := '50000000-0000-4000-8000-000000000001';
  v_r_s_crowd UUID := '50000000-0000-4000-8000-000000000002';
  v_r_s_back UUID := '50000000-0000-4000-8000-000000000003';
  v_r_s_hosp UUID := '50000000-0000-4000-8000-000000000004';
  v_r_s_media UUID := '50000000-0000-4000-8000-000000000005';

  v_r_cc_tick UUID := '50000000-0000-4000-8000-000000000006';
  v_r_cc_cosplay UUID := '50000000-0000-4000-8000-000000000007';
  v_r_cc_crowd UUID := '50000000-0000-4000-8000-000000000008';
  v_r_cc_artist UUID := '50000000-0000-4000-8000-000000000009';
  v_r_cc_media UUID := '50000000-0000-4000-8000-000000000010';

  v_r_in_reg UUID := '50000000-0000-4000-8000-000000000011';
  v_r_in_stage UUID := '50000000-0000-4000-8000-000000000012';
  v_r_in_hosp UUID := '50000000-0000-4000-8000-000000000013';
  v_r_in_media UUID := '50000000-0000-4000-8000-000000000014';

  v_r_cp_cosplay UUID := '50000000-0000-4000-8000-000000000015';
  v_r_cp_reg UUID := '50000000-0000-4000-8000-000000000016';
  v_r_cp_stage UUID := '50000000-0000-4000-8000-000000000017';
  v_r_cp_media UUID := '50000000-0000-4000-8000-000000000018';

  v_admin_pw TEXT := crypt('CrewPassAdmin!2026', gen_salt('bf'));
  v_vol_pw TEXT := crypt('Volunteer!2026', gen_salt('bf'));

  v_app01 UUID := '60000000-0000-4000-8000-000000000001';
  v_app02 UUID := '60000000-0000-4000-8000-000000000002';
  v_app03 UUID := '60000000-0000-4000-8000-000000000003';
  v_app04 UUID := '60000000-0000-4000-8000-000000000004';
  v_app05 UUID := '60000000-0000-4000-8000-000000000005';
  v_app06 UUID := '60000000-0000-4000-8000-000000000006';
  v_app07 UUID := '60000000-0000-4000-8000-000000000007';
  v_app08 UUID := '60000000-0000-4000-8000-000000000008';
  v_app09 UUID := '60000000-0000-4000-8000-000000000009';
  v_app10 UUID := '60000000-0000-4000-8000-000000000010';
  v_app11 UUID := '60000000-0000-4000-8000-000000000011';
  v_app12 UUID := '60000000-0000-4000-8000-000000000012';
BEGIN
  -- 1. Seed Admin Users into auth.users
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token
  ) VALUES
    (
      v_admin1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'arjun.organiser@crewpass.example', v_admin_pw, now(),
      '{"provider":"email","providers":["email"],"role":"admin"}'::jsonb,
      '{"full_name":"Arjun Mehta","phone":"+91 98490 11001"}'::jsonb,
      now(), now(), '', ''
    ),
    (
      v_admin2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'zoya.ops@crewpass.example', v_admin_pw, now(),
      '{"provider":"email","providers":["email"],"role":"admin"}'::jsonb,
      '{"full_name":"Zoya Khan","phone":"+91 98490 11002"}'::jsonb,
      now(), now(), '', ''
    )
  ON CONFLICT (id) DO NOTHING;

  -- Ensure admin role in profiles
  UPDATE public.profiles SET role = 'admin' WHERE id IN (v_admin1, v_admin2);

  -- 2. Seed 12 Volunteer Users into auth.users
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token
  ) VALUES
    (v_vol01, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ananya.rao@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Ananya Rao","phone":"+91 90001 20001"}'::jsonb, now(), now(), '', ''),
    (v_vol02, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rohan.verma@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Rohan Verma","phone":"+91 90001 20002"}'::jsonb, now(), now(), '', ''),
    (v_vol03, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'meera.iyer@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Meera Iyer","phone":"+91 90001 20003"}'::jsonb, now(), now(), '', ''),
    (v_vol04, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'kabir.sharma@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Kabir Sharma","phone":"+91 90001 20004"}'::jsonb, now(), now(), '', ''),
    (v_vol05, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'diya.nair@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Diya Nair","phone":"+91 90001 20005"}'::jsonb, now(), now(), '', ''),
    (v_vol06, '00000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', 'vikram.das@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Vikram Das","phone":"+91 90001 20006"}'::jsonb, now(), now(), '', ''),
    (v_vol07, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sana.qureshi@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Sana Qureshi","phone":"+91 90001 20007"}'::jsonb, now(), now(), '', ''),
    (v_vol08, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'aditya.kulkarni@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Aditya Kulkarni","phone":"+91 90001 20008"}'::jsonb, now(), now(), '', ''),
    (v_vol09, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'tara.bhatt@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Tara Bhatt","phone":"+91 90001 20009"}'::jsonb, now(), now(), '', ''),
    (v_vol10, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nikhil.reddy@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Nikhil Reddy","phone":"+91 90001 20010"}'::jsonb, now(), now(), '', ''),
    (v_vol11, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'isha.patel@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Isha Patel","phone":"+91 90001 20011"}'::jsonb, now(), now(), '', ''),
    (v_vol12, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'dev.malhotra@campus.example', v_vol_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Dev Malhotra","phone":"+91 90001 20012"}'::jsonb, now(), now(), '', '')
  ON CONFLICT (id) DO NOTHING;

  -- Seed auth.identities so email login works seamlessly
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  SELECT
    u.id,
    u.id,
    jsonb_build_object('sub', u.id::text, 'email', u.email),
    'email',
    u.id::text,
    now(), now(), now()
  FROM auth.users u
  WHERE u.id IN (
    v_admin1, v_admin2,
    v_vol01, v_vol02, v_vol03, v_vol04, v_vol05, v_vol06,
    v_vol07, v_vol08, v_vol09, v_vol10, v_vol11, v_vol12
  )
  ON CONFLICT DO NOTHING;

  -- 3. Seed 4 Events
  INSERT INTO public.events (
    id, slug, title, type, tagline, description, venue, city, venue_map_url, perks, accent_color, registration_deadline, status
  ) VALUES
    (
      v_ev_sunidhi,
      'sunidhi-chauhan-live',
      'Sunidhi Chauhan Live',
      'concert',
      '12,000 watts of pure arena adrenaline. Be the crew behind the roar.',
      'One electric arena night featuring live pyrotechnics, VIP artist hospitality, and high-energy crowd waves. Student crew members run artist green-room logistics, VIP wrist-banding, stage barricade operations, and live backstage reels.',
      'Gachibowli Outdoor Stadium',
      'Hyderabad',
      'https://maps.google.com/?q=Gachibowli+Stadium+Hyderabad',
      ARRAY['Official All-Access Crew Tee', 'Backstage Meal & Hydration Passes', 'Verified Organiser Certificate', 'Soundcheck Viewing Access'],
      '#FF2E93',
      now() + interval '18 days',
      'open'
    ),
    (
      v_ev_comiccon,
      'hyderabad-comic-con',
      'Hyderabad Comic Con',
      'comic_con',
      'Three days of cosplay championships, creator alleys, and geek chaos.',
      'India''s loudest pop-culture weekend returns with 35,000+ attendees, international comic artists, gaming arenas, and the Championship of Cosplay. Crew volunteers power cosplay repair bays, Artist Alley hospitality, ticketing lanes, and main-stage crowd flow.',
      'HITEX Exhibition Centre',
      'Hyderabad',
      'https://maps.google.com/?q=HITEX+Exhibition+Centre+Hyderabad',
      ARRAY['3-Day All-Zone Crew Badge', 'Limited Edition Crew Merch Pack', 'Meals + Red Bull Zone Access', 'Signed Letter of Recommendation'],
      '#FFE600',
      now() + interval '26 days',
      'open'
    ),
    (
      v_ev_indie,
      'neon-static-indie-night',
      'Neon Static: Indie Music Night',
      'concert',
      'Four breakthrough indie acts under rooftop laser rigs.',
      'An intimate open-air amphitheatre showcase headlined by touring campus and indie synth-rock bands. Ideal for first-time volunteers looking to get hands-on with soundstage turnaround, wristband scanning, and artist merch booths.',
      'Boulder Hills Amphitheatre',
      'Hyderabad',
      'https://maps.google.com/?q=Boulder+Hills+Hyderabad',
      ARRAY['Crew Tee & Neon Lanyard', 'Dinner & Coffee Bar', 'Indie Merch Voucher', 'Volunteer Credit Certificate'],
      '#00F0FF',
      now() + interval '12 days',
      'open'
    ),
    (
      v_ev_cosplay,
      'campus-cosplay-masquerade',
      'Campus Cosplay Masquerade',
      'comic_con',
      'Foam armor, anime runway duels, and midnight retro arcades.',
      'A two-day student-run fandom fest celebrating prop-makers, anime voice trivia, and high-craft masquerade walk-ons. Volunteers coordinate green-room judging queues, prop check-in, and photo-zone lighting.',
      'IIIT Campus Arena',
      'Hyderabad',
      'https://maps.google.com/?q=IIIT+Hyderabad',
      ARRAY['Collector Enamel Crew Pin', 'Free Workshop Entry', 'Meals & Energy Snacks', 'Community Service Hours Certificate'],
      '#A855F7',
      now() + interval '34 days',
      'open'
    )
  ON CONFLICT (id) DO NOTHING;

  -- 4. Seed Event Days
  INSERT INTO public.event_days (id, event_id, day_date, label, start_time, end_time, call_time) VALUES
    (v_d_sunidhi_1, v_ev_sunidhi, (current_date + 21), 'Show Night', '16:00', '23:00', '13:30'),
    (v_d_cc_1, v_ev_comiccon, (current_date + 29), 'Day 1 • Preview & Creators', '10:00', '20:00', '08:00'),
    (v_d_cc_2, v_ev_comiccon, (current_date + 30), 'Day 2 • Cosplay Qualifiers', '10:00', '20:30', '08:00'),
    (v_d_cc_3, v_ev_comiccon, (current_date + 31), 'Day 3 • Grand Finale', '10:00', '21:00', '08:30'),
    (v_d_indie_1, v_ev_indie, (current_date + 15), 'Rooftop Session', '17:00', '23:30', '14:30'),
    (v_d_cosplay_1, v_ev_cosplay, (current_date + 37), 'Day 1 • Prop Expo & Preliminaries', '11:00', '19:30', '09:00'),
    (v_d_cosplay_2, v_ev_cosplay, (current_date + 38), 'Day 2 • Masquerade Finals', '11:00', '21:00', '09:00')
  ON CONFLICT (id) DO NOTHING;

  -- 5. Seed Event Roles
  INSERT INTO public.event_roles (id, event_id, name, description, slots_total) VALUES
    -- Sunidhi Chauhan Live
    (v_r_s_reg, v_ev_sunidhi, 'Registration Desk', 'Check in VIP & general gates, issue NFC wristbands, and handle rapid box-office escalations.', 14),
    (v_r_s_crowd, v_ev_sunidhi, 'Crowd Management', 'Coordinate fan pit queues, barricade safety lanes, and post-show egress.', 22),
    (v_r_s_back, v_ev_sunidhi, 'Backstage', 'Manage stage-wing runners, cue artist transitions, and protect production zones.', 8),
    (v_r_s_hosp, v_ev_sunidhi, 'Hospitality', 'Care for touring crew, green-room riders, and VIP lounge service.', 10),
    (v_r_s_media, v_ev_sunidhi, 'Social Media', 'Capture vertical backstage reels, crowd reactions, and live story takeovers.', 6),

    -- Hyderabad Comic Con
    (v_r_cc_tick, v_ev_comiccon, 'Ticketing', 'High-speed QR pass scanning, badge kitting, and gate flow.', 18),
    (v_r_cc_cosplay, v_ev_comiccon, 'Cosplay Desk', 'Run prop weapon checks, repair station glue/tape support, and contest marshalling.', 14),
    (v_r_cc_crowd, v_ev_comiccon, 'Crowd Management', 'Main stage hall turnovers, autograph line pacing, and photo-op queues.', 24),
    (v_r_cc_artist, v_ev_comiccon, 'Hospitality', 'Support Artist Alley creators, comic guests, and panel moderators.', 12),
    (v_r_cc_media, v_ev_comiccon, 'Social Media', 'Reel shoots with cosplayers, exhibitor highlights, and live floor updates.', 8),

    -- Neon Static Indie Night
    (v_r_in_reg, v_ev_indie, 'Registration Desk', 'Gate QR scan, ID verification, and merch token handouts.', 10),
    (v_r_in_stage, v_ev_indie, 'Backstage', 'Assist band gear load-in, stage tech cues, and monitor green rooms.', 8),
    (v_r_in_hosp, v_ev_indie, 'Hospitality', 'Artist lounge hosting and acoustic warmup coordination.', 6),
    (v_r_in_media, v_ev_indie, 'Social Media', 'Concert photography and same-night highlight cutdowns.', 5),

    -- Campus Cosplay Masquerade
    (v_r_cp_cosplay, v_ev_cosplay, 'Cosplay Desk', 'Backstage armor fixes, judging sheet tracking, and runway cueing.', 12),
    (v_r_cp_reg, v_ev_cosplay, 'Registration Desk', 'Contestant check-in, audio-track verification, and audience wrist-banding.', 10),
    (v_r_cp_stage, v_ev_cosplay, 'Backstage', 'Stage lighting cues, fog transitions, and prop staging.', 8),
    (v_r_cp_media, v_ev_cosplay, 'Social Media', 'Portrait booth coordination and masquerade livestream snippets.', 6)
  ON CONFLICT (id) DO NOTHING;

  -- 6. Seed 12 Applications in Mixed Statuses
  INSERT INTO public.applications (
    id, event_id, user_id, status, assigned_role_id,
    full_name, email, phone, whatsapp, dob, gender,
    college, course, year_of_study, roll_no, city,
    emergency_name, emergency_phone, emergency_relation,
    tshirt_size, dietary, medical_notes, prior_experience, why_volunteer,
    skills, preferred_role_ids, govt_id_url, college_id_url,
    terms_accepted, acknowledgement_accepted, e_signature,
    accepted_at, admin_notes, admin_message, reviewed_by, reviewed_at, created_at
  ) VALUES
    (
      v_app01, v_ev_sunidhi, v_vol01, 'accepted', v_r_s_back,
      'Ananya Rao', 'ananya.rao@campus.example', '+91 90001 20001', '+91 90001 20001', '2005-03-14', 'Female',
      'IIIT Hyderabad', 'B.Tech CSE', '3rd Year', '2023101042', 'Hyderabad',
      'Suresh Rao', '+91 98480 30001', 'Father',
      'M', 'Vegetarian', '', 'Stage lead for Felicity cultural night (8,000 attendees).',
      'I thrive in high-pressure backstage environments and love coordinating live artist cues.',
      ARRAY['Stage Management', 'First Aid', 'Hindi / Telugu'],
      ARRAY[v_r_s_back, v_r_s_hosp, v_r_s_reg],
      'seed/vol01-govt-id.pdf', 'seed/vol01-college-id.png',
      true, true, 'Ananya Rao',
      now() - interval '2 days', 'Strong stage lead references.', 'Welcome backstage! Report at Gate 3.', v_admin1, now() - interval '2 days', now() - interval '5 days'
    ),
    (
      v_app02, v_ev_comiccon, v_vol02, 'accepted', v_r_cc_cosplay,
      'Rohan Verma', 'rohan.verma@campus.example', '+91 90001 20002', '+91 90001 20002', '2004-11-02', 'Male',
      'BITS Pilani Hyderabad', 'B.E. Mechanical', '4th Year', '2022A4PS0198H', 'Hyderabad',
      'Kavita Verma', '+91 98480 30002', 'Mother',
      'L', 'None', '', 'Built EVA foam cosplay props and volunteered at Pearl fest.',
      'Cosplay prop repair is my exact wheelhouse—I always carry hot glue and contact cement.',
      ARRAY['Cosplay Repair', 'Crowd Control', 'Photography'],
      ARRAY[v_r_cc_cosplay, v_r_cc_crowd, v_r_cc_tick],
      'seed/vol02-govt-id.pdf', 'seed/vol02-college-id.png',
      true, true, 'Rohan Verma',
      now() - interval '1 day', 'Prop builder experience is huge for Day 2.', 'See you at the Cosplay Repair Bay!', v_admin1, now() - interval '1 day', now() - interval '4 days'
    ),
    (
      v_app03, v_ev_sunidhi, v_vol03, 'pending', NULL,
      'Meera Iyer', 'meera.iyer@campus.example', '+91 90001 20003', '+91 90001 20003', '2006-01-22', 'Female',
      'Vasavi College of Engineering', 'B.E. ECE', '2nd Year', '1602-23-735-018', 'Hyderabad',
      'Ramesh Iyer', '+91 98480 30003', 'Father',
      'S', 'Vegetarian', '', 'Anchored college annual music night.',
      'Excited to manage VIP registration lanes and greet guests.',
      ARRAY['Guest Relations', 'Public Speaking', 'Ticketing'],
      ARRAY[v_r_s_reg, v_r_s_hosp],
      'seed/vol03-govt-id.pdf', 'seed/vol03-college-id.png',
      true, true, 'Meera Iyer',
      NULL, '', '', NULL, NULL, now() - interval '3 days'
    ),
    (
      v_app04, v_ev_comiccon, v_vol04, 'pending', NULL,
      'Kabir Sharma', 'kabir.sharma@campus.example', '+91 90001 20004', '+91 90001 20004', '2005-07-08', 'Male',
      'CBIT Hyderabad', 'B.E. IT', '3rd Year', '160122737091', 'Hyderabad',
      'Neeta Sharma', '+91 98480 30004', 'Mother',
      'XL', 'None', '', 'Shot reels for campus gaming tournament.',
      'Want to cover the cosplay arena and comic creator interviews.',
      ARRAY['Reels & Editing', 'Photography', 'Livestreaming'],
      ARRAY[v_r_cc_media, v_r_cc_artist],
      'seed/vol04-govt-id.pdf', 'seed/vol04-college-id.png',
      true, true, 'Kabir Sharma',
      NULL, '', '', NULL, NULL, now() - interval '2 days'
    ),
    (
      v_app05, v_ev_indie, v_vol05, 'accepted', v_r_in_media,
      'Diya Nair', 'diya.nair@campus.example', '+91 90001 20005', '+91 90001 20005', '2005-09-19', 'Female',
      'St. Francis College', 'B.A. Mass Comm', '3rd Year', 'SF23MC044', 'Hyderabad',
      'Sunil Nair', '+91 98480 30005', 'Father',
      'M', 'Vegan', '', 'Media coordinator for college indie showcase.',
      'I shoot concert photography and can edit vertical recaps overnight.',
      ARRAY['Photography', 'Reels & Editing', 'Social Media'],
      ARRAY[v_r_in_media, v_r_in_hosp],
      'seed/vol05-govt-id.pdf', 'seed/vol05-college-id.png',
      true, true, 'Diya Nair',
      now() - interval '12 hours', 'Awesome concert portfolio.', 'Bring your camera pass at Gate B.', v_admin2, now() - interval '12 hours', now() - interval '4 days'
    ),
    (
      v_app06, v_ev_sunidhi, v_vol06, 'waitlisted', NULL,
      'Vikram Das', 'vikram.das@campus.example', '+91 90001 20006', '+91 90001 20006', '2004-05-27', 'Male',
      'Osmania University', 'B.Com Honours', '4th Year', 'OU22BC112', 'Hyderabad',
      'Alok Das', '+91 98480 30006', 'Brother',
      'L', 'None', '', 'Volunteered at marathon hydration booths.',
      'Ready for crowd queue marshalling and stadium gates.',
      ARRAY['Crowd Control', 'Logistics'],
      ARRAY[v_r_s_crowd, v_r_s_reg],
      'seed/vol06-govt-id.pdf', 'seed/vol06-college-id.png',
      true, true, 'Vikram Das',
      NULL, 'Waitlisted pending Gate 4 capacity check.', 'You are on our priority standby list!', v_admin1, now() - interval '1 day', now() - interval '6 days'
    ),
    (
      v_app07, v_ev_comiccon, v_vol07, 'accepted', v_r_cc_artist,
      'Sana Qureshi', 'sana.qureshi@campus.example', '+91 90001 20007', '+91 90001 20007', '2005-12-03', 'Female',
      'NIFT Hyderabad', 'B.Des Fashion Comm', '3rd Year', 'NF23FC019', 'Hyderabad',
      'Farhan Qureshi', '+91 98480 30007', 'Father',
      'S', 'Halal', '', 'Curated design exhibition and artist hospitality.',
      'Love supporting indie comic illustrators and keeping Artist Alley running smoothly.',
      ARRAY['Guest Relations', 'Design', 'Multilingual'],
      ARRAY[v_r_cc_artist, v_r_cc_cosplay],
      'seed/vol07-govt-id.pdf', 'seed/vol07-college-id.png',
      true, true, 'Sana Qureshi',
      now() - interval '3 days', 'Great design background.', 'Assigned to Artist Alley Wing A.', v_admin2, now() - interval '3 days', now() - interval '6 days'
    ),
    (
      v_app08, v_ev_cosplay, v_vol08, 'pending', NULL,
      'Aditya Kulkarni', 'aditya.kulkarni@campus.example', '+91 90001 20008', '+91 90001 20008', '2006-04-11', 'Male',
      'Mahindra University', 'B.Tech AI', '2nd Year', 'MU24AI061', 'Hyderabad',
      'Prakash Kulkarni', '+91 98480 30008', 'Father',
      'M', 'Vegetarian', '', 'Helped run college anime club quiz night.',
      'Want to help manage audio cue sheets for masquerade contestants.',
      ARRAY['Stage Management', 'Audio/AV'],
      ARRAY[v_r_cp_stage, v_r_cp_reg],
      'seed/vol08-govt-id.pdf', 'seed/vol08-college-id.png',
      true, true, 'Aditya Kulkarni',
      NULL, '', '', NULL, NULL, now() - interval '1 day'
    ),
    (
      v_app09, v_ev_sunidhi, v_vol09, 'rejected', NULL,
      'Tara Bhatt', 'tara.bhatt@campus.example', '+91 90001 20009', '+91 90001 20009', '2006-08-30', 'Female',
      'Loyola Academy', 'BBA', '1st Year', 'LA25BB088', 'Secunderabad',
      'Meena Bhatt', '+91 98480 30009', 'Mother',
      'S', 'None', '', 'First event application.',
      'Big fan of live concerts and want to learn hospitality.',
      ARRAY['Guest Relations'],
      ARRAY[v_r_s_hosp],
      'seed/vol09-govt-id.pdf', 'seed/vol09-college-id.png',
      true, true, 'Tara Bhatt',
      NULL, 'Backstage/hospitality slots full for 1st-year cohort.', 'Slots filled fast this round—apply for Neon Static Indie Night!', v_admin1, now() - interval '2 days', now() - interval '5 days'
    ),
    (
      v_app10, v_ev_indie, v_vol10, 'pending', NULL,
      'Nikhil Reddy', 'nikhil.reddy@campus.example', '+91 90001 20010', '+91 90001 20010', '2004-10-16', 'Male',
      'VNR VJIET', 'B.Tech CSE', '4th Year', '22071A0544', 'Hyderabad',
      'Venkat Reddy', '+91 98480 30010', 'Father',
      'L', 'None', 'Mild pollen allergy', 'Managed ticketing desk for Converge fest.',
      'Can handle rapid QR scanning and troubleshooting gate check-ins.',
      ARRAY['Ticketing', 'Troubleshooting'],
      ARRAY[v_r_in_reg, v_r_in_stage],
      'seed/vol10-govt-id.pdf', 'seed/vol10-college-id.png',
      true, true, 'Nikhil Reddy',
      NULL, '', '', NULL, NULL, now() - interval '18 hours'
    ),
    (
      v_app11, v_ev_comiccon, v_vol11, 'withdrawn', NULL,
      'Isha Patel', 'isha.patel@campus.example', '+91 90001 20011', '+91 90001 20011', '2005-02-24', 'Female',
      'NMIMS Hyderabad', 'MBA Tech', '3rd Year', 'NM23MT032', 'Hyderabad',
      'Rajesh Patel', '+91 98480 30011', 'Father',
      'M', 'Jain', '', 'Hospitality volunteer at TEDx.',
      'Excited for Comic Con artist coordination.',
      ARRAY['Guest Relations', 'Ticketing'],
      ARRAY[v_r_cc_tick, v_r_cc_artist],
      'seed/vol11-govt-id.pdf', 'seed/vol11-college-id.png',
      true, true, 'Isha Patel',
      NULL, 'Withdrawn due to semester exam clash.', '', NULL, NULL, now() - interval '4 days'
    ),
    (
      v_app12, v_ev_cosplay, v_vol12, 'accepted', v_r_cp_cosplay,
      'Dev Malhotra', 'dev.malhotra@campus.example', '+91 90001 20012', '+91 90001 20012', '2005-06-12', 'Male',
      'IIT Hyderabad', 'B.Tech Design', '3rd Year', 'BD23DES015', 'Hyderabad',
      'Sanjay Malhotra', '+91 98480 30012', 'Father',
      'L', 'None', '', '3D-printed prop builds and stage lighting design.',
      'Ready to run the cosplay check-in & backstage armor repair corner.',
      ARRAY['Cosplay Repair', 'Stage Management', 'Photography'],
      ARRAY[v_r_cp_cosplay, v_r_cp_stage],
      'seed/vol12-govt-id.pdf', 'seed/vol12-college-id.png',
      true, true, 'Dev Malhotra',
      now() - interval '8 hours', 'Strong prop & fabrication background.', 'Welcome to the Masquerade crew!', v_admin2, now() - interval '8 hours', now() - interval '3 days'
    )
  ON CONFLICT (id) DO NOTHING;

  -- 7. Seed Application Days
  INSERT INTO public.application_days (application_id, event_day_id, status) VALUES
    (v_app01, v_d_sunidhi_1, 'confirmed'),
    (v_app02, v_d_cc_1, 'confirmed'),
    (v_app02, v_d_cc_2, 'confirmed'),
    (v_app02, v_d_cc_3, 'available'),
    (v_app03, v_d_sunidhi_1, 'available'),
    (v_app04, v_d_cc_1, 'available'),
    (v_app04, v_d_cc_2, 'available'),
    (v_app05, v_d_indie_1, 'confirmed'),
    (v_app06, v_d_sunidhi_1, 'available'),
    (v_app07, v_d_cc_1, 'confirmed'),
    (v_app07, v_d_cc_2, 'confirmed'),
    (v_app07, v_d_cc_3, 'confirmed'),
    (v_app08, v_d_cosplay_1, 'available'),
    (v_app08, v_d_cosplay_2, 'available'),
    (v_app09, v_d_sunidhi_1, 'declined'),
    (v_app10, v_d_indie_1, 'available'),
    (v_app11, v_d_cc_2, 'available'),
    (v_app12, v_d_cosplay_1, 'confirmed'),
    (v_app12, v_d_cosplay_2, 'confirmed')
  ON CONFLICT DO NOTHING;

  -- 8. Seed sample attendance record
  INSERT INTO public.attendance (application_id, event_day_id, checked_in_at)
  VALUES (v_app01, v_d_sunidhi_1, now() - interval '1 hour')
  ON CONFLICT DO NOTHING;
END $$;
