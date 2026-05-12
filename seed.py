#!/usr/bin/env python3
"""Seed supplyrisk.db with synthetic data using Python stdlib sqlite3."""
import sqlite3, json, random, math
from datetime import datetime, timedelta

DB = "supplyrisk.db"
conn = sqlite3.connect(DB)
c = conn.cursor()

# ── Create tables ─────────────────────────────────────────────────────────────
c.executescript("""
DROP TABLE IF EXISTS analytics_snapshots;
DROP TABLE IF EXISTS esg_metrics;
DROP TABLE IF EXISTS risk_register;
DROP TABLE IF EXISTS procurement_orders;
DROP TABLE IF EXISTS disruption_events;
DROP TABLE IF EXISTS suppliers;

CREATE TABLE suppliers (
  id TEXT PRIMARY KEY, name TEXT, country TEXT, region TEXT, category TEXT,
  tier INTEGER, annual_spend REAL, risk_score REAL, esg_score REAL,
  reliability_score REAL, lead_time_days INTEGER, on_time_delivery REAL,
  quality_rating REAL, status TEXT, contract_expiry TEXT,
  is_defence_approved INTEGER, carbon_footprint REAL, created_at TEXT
);
CREATE TABLE disruption_events (
  id TEXT PRIMARY KEY, title TEXT, type TEXT, severity TEXT,
  affected_region TEXT, affected_supplier_ids TEXT, estimated_impact_usd REAL,
  probability_percent REAL, detected_at TEXT, resolved_at TEXT,
  status TEXT, mitigation_plan TEXT, source TEXT
);
CREATE TABLE procurement_orders (
  id TEXT PRIMARY KEY, supplier_id TEXT, item_description TEXT, category TEXT,
  quantity INTEGER, unit_cost REAL, total_cost REAL, currency TEXT, status TEXT,
  priority_level TEXT, is_itar_compliant INTEGER, offset_obligation_percent REAL,
  expected_delivery TEXT, actual_delivery TEXT, budget_year INTEGER, created_at TEXT
);
CREATE TABLE risk_register (
  id TEXT PRIMARY KEY, supplier_id TEXT, category TEXT, title TEXT,
  description TEXT, likelihood INTEGER, impact INTEGER, risk_score REAL,
  owner TEXT, mitigation_status TEXT, review_date TEXT, created_at TEXT
);
CREATE TABLE esg_metrics (
  id TEXT PRIMARY KEY, supplier_id TEXT, reporting_period TEXT,
  environment_score REAL, social_score REAL, governance_score REAL,
  carbon_emissions REAL, renewable_energy_percent REAL,
  waste_recycling_percent REAL, labor_compliance_score REAL,
  diversity_score REAL, recorded_at TEXT
);
CREATE TABLE analytics_snapshots (
  id TEXT PRIMARY KEY, snapshot_date TEXT, total_suppliers INTEGER,
  critical_risks INTEGER, avg_risk_score REAL, avg_esg_score REAL,
  total_spend_usd REAL, disruptions_active INTEGER,
  on_time_delivery_avg REAL, procurement_value_usd REAL
);
""")

