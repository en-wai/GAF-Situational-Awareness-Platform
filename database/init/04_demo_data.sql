-- Simulated demo data: users, incidents, patrols, patrol waypoints, and
-- facilities. Everything in this file is FICTIONAL — names, incidents,
-- patrol callsigns, and facility details are invented for the demo/teaching
-- build and do not describe real people, units, or operations. Coordinates
-- are approximate points near real Ghanaian towns, used only to make the
-- map demo look plausible.
--
-- All demo accounts share one password (see SECURITY_NOTES.md for why this
-- is fine for a demo and not for anything else): "gaf-demo-2026"

-- ---------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------
INSERT INTO users (username, password_hash, full_name, role, unit, is_active) VALUES
    ('admin_demo', crypt('gaf-demo-2026', gen_salt('bf')), 'Efua Mensah',      'admin',      'GAF Headquarters',                    TRUE),
    ('j.owusu',    crypt('gaf-demo-2026', gen_salt('bf')), 'John Owusu',       'army_hq',    'GAF Headquarters - Operations',       TRUE),
    ('a.boateng',  crypt('gaf-demo-2026', gen_salt('bf')), 'Ama Boateng',      'brigade',    '2 Infantry Brigade, Kumasi',           TRUE),
    ('k.adjei',    crypt('gaf-demo-2026', gen_salt('bf')), 'Kwame Adjei',      'brigade',    'Northern Command Brigade, Tamale',     TRUE),
    ('s.appiah',   crypt('gaf-demo-2026', gen_salt('bf')), 'Sarah Appiah',     'battalion',  '5 Battalion, Sekondi',                 TRUE),
    ('m.issah',    crypt('gaf-demo-2026', gen_salt('bf')), 'Mohammed Issah',   'battalion',  '3 Battalion, Wa',                      TRUE),
    ('d.tetteh',   crypt('gaf-demo-2026', gen_salt('bf')), 'David Tetteh',     'observer',   'Regional Coordination Office, Accra',  TRUE),
    ('r.asante',   crypt('gaf-demo-2026', gen_salt('bf')), 'Rita Asante',      'observer',   'Regional Coordination Office, Ho',     FALSE);