# ── Suppliers ─────────────────────────────────────────────────────────────────
suppliers = [
  ("SUP001","Tata Advanced Systems","India","South Asia","defence",1,142.5,28,72,88,21,91,4.3,"active","2026-03-31",1,8400),
  ("SUP002","TSMC Semiconductor","Taiwan","East Asia","electronics",1,320.0,71,58,82,45,86,4.7,"watch","2025-12-31",0,62000),
  ("SUP003","Samsung SDI Battery","South Korea","East Asia","electronics",1,198.3,45,64,87,30,89,4.5,"active","2026-06-30",0,41000),
  ("SUP004","Bharat Forge Ltd","India","South Asia","defence",1,89.7,31,67,90,28,93,4.2,"active","2027-01-31",1,12300),
  ("SUP005","Rolls-Royce Defence","UK","Western Europe","defence",1,412.0,22,81,95,60,94,4.9,"active","2028-03-31",1,18700),
  ("SUP006","Lockheed Martin Corp","USA","North America","defence",1,890.0,18,69,96,90,97,4.9,"active","2029-09-30",1,54000),
  ("SUP007","Foxconn Industrial","China","East Asia","electronics",1,267.4,68,44,79,35,83,4.1,"watch","2025-06-30",0,93000),
  ("SUP008","DHL Supply Chain","Germany","Western Europe","logistics",1,156.2,25,76,91,7,94,4.4,"active","2026-12-31",1,29000),
  ("SUP009","Adani Ports Logistics","India","South Asia","logistics",2,67.8,37,59,84,14,88,3.9,"active","2026-03-31",0,11200),
  ("SUP010","Bosch Auto Systems","Germany","Western Europe","electronics",2,94.1,29,83,92,22,95,4.6,"active","2027-06-30",0,16800),
  ("SUP011","Reliance Petrochem","India","South Asia","raw-material",2,203.5,41,52,85,18,87,4.0,"active","2026-09-30",0,78000),
  ("SUP012","Rheinmetall AG","Germany","Western Europe","defence",2,178.9,19,74,93,75,95,4.8,"active","2028-06-30",1,21000),
  ("SUP013","Honeywell Aerospace","USA","North America","defence",2,134.6,21,77,94,55,96,4.8,"active","2027-12-31",1,14300),
  ("SUP014","SK Hynix Memory","South Korea","East Asia","electronics",2,112.3,48,61,86,40,88,4.4,"active","2026-03-31",0,38000),
  ("SUP015","Rio Tinto Minerals","Australia","Oceania","raw-material",2,88.4,33,65,88,25,90,4.1,"active","2027-03-31",0,45000),
  ("SUP016","Siemens Mobility","Germany","Western Europe","electronics",2,121.7,23,85,93,30,96,4.7,"active","2027-09-30",1,9200),
  ("SUP017","Mahindra Defence","India","South Asia","defence",2,72.3,34,63,87,35,89,4.1,"active","2026-06-30",1,7800),
  ("SUP018","SABIC Chemicals","Saudi Arabia","Middle East","raw-material",2,156.8,55,47,82,20,84,3.8,"watch","2025-09-30",0,89000),
  ("SUP019","Ukraine Steel Works","Ukraine","Eastern Europe","raw-material",2,34.2,88,41,52,60,61,3.2,"critical","2025-03-31",0,34000),
  ("SUP020","Myanmar Rare Earth","Myanmar","Southeast Asia","raw-material",2,28.7,82,29,58,45,65,3.4,"critical","2025-06-30",0,19000),
  ("SUP021","Vestas Wind Components","Denmark","Northern Europe","raw-material",3,18.4,27,92,89,20,91,4.3,"active","2027-03-31",0,2100),
  ("SUP022","Infosys IT Services","India","South Asia","electronics",3,22.6,24,78,90,5,97,4.5,"active","2027-06-30",1,3400),
  ("SUP023","Maersk Logistics","Denmark","Northern Europe","logistics",3,43.1,31,71,88,10,92,4.2,"active","2026-12-31",0,67000),
  ("SUP024","HCL Defence Tech","India","South Asia","defence",3,31.4,29,69,86,25,90,4.0,"active","2026-09-30",1,4100),
  ("SUP025","Vedanta Resources","India","South Asia","raw-material",3,67.9,46,48,81,22,83,3.7,"watch","2025-12-31",0,56000),
  ("SUP026","Thales Group","France","Western Europe","defence",3,245.3,20,79,94,65,95,4.8,"active","2028-12-31",1,12600),
  ("SUP027","Wuhan Auto Parts","China","East Asia","electronics",3,38.9,72,38,74,38,78,3.5,"watch","2025-09-30",0,28000),
  ("SUP028","General Electric Aero","USA","North America","defence",3,334.2,19,72,95,80,96,4.9,"active","2029-06-30",1,41000),
  ("SUP029","Turkiye Aerospace Ind","Turkey","Middle East","defence",3,87.6,51,55,82,55,85,4.2,"watch","2026-03-31",1,9800),
  ("SUP030","Brazil Iron Ore Co","Brazil","South America","raw-material",3,54.2,43,57,83,28,85,3.9,"active","2026-06-30",0,42000),
  ("SUP031","Airbus Defence Space","France","Western Europe","defence",1,520.0,17,82,96,95,97,4.9,"active","2030-03-31",1,28000),
  ("SUP032","Israel Aerospace Ind","Israel","Middle East","defence",2,167.4,62,61,88,70,91,4.6,"watch","2026-03-31",1,13200),
  ("SUP033","Nokia Networks","Finland","Northern Europe","electronics",2,78.3,26,84,92,15,95,4.6,"active","2027-12-31",1,5600),
  ("SUP034","Vale Mining Brazil","Brazil","South America","raw-material",2,91.7,38,62,85,30,87,4.0,"active","2026-09-30",0,71000),
  ("SUP035","Palantir Tech","USA","North America","electronics",2,45.6,22,68,93,10,97,4.7,"active","2027-06-30",1,2300),
  ("SUP036","ONGC Petro Supply","India","South Asia","raw-material",2,112.4,40,54,83,15,86,3.8,"active","2026-03-31",0,84000),
  ("SUP037","Safran Aerospace","France","Western Europe","defence",1,298.7,18,80,95,85,96,4.9,"active","2029-03-31",1,16400),
  ("SUP038","Hyundai Rotem","South Korea","East Asia","defence",2,143.5,32,66,89,60,91,4.4,"active","2027-03-31",1,18900),
  ("SUP039","CPCB Pharma Supply","India","South Asia","pharma",3,29.8,35,65,84,18,88,4.1,"active","2026-06-30",0,3800),
  ("SUP040","Russian Titanium Grp","Russia","Eastern Europe","raw-material",2,12.1,96,28,32,90,41,2.9,"suspended","2024-03-31",0,22000),
]

now = datetime.now().isoformat()
c.executemany("INSERT INTO suppliers VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
  [(s[0],s[1],s[2],s[3],s[4],s[5],s[6],s[7],s[8],s[9],s[10],s[11],s[12],s[13],s[14],s[15],s[16],now) for s in suppliers])

# ── Disruptions ───────────────────────────────────────────────────────────────
disruptions = [
  ("DIS001","Taiwan Strait Military Tensions","geopolitical","critical","East Asia",'["SUP002","SUP007","SUP014"]',2400e6,67,"2024-08-15",None,"active","Activate South Korea backup; increase safety stock by 60 days","news"),
  ("DIS002","Red Sea Shipping Route Blockade","geopolitical","high","Middle East",'["SUP008","SUP023","SUP018"]',890e6,85,"2024-01-12",None,"active","Reroute via Cape of Good Hope; +18 day lead time buffer","news"),
  ("DIS003","Ukraine Steel Supply Disruption","geopolitical","critical","Eastern Europe",'["SUP019","SUP040"]',340e6,95,"2022-02-24",None,"active","Qualify Brazilian Iron Ore Co as primary; SABIC as backup","manual"),
  ("DIS004","India Monsoon Logistics Delay","climate","medium","South Asia",'["SUP009","SUP011","SUP036"]',120e6,72,"2024-07-01","2024-09-30","resolved","Pre-position 45 days stock before June","climate-api"),
  ("DIS005","Myanmar Rare Earth Export Ban","geopolitical","high","Southeast Asia",'["SUP020"]',580e6,78,"2024-06-20",None,"active","Qualify Australia-based alternatives","news"),
  ("DIS006","Semiconductor Fab Fire — Kumamoto","operational","high","East Asia",'["SUP002","SUP003"]',1200e6,45,"2024-11-03","2024-11-28","resolved","Emergency allocation from Samsung fab","news"),
  ("DIS007","Russian Titanium Sanctions","geopolitical","critical","Eastern Europe",'["SUP040"]',780e6,99,"2022-03-01",None,"active","Suspended vendor; sourcing from VSMPO alternatives","manual"),
  ("DIS008","EU Carbon Border Adjustment Mechanism","regulatory","medium","Western Europe",'["SUP005","SUP012","SUP016"]',220e6,90,"2024-01-01",None,"monitoring","Accelerate ESG audits; renegotiate contracts","news"),
  ("DIS009","India-Pakistan Border Tensions","geopolitical","high","South Asia",'["SUP001","SUP004","SUP017"]',450e6,38,"2024-05-12",None,"monitoring","Pre-position strategic stock","news"),
  ("DIS010","Suez Canal Cyber Attack","cyber","medium","Middle East",'["SUP008","SUP023"]',310e6,22,"2024-09-18","2024-09-22","resolved","Backup air freight contracts activated","financial-model"),
  ("DIS011","South Korea Semiconductor Strike","operational","medium","East Asia",'["SUP003","SUP014","SUP038"]',680e6,29,"2024-10-05",None,"monitoring","Increase safety stock to 90 days","news"),
  ("DIS012","Israel-Gaza Conflict Impact","geopolitical","high","Middle East",'["SUP032"]',520e6,81,"2023-10-07",None,"active","Dual-sourcing activated; Thales Group as primary","news"),
  ("DIS013","Australia Port Workers Strike","operational","low","Oceania",'["SUP015"]',85e6,55,"2024-08-20","2024-09-05","resolved","Temporary air freight for critical minerals","news"),
  ("DIS014","Turkey Political Instability","geopolitical","medium","Middle East",'["SUP029"]',190e6,42,"2024-04-15",None,"monitoring","Contingency sourcing from Rheinmetall","news"),
  ("DIS015","Chinese New Year Extended Shutdown","operational","low","East Asia",'["SUP007","SUP027"]',145e6,95,"2024-12-01","2025-02-15","resolved","Increase pre-holiday buffer stock by 8 weeks","manual"),
]
c.executemany("INSERT INTO disruption_events VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", disruptions)