-- ---------------------------------------------------------------------
-- Incidents (20, spread across all 16 regions, all types/priorities/
-- statuses represented at least once)
-- ---------------------------------------------------------------------
INSERT INTO incidents (
    incident_code, title, incident_type, priority, occurred_at, region_id,
    district, location, reporting_unit, narrative, status,
    verification_status, source_reliability, created_by
) VALUES
    ('INC-2026-0001', 'Suspicious checkpoint ambush near Kumasi-Ejisu road', 'ambush', 'high', '2026-01-14 08:20+00',
        (SELECT id FROM regions WHERE name = 'Ashanti'), 'Ejisu',
        ST_SetSRID(ST_MakePoint(-1.5800, 6.7000), 4326), '2 Infantry Brigade',
        'Patrol reported small-arms fire from roadside cover; no casualties, vehicle withdrew without incident.',
        'closed', 'verified', 'B', (SELECT id FROM users WHERE username = 'a.boateng')),

    ('INC-2026-0002', 'IED discovered along Tamale-Yendi highway', 'ied', 'critical', '2026-01-22 06:45+00',
        (SELECT id FROM regions WHERE name = 'Northern'), 'Yendi',
        ST_SetSRID(ST_MakePoint(-0.0093, 9.4427), 4326), 'Northern Command Brigade',
        'Device spotted by roadside vendor before detonation; EOD team dispatched and route closed.',
        'closed', 'verified', 'A', (SELECT id FROM users WHERE username = 'k.adjei')),

    ('INC-2026-0003', 'Reported piracy attempt near Takoradi harbour', 'piracy', 'medium', '2026-02-02 22:10+00',
        (SELECT id FROM regions WHERE name = 'Western'), 'Sekondi-Takoradi',
        ST_SetSRID(ST_MakePoint(-1.7554, 4.9000), 4326), '5 Battalion',
        'Fishing crew reported an approach by an unlit vessel; no boarding occurred, vessel departed westward.',
        'under_review', 'unverified', 'C', (SELECT id FROM users WHERE username = 's.appiah')),

    ('INC-2026-0004', 'Arms cache uncovered near Wa', 'arms_cache', 'high', '2026-02-10 11:00+00',
        (SELECT id FROM regions WHERE name = 'Upper West'), 'Wa Municipal',
        ST_SetSRID(ST_MakePoint(-2.4950, 10.0450), 4326), '3 Battalion',
        'Tip-off from local informant led to recovery of small arms and ammunition from a farm outbuilding.',
        'closed', 'verified', 'A', (SELECT id FROM users WHERE username = 'm.issah')),

    ('INC-2026-0005', 'Civil unrest during market dispute', 'civil_unrest', 'medium', '2026-02-18 15:30+00',
        (SELECT id FROM regions WHERE name = 'Greater Accra'), 'Ashaiman',
        ST_SetSRID(ST_MakePoint(-0.0300, 5.6900), 4326), 'Regional Coordination Office',
        'Dispute between traders escalated into a brief crowd altercation; local police restored order.',
        'closed', 'verified', 'C', (SELECT id FROM users WHERE username = 'd.tetteh')),

    ('INC-2026-0006', 'Smuggling activity reported near Ho border crossing', 'smuggling', 'medium', '2026-02-25 04:15+00',
        (SELECT id FROM regions WHERE name = 'Volta'), 'Ho West',
        ST_SetSRID(ST_MakePoint(0.4500, 6.5800), 4326), 'Regional Coordination Office',
        'Informant reported unregistered goods crossing at an unofficial crossing point overnight.',
        'open', 'unverified', 'D', (SELECT id FROM users WHERE username = 'r.asante')),

    ('INC-2026-0007', 'Armed robbery on Cape Coast-Elmina road', 'armed_robbery', 'medium', '2026-03-03 19:50+00',
        (SELECT id FROM regions WHERE name = 'Central'), 'Komenda-Edina-Eguafo-Abirem',
        ST_SetSRID(ST_MakePoint(-1.3200, 5.1000), 4326), '5 Battalion',
        'Commercial vehicle stopped and robbed at a roadside checkpoint set up by unknown armed men.',
        'closed', 'verified', 'B', (SELECT id FROM users WHERE username = 's.appiah')),

    ('INC-2026-0008', 'Communal land dispute turns violent near Koforidua', 'communal_conflict', 'high', '2026-03-11 13:05+00',
        (SELECT id FROM regions WHERE name = 'Eastern'), 'New Juaben',
        ST_SetSRID(ST_MakePoint(-0.2700, 6.1000), 4326), '2 Infantry Brigade',
        'Long-running boundary dispute between two communities led to property damage and minor injuries.',
        'under_review', 'unverified', 'C', (SELECT id FROM users WHERE username = 'a.boateng')),

    ('INC-2026-0009', 'Suspected arms cache tip-off near Sunyani (unconfirmed)', 'arms_cache', 'low', '2026-03-20 09:40+00',
        (SELECT id FROM regions WHERE name = 'Bono'), 'Sunyani West',
        ST_SetSRID(ST_MakePoint(-2.3500, 7.3500), 4326), 'GAF Headquarters - Operations',
        'Anonymous tip could not be corroborated on follow-up; site search found nothing of note.',
        'closed', 'false_report', 'E', (SELECT id FROM users WHERE username = 'j.owusu')),

    ('INC-2026-0010', 'Ambush on patrol route near Techiman', 'ambush', 'critical', '2026-03-29 05:55+00',
        (SELECT id FROM regions WHERE name = 'Bono East'), 'Techiman North',
        ST_SetSRID(ST_MakePoint(-1.9500, 7.6000), 4326), 'Northern Command Brigade',
        'Patrol vehicle came under fire from a wooded embankment; returned fire and withdrew to garrison.',
        'open', 'verified', 'A', (SELECT id FROM users WHERE username = 'k.adjei')),

    ('INC-2026-0011', 'IED found near Tamale airport perimeter road', 'ied', 'critical', '2026-04-05 07:25+00',
        (SELECT id FROM regions WHERE name = 'Northern'), 'Sagnarigu',
        ST_SetSRID(ST_MakePoint(-0.8600, 9.4200), 4326), 'Northern Command Brigade',
        'Device found buried near a perimeter access road during routine security sweep.',
        'closed', 'verified', 'A', (SELECT id FROM users WHERE username = 'k.adjei')),

    ('INC-2026-0012', 'Cross-border smuggling near Bolgatanga', 'smuggling', 'medium', '2026-04-14 02:50+00',
        (SELECT id FROM regions WHERE name = 'Upper East'), 'Bongo',
        ST_SetSRID(ST_MakePoint(-0.8200, 10.8300), 4326), '3 Battalion',
        'Vehicle with concealed compartment intercepted at a routine checkpoint near the border.',
        'open', 'unverified', 'C', (SELECT id FROM users WHERE username = 'm.issah')),

    ('INC-2026-0013', 'Piracy-style river ambush near Damongo', 'piracy', 'high', '2026-04-22 18:15+00',
        (SELECT id FROM regions WHERE name = 'Savannah'), 'West Gonja',
        ST_SetSRID(ST_MakePoint(-1.8500, 9.1000), 4326), 'Northern Command Brigade',
        'Canoe traders reported being stopped and robbed by an armed group on the river.',
        'under_review', 'unverified', 'C', (SELECT id FROM users WHERE username = 'k.adjei')),

    ('INC-2026-0014', 'Communal conflict over farmland near Dambai', 'communal_conflict', 'medium', '2026-05-01 12:00+00',
        (SELECT id FROM regions WHERE name = 'Oti'), 'Krachi East',
        ST_SetSRID(ST_MakePoint(0.1500, 8.0500), 4326), 'Regional Coordination Office',
        'Seasonal farmland boundary dispute between neighbouring communities, resolved by local mediation.',
        'closed', 'verified', 'B', (SELECT id FROM users WHERE username = 'r.asante')),

    ('INC-2026-0015', 'Armed robbery near Sefwi Wiawso', 'armed_robbery', 'medium', '2026-05-09 20:40+00',
        (SELECT id FROM regions WHERE name = 'Western North'), 'Sefwi Wiawso Municipal',
        ST_SetSRID(ST_MakePoint(-2.4700, 6.2100), 4326), '2 Infantry Brigade',
        'Cocoa transport vehicle robbed at gunpoint on a rural road after dark.',
        'closed', 'verified', 'B', (SELECT id FROM users WHERE username = 'a.boateng')),

    ('INC-2026-0016', 'Suspicious civil unrest reported near Goaso market', 'civil_unrest', 'low', '2026-05-17 10:30+00',
        (SELECT id FROM regions WHERE name = 'Ahafo'), 'Asunafo North',
        ST_SetSRID(ST_MakePoint(-2.5100, 6.8000), 4326), '2 Infantry Brigade',
        'Reported crowd gathering turned out to be a routine community meeting; no unrest occurred.',
        'closed', 'false_report', 'D', (SELECT id FROM users WHERE username = 'a.boateng')),

    ('INC-2026-0017', 'IED threat reported near Nalerigu', 'ied', 'high', '2026-05-26 16:20+00',
        (SELECT id FROM regions WHERE name = 'North East'), 'East Mamprusi',
        ST_SetSRID(ST_MakePoint(-0.3700, 10.5200), 4326), '3 Battalion',
        'Credible threat received; road closed pending EOD sweep, no device located within the search area.',
        'under_review', 'unverified', 'C', (SELECT id FROM users WHERE username = 'm.issah')),

    ('INC-2026-0018', 'Arms cache discovered in Tema industrial area', 'arms_cache', 'critical', '2026-06-04 03:10+00',
        (SELECT id FROM regions WHERE name = 'Greater Accra'), 'Tema Metropolitan',
        ST_SetSRID(ST_MakePoint(-0.0166, 5.6698), 4326), 'GAF Headquarters - Operations',
        'Warehouse raid, conducted jointly with police, recovered a significant quantity of weapons.',
        'closed', 'verified', 'A', (SELECT id FROM users WHERE username = 'j.owusu')),

    ('INC-2026-0019', 'Ambush reported near Ejura-Sekyedumase', 'ambush', 'high', '2026-06-15 07:00+00',
        (SELECT id FROM regions WHERE name = 'Ashanti'), 'Ejura-Sekyedumase',
        ST_SetSRID(ST_MakePoint(-1.3600, 7.3833), 4326), '2 Infantry Brigade',
        'Motorcycle patrol reported gunfire from a nearby thicket; unit sustained no losses.',
        'open', 'unverified', 'C', (SELECT id FROM users WHERE username = 'a.boateng')),

    ('INC-2026-0020', 'Smuggling activity flagged near Axim coastline', 'smuggling', 'medium', '2026-06-28 23:35+00',
        (SELECT id FROM regions WHERE name = 'Western'), 'Nzema East',
        ST_SetSRID(ST_MakePoint(-2.2400, 4.8700), 4326), '5 Battalion',
        'Coast watch reported unusual small-boat activity consistent with prior smuggling patterns.',
        'open', 'unverified', 'C', (SELECT id FROM users WHERE username = 's.appiah'));