# ── Procurement Orders ────────────────────────────────────────────────────────
pos = [
  ("PO001","SUP001","Advanced Missile Guidance Systems Mk-IV","weapon-systems",24,4200000,24*4200000,"USD","approved","critical",1,30,"2025-06-30",None,2025,now),
  ("PO002","SUP005","Rolls-Royce AE 2100 Turboprop Engines","weapon-systems",8,12500000,8*12500000,"USD","in-transit","critical",1,40,"2025-03-31",None,2025,now),
  ("PO003","SUP006","F-35 Electronic Warfare Subsystems","weapon-systems",12,8900000,12*8900000,"USD","negotiation","urgent",1,35,"2026-03-31",None,2025,now),
  ("PO004","SUP008","Forward Logistics Hub Setup Services","logistics",3,2300000,3*2300000,"USD","delivered","routine",0,0,"2024-09-30","2024-09-28",2024,now),
  ("PO005","SUP012","Lynx Infantry Fighting Vehicle Components","weapon-systems",45,780000,45*780000,"USD","approved","urgent",0,20,"2025-12-31",None,2025,now),
  ("PO006","SUP013","Cockpit Avionics Suite — Su-30 Upgrade","it-infra",18,1400000,18*1400000,"USD","rfq","urgent",1,25,"2026-06-30",None,2025,now),
  ("PO007","SUP016","Military Railway Signalling Systems","logistics",120,185000,120*185000,"USD","in-transit","routine",0,15,"2025-06-30",None,2025,now),
  ("PO008","SUP022","Cyber Operations Command Software","it-infra",1,8700000,8700000,"USD","approved","critical",1,50,"2025-09-30",None,2025,now),
  ("PO009","SUP024","Border Surveillance Drone Fleet","weapon-systems",60,320000,60*320000,"USD","negotiation","urgent",0,30,"2025-12-31",None,2025,now),
  ("PO010","SUP026","Radar Systems AESA Band","weapon-systems",6,9800000,6*9800000,"USD","rfq","critical",1,35,"2026-12-31",None,2026,now),
  ("PO011","SUP028","GE F414 Fighter Jet Engines","weapon-systems",40,11200000,40*11200000,"USD","approved","critical",1,40,"2027-03-31",None,2026,now),
  ("PO012","SUP031","A400M Military Transport MRO Contract","weapon-systems",12,6700000,12*6700000,"USD","negotiation","urgent",0,30,"2026-06-30",None,2025,now),
  ("PO013","SUP033","5G Tactical Network Equipment","it-infra",200,145000,200*145000,"USD","delivered","routine",0,20,"2024-12-31","2024-12-20",2024,now),
  ("PO014","SUP035","Palantir Gotham Intelligence Platform","it-infra",1,24000000,24000000,"USD","approved","critical",1,0,"2025-06-30",None,2025,now),
  ("PO015","SUP037","Safran LEAP Helicopter Engine Upgrade","weapon-systems",22,3400000,22*3400000,"USD","in-transit","urgent",1,35,"2025-09-30",None,2025,now),
  ("PO016","SUP004","High-Strength Forgings for Naval Guns","weapon-systems",500,28000,500*28000,"USD","delivered","routine",0,0,"2024-06-30","2024-06-25",2024,now),
  ("PO017","SUP038","K2 Black Panther MBT Technology Transfer","weapon-systems",1,320000000,320000000,"USD","negotiation","critical",0,50,"2026-09-30",None,2025,now),
  ("PO018","SUP017","Armored Personnel Carrier Wheeled","weapon-systems",80,1200000,80*1200000,"USD","rfq","urgent",0,35,"2027-03-31",None,2026,now),
  ("PO019","SUP011","Aviation-Grade Fuel JP-8 60K Tons","fuel",60000,820,60000*820,"USD","delivered","routine",0,0,"2024-10-31","2024-10-29",2024,now),
  ("PO020","SUP009","Strategic Port Logistics Kandla Hub","logistics",1,4500000,4500000,"USD","approved","routine",0,0,"2025-12-31",None,2025,now),
]
c.executemany("INSERT INTO procurement_orders VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", pos)