-- ---------------------------------------------------------------------
-- Patrols
-- ---------------------------------------------------------------------
INSERT INTO patrols (
    patrol_code, patrol_type, objective, team_unit, region_id, vehicle,
    status, start_time, end_time, report_summary, created_by
) VALUES
    ('PTL-2026-0001', 'mobile',
        'Route security patrol along Kumasi-Ejisu corridor following ambush report INC-2026-0001',
        '2 Infantry Brigade', (SELECT id FROM regions WHERE name = 'Ashanti'), 'Toyota Land Cruiser (callsign Bravo-1)',
        'completed', '2026-01-15 06:00+00', '2026-01-15 14:00+00',
        'No further incidents observed; local informants confirmed the ambush group had dispersed.',
        (SELECT id FROM users WHERE username = 'a.boateng')),

    ('PTL-2026-0002', 'foot',
        'Foot patrol to verify and clear IED threat corridor near Yendi',
        'Northern Command Brigade', (SELECT id FROM regions WHERE name = 'Northern'), NULL,
        'completed', '2026-01-23 06:00+00', '2026-01-23 12:30+00',
        'Area cleared by EOD team; no further devices found along the route.',
        (SELECT id FROM users WHERE username = 'k.adjei')),

    ('PTL-2026-0003', 'riverine',
        'Riverine patrol of Takoradi harbour approaches following piracy report',
        '5 Battalion', (SELECT id FROM regions WHERE name = 'Western'), 'Patrol boat GAF-12',
        'completed', '2026-02-03 20:00+00', '2026-02-04 02:00+00',
        'No vessels matching the reported description were located during the patrol window.',
        (SELECT id FROM users WHERE username = 's.appiah')),

    ('PTL-2026-0004', 'mobile',
        'Follow-up patrol after arms cache recovery near Wa',
        '3 Battalion', (SELECT id FROM regions WHERE name = 'Upper West'), 'Toyota Hilux (callsign Charlie-2)',
        'completed', '2026-02-11 08:00+00', '2026-02-11 13:00+00',
        'Cache site secured and handed over to police for evidence processing.',
        (SELECT id FROM users WHERE username = 'm.issah')),

    ('PTL-2026-0005', 'mobile',
        'Preventive patrol along Techiman ambush corridor',
        'Northern Command Brigade', (SELECT id FROM regions WHERE name = 'Bono East'), 'Toyota Land Cruiser (callsign Delta-1)',
        'active', '2026-07-01 06:00+00', NULL,
        NULL, (SELECT id FROM users WHERE username = 'k.adjei')),

    ('PTL-2026-0006', 'air',
        'Aerial reconnaissance of river routes near Damongo following piracy-style ambush report',
        'Northern Command Brigade', (SELECT id FROM regions WHERE name = 'Savannah'), 'Reconnaissance helicopter (callsign Eagle-3)',
        'completed', '2026-04-23 09:00+00', '2026-04-23 11:30+00',
        'No suspicious river traffic observed during the flight window.',
        (SELECT id FROM users WHERE username = 'k.adjei')),

    ('PTL-2026-0007', 'mobile',
        'Joint patrol of Tema industrial area after arms cache discovery',
        'GAF Headquarters - Operations', (SELECT id FROM regions WHERE name = 'Greater Accra'), 'Toyota Land Cruiser (callsign Alpha-4)',
        'planned', '2026-07-15 06:00+00', NULL,
        NULL, (SELECT id FROM users WHERE username = 'j.owusu')),

    ('PTL-2026-0008', 'foot',
        'Routine patrol of Ejura-Sekyedumase area following ambush report',
        '2 Infantry Brigade', (SELECT id FROM regions WHERE name = 'Ashanti'), NULL,
        'planned', '2026-07-20 06:00+00', NULL,
        NULL, (SELECT id FROM users WHERE username = 'a.boateng'));