# ── Risk Register ─────────────────────────────────────────────────────────────
risks = [
  ("RSK001","SUP002","geopolitical","Single-source Taiwan semiconductor dependency","80% of advanced chips sourced from TSMC. Taiwan conflict would halt production for 12-24 months.",4,5,20,"CRO","in-progress","2025-03-31",now),
  ("RSK002","SUP019","supply","Eastern Europe steel supply collapse","Ukraine steel mills operating at 30% capacity. Extended conflict risks permanent closure.",5,4,20,"SCM Director","in-progress","2025-01-31",now),
  ("RSK003",None,"cyber","Defence supply chain cyber intrusion","Nation-state actor targeting Tier-1 defence suppliers. Three incidents detected in Q3 2024.",3,5,15,"CISO","open","2025-02-28",now),
  ("RSK004","SUP040","regulatory","Russian supplier sanctions non-compliance","OFAC and EU sanctions create legal risk. All contracts terminated; residual titanium stock review needed.",5,4,20,"Legal Counsel","mitigated","2025-06-30",now),
  ("RSK005",None,"financial","USD/INR currency volatility on defence imports","10% INR depreciation increases annual procurement cost by ~$85M. No hedging program active.",3,4,12,"CFO","open","2025-03-31",now),
  ("RSK006","SUP007","geopolitical","China export controls on rare earth processing","China controls 85% of rare earth processing. Export controls would impact electronics and EW systems.",3,5,15,"CRO","in-progress","2025-04-30",now),
  ("RSK007",None,"operational","Just-in-time inventory insufficient for conflict surge","Current 30-day safety stock inadequate for 90-day surge requirement in full-scale conflict scenario.",2,5,10,"COO","open","2025-06-30",now),
  ("RSK008","SUP029","geopolitical","Turkey political realignment — NATO supply risk","Turkey's oscillation between NATO and Russia creates procurement uncertainty for jointly-developed systems.",3,3,9,"SCM Director","monitoring","2025-03-31",now),
  ("RSK009",None,"regulatory","ITAR compliance gaps in offset obligations","3 of 8 offset contracts have documentation gaps. DoD audit scheduled Q2 2025.",2,4,8,"Compliance","in-progress","2025-04-30",now),
  ("RSK010","SUP020","supply","Rare earth supply chain concentration — Myanmar","Single-source critical minerals. Political instability creates existential supply risk for EW systems.",4,4,16,"SCM Director","in-progress","2025-02-28",now),
  ("RSK011",None,"demand","Defence budget cuts — procurement freeze scenario","10% budget reduction scenario would require cancellation of 3 major POs totalling $2.1B.",2,4,8,"CFO","accepted","2025-09-30",now),
  ("RSK012","SUP032","geopolitical","Israel IAI delivery risk — active conflict operations","IAI diverting production to domestic IDF requirements. Export deliveries delayed 6-12 months.",4,3,12,"PM Office","in-progress","2025-03-31",now),
]
c.executemany("INSERT INTO risk_register VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", risks)

# ── ESG Metrics ───────────────────────────────────────────────────────────────
esg_sups = ["SUP001","SUP002","SUP003","SUP004","SUP005","SUP006","SUP008","SUP010","SUP012","SUP016"]
sup_dict = {s[0]:s for s in suppliers}
esg_rows = []
idx = 1
for sup_id in esg_sups:
  s = sup_dict[sup_id]
  base = s[8]  # esg_score
  carbon = s[16]  # carbon_footprint
  for yr in ["2022","2023","2024"]:
    trend = -12 if yr=="2022" else -5 if yr=="2023" else 0
    esg_rows.append((
      f"ESG{idx:03d}", sup_id, yr,
      min(100, base + trend + random.uniform(-4,4)),
      min(100, base + trend + 5 + random.uniform(-4,4)),
      min(100, base + trend - 3 + random.uniform(-4,4)),
      carbon * (1.18 if yr=="2022" else 1.08 if yr=="2023" else 1.0),
      20 + random.random()*60,
      30 + random.random()*50,
      70 + random.random()*25,
      40 + random.random()*45,
      f"{yr}-12-31T00:00:00"
    ))
    idx += 1
c.executemany("INSERT INTO esg_metrics VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", esg_rows)

# ── Analytics Snapshots ───────────────────────────────────────────────────────
months = ["2024-01","2024-02","2024-03","2024-04","2024-05","2024-06",
          "2024-07","2024-08","2024-09","2024-10","2024-11","2024-12"]
risk_vals = [52,55,61,58,63,60,67,72,69,65,68,64]
spend_vals = [1.8,1.6,2.1,1.9,2.3,2.0,2.4,2.6,2.2,2.5,2.8,3.1]
snap_rows = []
for i,(m,r,s) in enumerate(zip(months,risk_vals,spend_vals)):
  snap_rows.append((
    f"SNAP{i+1:03d}", f"{m}-01", 40,
    random.randint(3,7), r,
    58+random.random()*8, s*1e9,
    random.randint(4,8),
    86+random.random()*6,
    (0.8+random.random()*0.4)*1e9
  ))
c.executemany("INSERT INTO analytics_snapshots VALUES (?,?,?,?,?,?,?,?,?,?)", snap_rows)

conn.commit()
conn.close()

print("✅ Database seeded successfully!")
print(f"   Suppliers: {len(suppliers)}")
print(f"   Disruptions: {len(disruptions)}")
print(f"   Procurement Orders: {len(pos)}")
print(f"   Risk Items: {len(risks)}")
print(f"   ESG Records: {len(esg_rows)}")
print(f"   Analytics Snapshots: {len(snap_rows)}")