-- ---------------------------------------------------------------------
-- Patrol waypoints (ordered route points per patrol)
-- ---------------------------------------------------------------------
INSERT INTO patrol_waypoints (patrol_id, sequence, label, location) VALUES
    -- PTL-2026-0001: Kumasi -> Ejisu
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0001'), 1, 'Kumasi Garrison',   ST_SetSRID(ST_MakePoint(-1.6244, 6.6885), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0001'), 2, 'Checkpoint Alpha',  ST_SetSRID(ST_MakePoint(-1.5300, 6.7050), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0001'), 3, 'Checkpoint Bravo',  ST_SetSRID(ST_MakePoint(-1.4200, 6.7200), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0001'), 4, 'Ejisu',             ST_SetSRID(ST_MakePoint(-1.3667, 6.7333), 4326)),

    -- PTL-2026-0002: Tamale -> Yendi
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0002'), 1, 'Tamale Garrison',   ST_SetSRID(ST_MakePoint(-0.8393, 9.4008), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0002'), 2, 'Checkpoint Alpha',  ST_SetSRID(ST_MakePoint(-0.5500, 9.4200), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0002'), 3, 'Yendi IED Site',    ST_SetSRID(ST_MakePoint(-0.0093, 9.4427), 4326)),

    -- PTL-2026-0003: Takoradi harbour approaches
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0003'), 1, 'Takoradi Harbour Base', ST_SetSRID(ST_MakePoint(-1.7554, 4.9346), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0003'), 2, 'Patrol Point Bravo',    ST_SetSRID(ST_MakePoint(-1.7800, 4.9100), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0003'), 3, 'Patrol Point Charlie',  ST_SetSRID(ST_MakePoint(-1.8100, 4.8950), 4326)),

    -- PTL-2026-0004: Wa cache follow-up
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0004'), 1, 'Wa Garrison',   ST_SetSRID(ST_MakePoint(-2.5099, 10.0601), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0004'), 2, 'Cache Site',    ST_SetSRID(ST_MakePoint(-2.4800, 10.0450), 4326)),

    -- PTL-2026-0005: Techiman corridor (active)
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0005'), 1, 'Techiman Garrison',  ST_SetSRID(ST_MakePoint(-1.9333, 7.5833), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0005'), 2, 'Checkpoint Alpha',   ST_SetSRID(ST_MakePoint(-1.9000, 7.6000), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0005'), 3, 'Checkpoint Bravo',   ST_SetSRID(ST_MakePoint(-1.8700, 7.6200), 4326)),

    -- PTL-2026-0006: Damongo river reconnaissance
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0006'), 1, 'Damongo Airstrip',   ST_SetSRID(ST_MakePoint(-1.8167, 9.0833), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0006'), 2, 'River Waypoint 1',   ST_SetSRID(ST_MakePoint(-1.7500, 9.1000), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0006'), 3, 'River Waypoint 2',   ST_SetSRID(ST_MakePoint(-1.6800, 9.1200), 4326)),

    -- PTL-2026-0007: Tema industrial area (planned)
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0007'), 1, 'Tema Base',           ST_SetSRID(ST_MakePoint(-0.0166, 5.6698), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0007'), 2, 'Industrial Area Gate', ST_SetSRID(ST_MakePoint(-0.0100, 5.6600), 4326)),

    -- PTL-2026-0008: Ejura-Sekyedumase (planned)
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0008'), 1, 'Ejura Checkpoint',   ST_SetSRID(ST_MakePoint(-1.3600, 7.3833), 4326)),
    ((SELECT id FROM patrols WHERE patrol_code = 'PTL-2026-0008'), 2, 'Sekyedumase Road',   ST_SetSRID(ST_MakePoint(-1.3400, 7.4000), 4326));

-- ---------------------------------------------------------------------
-- Facilities (fictional demo locations; positions approximate real towns)
-- ---------------------------------------------------------------------
INSERT INTO facilities (name, facility_type, region_id, location, description) VALUES
    ('37 Military Hospital', 'hospital', (SELECT id FROM regions WHERE name = 'Greater Accra'),
        ST_SetSRID(ST_MakePoint(-0.1900, 5.5850), 4326), 'Fictional demo facility for training/simulation purposes.'),

    ('Burma Camp Garrison', 'military', (SELECT id FROM regions WHERE name = 'Greater Accra'),
        ST_SetSRID(ST_MakePoint(-0.1700, 5.5750), 4326), 'Fictional demo facility for training/simulation purposes.'),

    ('Kumasi Central Police Station', 'police', (SELECT id FROM regions WHERE name = 'Ashanti'),
        ST_SetSRID(ST_MakePoint(-1.6280, 6.6900), 4326), 'Fictional demo facility for training/simulation purposes.'),

    ('Kumasi South Hospital', 'hospital', (SELECT id FROM regions WHERE name = 'Ashanti'),
        ST_SetSRID(ST_MakePoint(-1.6100, 6.6700), 4326), 'Fictional demo facility for training/simulation purposes.'),

    ('Tamale International Airport', 'airstrip', (SELECT id FROM regions WHERE name = 'Northern'),
        ST_SetSRID(ST_MakePoint(-0.8630, 9.5570), 4326), 'Fictional demo facility for training/simulation purposes.'),

    ('Adomi Bridge', 'bridge', (SELECT id FROM regions WHERE name = 'Eastern'),
        ST_SetSRID(ST_MakePoint(0.0300, 6.2000), 4326), 'Fictional demo facility for training/simulation purposes.'),

    ('Sekondi Naval Base', 'military', (SELECT id FROM regions WHERE name = 'Western'),
        ST_SetSRID(ST_MakePoint(-1.7100, 4.9400), 4326), 'Fictional demo facility for training/simulation purposes.'),

    ('Wa Regional Police Command', 'police', (SELECT id FROM regions WHERE name = 'Upper West'),
        ST_SetSRID(ST_MakePoint(-2.5000, 10.0600), 4326), 'Fictional demo facility for training/simulation purposes.'),

    ('Bolgatanga District Hospital', 'hospital', (SELECT id FROM regions WHERE name = 'Upper East'),
        ST_SetSRID(ST_MakePoint(-0.8500, 10.7860), 4326), 'Fictional demo facility for training/simulation purposes.'),

    ('Yapei Bridge', 'bridge', (SELECT id FROM regions WHERE name = 'Savannah'),
        ST_SetSRID(ST_MakePoint(-1.1440, 9.1660), 4326), 'Fictional demo facility for training/simulation purposes.'),

    ('Ho Airstrip', 'airstrip', (SELECT id FROM regions WHERE name = 'Volta'),
        ST_SetSRID(ST_MakePoint(0.4900, 6.6100), 4326), 'Fictional demo facility for training/simulation purposes.'),

    ('Techiman District Capital Office', 'district_capital', (SELECT id FROM regions WHERE name = 'Bono East'),
        ST_SetSRID(ST_MakePoint(-1.9333, 7.5833), 4326), 'Fictional demo facility for training/simulation purposes.');
