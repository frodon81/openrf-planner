/* OpenRF Planner — built-in access point catalogue.
 *
 * Values are typical manufacturer-class reference figures (max EIRP per band,
 * antenna gain, spatial streams, wired port). They are starting points for a
 * design, not a substitute for the datasheet or local radio regulations.
 * Everything can be edited per access point inside the app.
 *
 * bands: { '2.4': [streams, maxEirpDbm], '5': [...], '6': [...] }
 */

export const CATEGORIES = {
  ceiling: { label: 'Потолочная AP', icon: 'ceiling' },
  wall: { label: 'Настенная / in-wall AP', icon: 'wall' },
  outdoor: { label: 'Уличная AP', icon: 'outdoor' },
  desktop: { label: 'Настольная / mesh', icon: 'desktop' },
  router: { label: 'Wi-Fi роутер', icon: 'router' },
};

export const VENDOR_ACCENTS = {
  Ubiquiti: '#0559c9',
  'TP-Link': '#4acbd6',
  Aruba: '#ff8300',
  Cisco: '#049fd9',
  Ruckus: '#e4002b',
  EnGenius: '#0b6bb3',
  Zyxel: '#00a0e9',
  Grandstream: '#e2231a',
  Netgear: '#00a651',
  MikroTik: '#293239',
  Huawei: '#cf0a2c',
  Ruijie: '#00a9a2',
  Keenetic: '#00a3e0',
  ASUS: '#00539b',
  Xiaomi: '#ff6900',
  eero: '#1f2937',
  Google: '#4285f4',
  Linksys: '#1a4f9c',
  'D-Link': '#0a7bc2',
  Tenda: '#e60012',
  MERCUSYS: '#00b0f0',
  TRENDnet: '#00843d',
  Cambium: '#e87722',
  Extreme: '#7b2d8e',
  'Juniper Mist': '#5b6ee1',
  Fortinet: '#da291c',
  Sophos: '#1c3f94',
  AVM: '#e2001a',
  DrayTek: '#003a70',
  ZTE: '#0066b3',
  H3C: '#005bac',
};

const presets = [];
let seq = 0;

function ap(vendor, model, category, standard, year, gainDbi, bands, portMbps, notes = '', extra = {}) {
  const slug = model.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  presets.push({
    id: `${vendor.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${slug}-${seq++}`,
    vendor,
    model,
    category,
    standard,
    year,
    gainDbi,
    bands,
    portMbps,
    notes,
    ...extra,
  });
}

/* ------------------------------------------------------------------ Ubiquiti */
ap('Ubiquiti', 'UniFi U6 Lite', 'ceiling', 'Wi-Fi 6', 2021, 4, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Budget 2x2 ceiling AP, 1 GbE.');
ap('Ubiquiti', 'UniFi U6 Pro', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [2, 23], '5': [4, 27] }, 1000, '4x4 on 5 GHz, 1 GbE.');
ap('Ubiquiti', 'UniFi U6 LR', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [2, 24], '5': [4, 28] }, 1000, 'Long-range, high-gain antenna array.');
ap('Ubiquiti', 'UniFi U6 Enterprise', 'ceiling', 'Wi-Fi 6E', 2022, 6, { '2.4': [4, 24], '5': [4, 28], '6': [4, 26] }, 2500, 'Tri-band 6E, 2.5 GbE.');
ap('Ubiquiti', 'UniFi U6 Mesh', 'desktop', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [4, 26] }, 1000, 'Weather-resistant mesh node.');
ap('Ubiquiti', 'UniFi U6 In-Wall', 'wall', 'Wi-Fi 6', 2022, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'In-wall AP with 4-port switch.');
ap('Ubiquiti', 'UniFi U7 Pro', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [2, 24], '5': [2, 27], '6': [2, 26] }, 2500, 'Wi-Fi 7 tri-band, 2.5 GbE.');
ap('Ubiquiti', 'UniFi U7 Pro Max', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [2, 24], '5': [4, 29], '6': [2, 27] }, 2500, '4x4 5 GHz, high-density client areas.');
ap('Ubiquiti', 'UniFi U7 Pro Wall', 'wall', 'Wi-Fi 7', 2024, 5, { '2.4': [2, 23], '5': [2, 26], '6': [2, 25] }, 2500, 'Wall-mounted Wi-Fi 7 AP.');
ap('Ubiquiti', 'UniFi U7 Outdoor', 'outdoor', 'Wi-Fi 7', 2024, 8, { '2.4': [2, 25], '5': [2, 28], '6': [2, 26] }, 2500, 'IP66 outdoor, directional antenna option.');
ap('Ubiquiti', 'AmpliFi Alien', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 27], '5': [4, 27] }, 1000, 'Consumer mesh router with touchscreen.');

/* ------------------------------------------------------------------- TP-Link */
ap('TP-Link', 'Omada EAP610', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Entry-level Omada ceiling AP.');
ap('TP-Link', 'Omada EAP620 HD', 'ceiling', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 24], '5': [4, 27] }, 1000, 'HD 4x4 5 GHz.');
ap('TP-Link', 'Omada EAP650', 'ceiling', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Compact Wi-Fi 6 ceiling AP.');
ap('TP-Link', 'Omada EAP653', 'ceiling', 'Wi-Fi 6', 2022, 4, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Slim ceiling / wall mount.');
ap('TP-Link', 'Omada EAP660 HD', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'High-density dual-band, 2.5 GbE.');
ap('TP-Link', 'Omada EAP670', 'ceiling', 'Wi-Fi 6', 2022, 6, { '2.4': [2, 23], '5': [4, 28] }, 2500, '2.5 GbE, 160 MHz.');
ap('TP-Link', 'Omada EAP673', 'ceiling', 'Wi-Fi 6', 2023, 6, { '2.4': [2, 23], '5': [4, 28] }, 2500, 'EAP670 variant for EMEA.');
ap('TP-Link', 'Omada EAP680', 'ceiling', 'Wi-Fi 6', 2022, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'High-power 4x4 dual-band.');
ap('TP-Link', 'Omada EAP683 LR', 'ceiling', 'Wi-Fi 6', 2023, 7, { '2.4': [4, 25], '5': [4, 29] }, 2500, 'Long-range 4x4.');
ap('TP-Link', 'Omada EAP690E HD', 'ceiling', 'Wi-Fi 6E', 2022, 6, { '2.4': [4, 24], '5': [4, 28], '6': [4, 27] }, 2500, 'Tri-band 6E high density.');
ap('TP-Link', 'Omada EAP723', 'ceiling', 'Wi-Fi 7', 2024, 5, { '2.4': [2, 23], '5': [2, 26], '6': [2, 25] }, 2500, 'Entry Wi-Fi 7, BE3600.');
ap('TP-Link', 'Omada EAP772', 'ceiling', 'Wi-Fi 7', 2024, 5, { '2.4': [2, 24], '5': [2, 27], '6': [2, 26] }, 2500, 'BE6500 tri-band.');
ap('TP-Link', 'Omada EAP773', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [2, 24], '5': [4, 29], '6': [2, 27] }, 10000, 'BE9300, 10G port.');
ap('TP-Link', 'Omada EAP783', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 25], '5': [4, 29], '6': [4, 27] }, 10000, 'BE19000 flagship ceiling AP.');
ap('TP-Link', 'Omada EAP787', 'ceiling', 'Wi-Fi 7', 2025, 7, { '2.4': [4, 26], '5': [4, 30], '6': [4, 27] }, 10000, 'BE22000, ultra-high density.');
ap('TP-Link', 'Archer BE800', 'router', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 28], '5': [4, 29], '6': [4, 27] }, 10000, 'Consumer BE19000 tri-band router.');
ap('TP-Link', 'Archer GE800', 'router', 'Wi-Fi 7', 2025, 7, { '2.4': [4, 28], '5': [4, 30], '6': [4, 28] }, 10000, 'Gaming BE19000 with 2x 10G.');
ap('TP-Link', 'Deco BE85', 'desktop', 'Wi-Fi 7', 2023, 6, { '2.4': [2, 26], '5': [4, 29], '6': [4, 27] }, 2500, 'BE22000 mesh unit.');

/* --------------------------------------------------------------------- Aruba */
ap('Aruba', 'Instant On AP11', 'ceiling', 'Wi-Fi 5', 2019, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'SMB 802.11ac Wave 2.');
ap('Aruba', 'Instant On AP12', 'ceiling', 'Wi-Fi 5', 2019, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, '802.11ac Wave 2, 3x3 5 GHz.');
ap('Aruba', 'Instant On AP15', 'ceiling', 'Wi-Fi 5', 2019, 5, { '2.4': [4, 23], '5': [4, 26] }, 1000, 'High-power Wave 2.');
ap('Aruba', 'Instant On AP22', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Wi-Fi 6 SMB AP.');
ap('Aruba', 'Instant On AP25', 'ceiling', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [4, 27] }, 2500, 'Wi-Fi 6 4x4 5 GHz, 2.5 GbE.');
ap('Aruba', 'Instant On AP27', 'outdoor', 'Wi-Fi 6', 2023, 7, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Outdoor mesh-capable.');
ap('Aruba', 'Campus AP-515', 'ceiling', 'Wi-Fi 6', 2019, 5, { '2.4': [4, 23], '5': [4, 27] }, 1000, 'Campus 4x4 dual-radio.');
ap('Aruba', 'Campus AP-535', 'ceiling', 'Wi-Fi 6', 2019, 6, { '2.4': [4, 24], '5': [4, 28] }, 2500, 'Campus high-density, 2.5 GbE.');
ap('Aruba', 'Campus AP-635', 'ceiling', 'Wi-Fi 6E', 2021, 6, { '2.4': [2, 23], '5': [4, 28], '6': [2, 26] }, 2500, 'Tri-radio 6E campus AP.');
ap('Aruba', 'Campus AP-735', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [2, 24], '5': [4, 29], '6': [2, 27] }, 5000, 'Wi-Fi 7 campus AP, 5 GbE.');

/* --------------------------------------------------------------------- Cisco */
ap('Cisco', 'Meraki MR36', 'ceiling', 'Wi-Fi 6', 2020, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Cloud-managed entry Wi-Fi 6.');
ap('Cisco', 'Meraki MR46', 'ceiling', 'Wi-Fi 6', 2020, 5, { '2.4': [4, 23], '5': [4, 27] }, 2500, '4x4 high-density, 2.5 GbE.');
ap('Cisco', 'Meraki MR56', 'ceiling', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 24], '5': [4, 28] }, 5000, 'Flagship Wi-Fi 6, 5 GbE.');
ap('Cisco', 'Meraki MR57', 'ceiling', 'Wi-Fi 6E', 2022, 6, { '2.4': [2, 23], '5': [4, 28], '6': [4, 26] }, 5000, 'Tri-band 6E, 5 GbE.');
ap('Cisco', 'Meraki CW9166', 'ceiling', 'Wi-Fi 6E', 2022, 6, { '2.4': [4, 23], '5': [4, 27], '6': [2, 25] }, 2500, 'Catalyst Wi-Fi 6E, cloud managed.');
ap('Cisco', 'Meraki CW9178', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 24], '5': [4, 29], '6': [2, 27] }, 10000, 'Wi-Fi 7 flagship, 10G uplink.');
ap('Cisco', 'Business CBW150AX', 'ceiling', 'Wi-Fi 6', 2021, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Small-business Wi-Fi 6.');
ap('Cisco', 'Catalyst C9130AXI', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [4, 23], '5': [4, 27] }, 5000, 'Enterprise 4x4, mGig.');

/* -------------------------------------------------------------------- Ruckus */
ap('Ruckus', 'R350', 'ceiling', 'Wi-Fi 6', 2020, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'BeamFlex entry AP.');
ap('Ruckus', 'R550', 'ceiling', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 22], '5': [4, 27] }, 1000, 'Mid-range BeamFlex+.');
ap('Ruckus', 'R650', 'ceiling', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 23], '5': [4, 27] }, 2500, 'High-density BeamFlex+, 2.5 GbE.');
ap('Ruckus', 'R760', 'ceiling', 'Wi-Fi 6E', 2021, 6, { '2.4': [4, 23], '5': [4, 28], '6': [4, 26] }, 5000, 'Tri-band 6E, 5 GbE.');
ap('Ruckus', 'R770', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 24], '5': [4, 29], '6': [4, 27] }, 10000, 'Wi-Fi 7 flagship, 10G.');
ap('Ruckus', 'T350', 'outdoor', 'Wi-Fi 6', 2021, 8, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Outdoor BeamFlex AP, IP67.');
ap('Ruckus', 'T750', 'outdoor', 'Wi-Fi 6', 2021, 9, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'Outdoor high-density, 2.5 GbE.');

/* ------------------------------------------------------------------ EnGenius */
ap('EnGenius', 'ECW215', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Cloud-managed Wi-Fi 6 AP.');
ap('EnGenius', 'ECW230', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [2, 23], '5': [4, 27] }, 2500, '4x4 5 GHz, 2.5 GbE.');
ap('EnGenius', 'ECW336', 'ceiling', 'Wi-Fi 6E', 2022, 6, { '2.4': [2, 23], '5': [4, 28], '6': [2, 26] }, 2500, 'Tri-band 6E, 2.5 GbE.');
ap('EnGenius', 'ECW526', 'ceiling', 'Wi-Fi 6E', 2023, 7, { '2.4': [4, 24], '5': [4, 28], '6': [4, 26] }, 2500, 'High-power 6E.');
ap('EnGenius', 'ECW536', 'ceiling', 'Wi-Fi 7', 2024, 7, { '2.4': [4, 25], '5': [4, 29], '6': [4, 27] }, 10000, 'Wi-Fi 7 BE19000.');
ap('EnGenius', 'EWS850AP', 'outdoor', 'Wi-Fi 6', 2022, 10, { '2.4': [2, 25], '5': [2, 28] }, 2500, 'Outdoor directional, IP67.');

/* ---------------------------------------------------------------------- Zyxel */
ap('Zyxel', 'NWA50AX', 'ceiling', 'Wi-Fi 6', 2021, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'NebulaFlex entry AP.');
ap('Zyxel', 'NWA90AX', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'SMB dual-band.');
ap('Zyxel', 'NWA110AX', 'ceiling', 'Wi-Fi 6', 2022, 6, { '2.4': [2, 23], '5': [4, 27] }, 2500, '4x4 5 GHz, 2.5 GbE.');
ap('Zyxel', 'NWA130BE', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [2, 24], '5': [2, 28], '6': [2, 26] }, 2500, 'Wi-Fi 7 BE11000.');
ap('Zyxel', 'NWA220AX-6E', 'ceiling', 'Wi-Fi 6E', 2022, 6, { '2.4': [2, 23], '5': [4, 27], '6': [2, 25] }, 2500, 'Tri-band 6E.');
ap('Zyxel', 'WAX630S', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [4, 23], '5': [4, 27] }, 2500, 'High-density Wi-Fi 6.');

/* --------------------------------------------------------------- Grandstream */
ap('Grandstream', 'GWN7660', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Wi-Fi 6, self-hosted controller.');
ap('Grandstream', 'GWN7664', 'ceiling', 'Wi-Fi 6', 2022, 6, { '2.4': [4, 23], '5': [4, 27] }, 2500, '4x4, 2.5 GbE.');
ap('Grandstream', 'GWN7665', 'ceiling', 'Wi-Fi 6E', 2023, 6, { '2.4': [2, 23], '5': [4, 28], '6': [2, 26] }, 2500, 'Tri-band 6E.');
ap('Grandstream', 'GWN7670', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 24], '5': [4, 29], '6': [2, 27] }, 10000, 'Wi-Fi 7, 10G uplink.');

/* ------------------------------------------------------------------- Netgear */
ap('Netgear', 'WAX620', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [4, 26] }, 2500, 'Insight-managed 4x4 5 GHz.');
ap('Netgear', 'WAX630', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 24], '5': [4, 27] }, 2500, 'High-density tri-radio ready.');
ap('Netgear', 'WAX638E', 'ceiling', 'Wi-Fi 6E', 2022, 6, { '2.4': [4, 23], '5': [4, 27], '6': [2, 26] }, 2500, 'Wi-Fi 6E, 2.5 GbE.');
ap('Netgear', 'WBE750', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 24], '5': [4, 29], '6': [2, 27] }, 10000, 'Insight Wi-Fi 7, 10G.');
ap('Netgear', 'WBE710', 'ceiling', 'Wi-Fi 7', 2024, 5, { '2.4': [2, 23], '5': [2, 27], '6': [2, 25] }, 2500, 'BE9400 ceiling AP.');
ap('Netgear', 'Orbi RBKE963', 'desktop', 'Wi-Fi 6E', 2021, 6, { '2.4': [4, 27], '5': [4, 28], '6': [4, 26] }, 2500, 'Quad-band mesh, 2.5 GbE.');
ap('Netgear', 'Nighthawk RS700S', 'router', 'Wi-Fi 7', 2024, 7, { '2.4': [4, 29], '5': [4, 30], '6': [4, 28] }, 10000, 'BE19000 consumer router.');
ap('Netgear', 'Nighthawk RAXE500', 'router', 'Wi-Fi 6E', 2021, 6, { '2.4': [4, 27], '5': [4, 28], '6': [4, 26] }, 2500, 'AXE11000 tri-band router.');

/* ------------------------------------------------------------------ MikroTik */
ap('MikroTik', 'hAP ax2', 'router', 'Wi-Fi 6', 2022, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'RouterOS desktop AP, 5x GbE.');
ap('MikroTik', 'hAP ax3', 'router', 'Wi-Fi 6', 2023, 4, { '2.4': [2, 22], '5': [2, 25] }, 2500, '2.5 GbE RouterOS AP.');
ap('MikroTik', 'cAP ax', 'ceiling', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Ceiling 802.3af/at AP.');
ap('MikroTik', 'wAP ax', 'wall', 'Wi-Fi 6', 2023, 5, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Weatherproof wall AP.');
ap('MikroTik', 'Audience', 'desktop', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Mesh-capable desktop AP.');

/* --------------------------------------------------------------------- Huawei */
ap('Huawei', 'AirEngine 5761-11', 'ceiling', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Enterprise Wi-Fi 6.');
ap('Huawei', 'AirEngine 5762-12', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [2, 23], '5': [4, 27] }, 2500, '4x4 5 GHz, 2.5 GbE.');
ap('Huawei', 'AirEngine 6760-X1', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 24], '5': [4, 28] }, 5000, 'High-density, 5 GbE.');
ap('Huawei', 'AirEngine 8760-X1-PRO', 'ceiling', 'Wi-Fi 6', 2021, 7, { '2.4': [4, 25], '5': [4, 29] }, 10000, 'Flagship 12-radio architecture.');
ap('Huawei', 'Wi-Fi BE3 Pro', 'router', 'Wi-Fi 7', 2024, 5, { '2.4': [2, 26], '5': [2, 28], '6': [2, 26] }, 2500, 'Consumer BE3600 router.');

/* --------------------------------------------------------------------- Ruijie */
ap('Ruijie', 'RG-RAP2260(G)', 'ceiling', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Reyee cloud AP, 1 GbE.');
ap('Ruijie', 'RG-RAP2266', 'ceiling', 'Wi-Fi 6', 2023, 6, { '2.4': [2, 23], '5': [4, 27] }, 2500, '4x4 5 GHz, 2.5 GbE.');
ap('Ruijie', 'RG-RAP6262', 'outdoor', 'Wi-Fi 6', 2022, 8, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Outdoor IP68 AP.');
ap('Ruijie', 'RG-AP840-I', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 23], '5': [4, 27] }, 2500, 'Enterprise 4x4.');
ap('Ruijie', 'RG-AP880', 'ceiling', 'Wi-Fi 6E', 2022, 6, { '2.4': [4, 24], '5': [4, 28], '6': [4, 26] }, 5000, 'Tri-band 6E, 5 GbE.');

/* ------------------------------------------------------------------- Keenetic */
ap('Keenetic', 'Hero 4K', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 24], '5': [2, 26] }, 2500, 'KeeneticOS router, 2.5 GbE.');
ap('Keenetic', 'Giga (KN-1011)', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 24], '5': [2, 26] }, 2500, 'Flagship Gigabit router.');
ap('Keenetic', 'Peak (KN-2710)', 'router', 'Wi-Fi 6', 2023, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, '4x4 dual-band router.');
ap('Keenetic', 'Ultra (KN-1811)', 'router', 'Wi-Fi 6', 2023, 6, { '2.4': [4, 26], '5': [4, 29] }, 2500, 'High-power 4x4 router.');

/* ----------------------------------------------------------------------- ASUS */
ap('ASUS', 'RT-AX88U Pro', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [4, 26], '5': [4, 28] }, 2500, 'AX6000, 2.5G WAN.');
ap('ASUS', 'RT-AX86U Pro', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [4, 25], '5': [4, 27] }, 2500, 'AX5700 gaming router.');
ap('ASUS', 'GT-AX6000', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 26], '5': [4, 28] }, 2500, 'ROG Rapture dual 2.5G.');
ap('ASUS', 'RT-BE96U', 'router', 'Wi-Fi 7', 2023, 6, { '2.4': [4, 27], '5': [4, 29], '6': [4, 27] }, 10000, 'BE19000 tri-band, 10G.');
ap('ASUS', 'GT-BE98', 'router', 'Wi-Fi 7', 2024, 7, { '2.4': [4, 28], '5': [4, 30], '6': [4, 28] }, 10000, 'Quad-band BE25000 flagship.');
ap('ASUS', 'ZenWiFi BQ16', 'desktop', 'Wi-Fi 7', 2024, 6, { '2.4': [2, 26], '5': [4, 29], '6': [4, 27] }, 2500, 'Mesh unit with 6 GHz backhaul.');

/* --------------------------------------------------------------------- Xiaomi */
ap('Xiaomi', 'AX3000T', 'router', 'Wi-Fi 6', 2023, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'Affordable AX3000 router.');
ap('Xiaomi', 'AX6000', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 24], '5': [4, 27] }, 2500, '4x4 5 GHz, 2.5 GbE.');
ap('Xiaomi', 'BE7000', 'router', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 26], '5': [4, 28], '6': [2, 26] }, 2500, 'BE7000 tri-band.');
ap('Xiaomi', 'BE6500 Pro', 'router', 'Wi-Fi 7', 2024, 5, { '2.4': [2, 25], '5': [2, 27], '6': [2, 25] }, 2500, 'Mesh router with hub.');

/* ----------------------------------------------------------------------- eero */
ap('eero', 'eero Pro 6E', 'desktop', 'Wi-Fi 6E', 2022, 5, { '2.4': [2, 23], '5': [2, 25], '6': [2, 24] }, 1000, 'Tri-band mesh node.');
ap('eero', 'eero Max 7', 'desktop', 'Wi-Fi 7', 2023, 6, { '2.4': [2, 25], '5': [2, 27], '6': [2, 26] }, 2500, 'Wi-Fi 7 mesh, 2x 2.5G.');
ap('eero', 'eero 6+', 'desktop', 'Wi-Fi 6', 2022, 4, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'Budget mesh node.');

/* --------------------------------------------------------------------- Google */
ap('Google', 'Nest Wifi Pro', 'desktop', 'Wi-Fi 6E', 2022, 5, { '2.4': [2, 23], '5': [2, 25], '6': [2, 24] }, 1000, 'Tri-band mesh, Matter hub.');
ap('Google', 'Nest Wifi (router)', 'desktop', 'Wi-Fi 5', 2019, 4, { '2.4': [2, 21], '5': [2, 23] }, 1000, 'Legacy mesh router.');

/* -------------------------------------------------------------------- Linksys */
ap('Linksys', 'MX8500', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 26], '5': [4, 28] }, 2500, 'Velop AXE8400-class tri-band.');
ap('Linksys', 'Atlas Max 6E', 'router', 'Wi-Fi 6E', 2022, 6, { '2.4': [4, 26], '5': [4, 28], '6': [4, 26] }, 2500, 'Tri-band mesh router.');
ap('Linksys', 'Velop Pro 7', 'desktop', 'Wi-Fi 7', 2024, 5, { '2.4': [2, 24], '5': [2, 27], '6': [2, 25] }, 2500, 'Wi-Fi 7 mesh node.');

/* --------------------------------------------------------------------- D-Link */
ap('D-Link', 'DIR-X5460', 'router', 'Wi-Fi 6', 2020, 5, { '2.4': [4, 25], '5': [4, 27] }, 1000, 'AX5400 router.');
ap('D-Link', 'DIR-X6060', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 26], '5': [4, 28] }, 2500, 'AX6000, 2.5 GbE.');

/* ---------------------------------------------------------------------- Tenda */
ap('Tenda', 'AX3000', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'Budget AX3000 router.');
ap('Tenda', 'BE6', 'router', 'Wi-Fi 7', 2024, 5, { '2.4': [2, 24], '5': [2, 26], '6': [2, 24] }, 2500, 'BE6500 tri-band.');
ap('Tenda', 'BE12 Pro', 'router', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 26], '5': [4, 28], '6': [2, 26] }, 2500, 'BE12000 flagship.');

/* ------------------------------------------------------------------ MERCUSYS */
ap('MERCUSYS', 'Halo H80X', 'desktop', 'Wi-Fi 6', 2022, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Mesh unit, AX3000.');
ap('MERCUSYS', 'Halo H90X', 'desktop', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Mesh unit, AX6000.');
ap('MERCUSYS', 'MR70X', 'router', 'Wi-Fi 6', 2021, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Budget AX1800 router.');

/* ------------------------------------------------------------------- TRENDnet */
ap('TRENDnet', 'TEW-921DAP', 'ceiling', 'Wi-Fi 6', 2021, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'SMB ceiling AP.');
ap('TRENDnet', 'TEW-826DAP', 'ceiling', 'Wi-Fi 5', 2019, 4, { '2.4': [2, 21], '5': [2, 23] }, 1000, 'Wave 2 ceiling AP.');

/* -------------------------------------------------------------------- Cambium */
ap('Cambium', 'XV2-2', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'cnMaestro managed.');
ap('Cambium', 'XV2-21X', 'ceiling', 'Wi-Fi 6', 2022, 6, { '2.4': [2, 23], '5': [4, 27] }, 2500, '4x4 5 GHz, 2.5 GbE.');
ap('Cambium', 'XV2-23T', 'outdoor', 'Wi-Fi 6', 2022, 8, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Outdoor AP with sector antenna.');

/* --------------------------------------------------------------------- Extreme */
ap('Extreme', 'AP305C', 'ceiling', 'Wi-Fi 6', 2020, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Universal Wi-Fi 6 AP.');
ap('Extreme', 'AP4000', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 23], '5': [4, 27] }, 2500, 'High-density 4x4.');
ap('Extreme', 'AP5020', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 24], '5': [4, 29], '6': [4, 27] }, 10000, 'Wi-Fi 7 tri-band, 10G.');

/* ---------------------------------------------------------------- Juniper Mist */
ap('Juniper Mist', 'AP34', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Mist cloud-managed.');
ap('Juniper Mist', 'AP45', 'ceiling', 'Wi-Fi 6E', 2022, 6, { '2.4': [4, 23], '5': [4, 28], '6': [2, 26] }, 2500, 'Tri-band 6E, 2.5 GbE.');
ap('Juniper Mist', 'AP47', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [2, 24], '5': [4, 29], '6': [2, 27] }, 5000, 'Wi-Fi 7, 5 GbE.');
ap('Juniper Mist', 'AP63', 'outdoor', 'Wi-Fi 6', 2022, 8, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Outdoor IP67 AP.');

/* -------------------------------------------------------------------- Fortinet */
ap('Fortinet', 'FortiAP 231F', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'FortiGate-managed AP.');
ap('Fortinet', 'FortiAP 431F', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 23], '5': [4, 27] }, 2500, '4x4, 2.5 GbE.');
ap('Fortinet', 'FortiAP 441K', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 24], '5': [4, 29], '6': [2, 27] }, 5000, 'Wi-Fi 7 enterprise AP.');

/* ---------------------------------------------------------------------- Sophos */
ap('Sophos', 'AP6', 'ceiling', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Sophos Central managed.');
ap('Sophos', 'AP6 Pro', 'ceiling', 'Wi-Fi 6', 2022, 6, { '2.4': [2, 23], '5': [4, 27] }, 2500, '4x4 5 GHz, 2.5 GbE.');

/* ------------------------------------------------ catalogue expansion (v1.1) */

/* ---------------------------------------------------------------- Ubiquiti */
ap('Ubiquiti', 'UniFi U6+', 'ceiling', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Refresh of the U6 Lite, 1 GbE.');
ap('Ubiquiti', 'UniFi U6 Mesh Pro', 'outdoor', 'Wi-Fi 6', 2023, 6, { '2.4': [2, 23], '5': [4, 27] }, 1000, 'Weatherproof mesh AP.');
ap('Ubiquiti', 'UniFi U7 Lite', 'ceiling', 'Wi-Fi 7', 2025, 5, { '2.4': [2, 23], '5': [2, 26], '6': [2, 24] }, 2500, 'Entry Wi-Fi 7 ceiling AP.');
ap('Ubiquiti', 'UniFi U7 In-Wall', 'wall', 'Wi-Fi 7', 2025, 5, { '2.4': [2, 22], '5': [2, 25], '6': [2, 24] }, 2500, 'In-wall Wi-Fi 7 with switch ports.');
ap('Ubiquiti', 'UniFi U7 Pro XG', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [2, 24], '5': [4, 29], '6': [2, 27] }, 10000, 'Wi-Fi 7 with 10G uplink.');
ap('Ubiquiti', 'UniFi U7 Pro XGS', 'ceiling', 'Wi-Fi 7', 2025, 6, { '2.4': [4, 25], '5': [4, 30], '6': [4, 28] }, 10000, 'Flagship Wi-Fi 7, 10G.');
ap('Ubiquiti', 'UniFi U7 Enterprise', 'ceiling', 'Wi-Fi 7', 2025, 6, { '2.4': [4, 25], '5': [4, 30], '6': [4, 28] }, 10000, 'High-density tri-band Wi-Fi 7.');
ap('Ubiquiti', 'UniFi U6 Enterprise IW', 'wall', 'Wi-Fi 6E', 2023, 5, { '2.4': [2, 22], '5': [4, 27], '6': [2, 25] }, 2500, 'In-wall 6E AP with PoE passthrough.');
ap('Ubiquiti', 'UniFi Dream Router', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [4, 26] }, 1000, 'All-in-one gateway, AP and controller.');
ap('Ubiquiti', 'UniFi Dream Machine SE', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [4, 26] }, 2500, 'Gateway with 2.5G WAN and PoE.');
ap('Ubiquiti', 'UniFi Express', 'router', 'Wi-Fi 6', 2023, 4, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'Compact mesh gateway.');
ap('Ubiquiti', 'AmpliFi HD', 'router', 'Wi-Fi 5', 2017, 5, { '2.4': [3, 24], '5': [3, 26] }, 1000, 'Mesh router with LCD display.');

/* ------------------------------------------------------------------ TP-Link */
ap('TP-Link', 'Archer AX21', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX1800 budget router.');
ap('TP-Link', 'Archer AX23', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX1800, OneMesh.');
ap('TP-Link', 'Archer AX53', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 24], '5': [2, 26] }, 1000, 'AX3000 dual-band router.');
ap('TP-Link', 'Archer AX55', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 24], '5': [2, 26] }, 1000, 'AX3000, USB 3.0.');
ap('TP-Link', 'Archer AX73', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 25], '5': [4, 27] }, 1000, 'AX5400 4x4 router.');
ap('TP-Link', 'Archer AX90', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 26], '5': [4, 28] }, 2500, 'AX6600 tri-band.');
ap('TP-Link', 'Archer AX11000', 'router', 'Wi-Fi 6', 2020, 7, { '2.4': [4, 26], '5': [4, 29] }, 2500, 'Tri-band gaming router.');
ap('TP-Link', 'Archer AXE75', 'router', 'Wi-Fi 6E', 2022, 6, { '2.4': [4, 25], '5': [4, 27], '6': [4, 25] }, 2500, 'AXE5400 tri-band 6E.');
ap('TP-Link', 'Archer AXE16000', 'router', 'Wi-Fi 6E', 2022, 7, { '2.4': [4, 26], '5': [4, 29], '6': [4, 27] }, 10000, 'Quad-band 6E flagship.');
ap('TP-Link', 'Archer BE550', 'router', 'Wi-Fi 7', 2023, 6, { '2.4': [2, 25], '5': [2, 27], '6': [2, 25] }, 2500, 'BE9300 tri-band.');
ap('TP-Link', 'Archer BE6500', 'router', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 26], '5': [4, 28], '6': [2, 26] }, 2500, 'BE6500 dual-band variant.');
ap('TP-Link', 'Archer BE900', 'router', 'Wi-Fi 7', 2024, 7, { '2.4': [4, 27], '5': [4, 30], '6': [4, 28] }, 10000, 'BE24000 quad-band flagship.');
ap('TP-Link', 'Deco X20', 'desktop', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX1800 mesh unit.');
ap('TP-Link', 'Deco X50', 'desktop', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 24], '5': [2, 26] }, 1000, 'AX3000 mesh unit.');
ap('TP-Link', 'Deco X60', 'desktop', 'Wi-Fi 6', 2021, 6, { '2.4': [2, 24], '5': [4, 27] }, 1000, 'AX5400 mesh unit.');
ap('TP-Link', 'Deco X90', 'desktop', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'AX6600 tri-band mesh.');
ap('TP-Link', 'Deco XE75', 'desktop', 'Wi-Fi 6E', 2022, 6, { '2.4': [2, 24], '5': [2, 26], '6': [2, 25] }, 1000, 'AXE5400 6E mesh.');
ap('TP-Link', 'Deco XE200', 'desktop', 'Wi-Fi 6E', 2022, 7, { '2.4': [4, 26], '5': [4, 28], '6': [4, 26] }, 2500, 'AXE11000 flagship mesh.');
ap('TP-Link', 'Deco BE65', 'desktop', 'Wi-Fi 7', 2024, 6, { '2.4': [2, 25], '5': [2, 27], '6': [2, 25] }, 2500, 'BE11000 mesh unit.');
ap('TP-Link', 'Deco BE95', 'desktop', 'Wi-Fi 7', 2024, 7, { '2.4': [4, 26], '5': [4, 29], '6': [4, 27] }, 10000, 'BE33000 quad-band mesh.');

/* -------------------------------------------------------------------- Aruba */
ap('Aruba', 'Instant On AP11D', 'wall', 'Wi-Fi 5', 2019, 4, { '2.4': [2, 21], '5': [2, 23] }, 1000, 'In-wall Wave 2 AP.');
ap('Aruba', 'Campus AP-304', 'ceiling', 'Wi-Fi 5', 2016, 5, { '2.4': [2, 22], '5': [3, 25] }, 1000, 'Wave 2 campus AP.');
ap('Aruba', 'Campus AP-305', 'ceiling', 'Wi-Fi 5', 2016, 5, { '2.4': [2, 22], '5': [3, 25] }, 1000, 'Wave 2, 3x3 5 GHz.');
ap('Aruba', 'Campus AP-315', 'ceiling', 'Wi-Fi 5', 2016, 5, { '2.4': [4, 23], '5': [4, 26] }, 1000, '4x4 Wave 2.');
ap('Aruba', 'Campus AP-325', 'ceiling', 'Wi-Fi 5', 2016, 6, { '2.4': [4, 23], '5': [4, 27] }, 1000, 'High-power 4x4 Wave 2.');
ap('Aruba', 'Campus AP-335', 'ceiling', 'Wi-Fi 5', 2017, 6, { '2.4': [4, 24], '5': [4, 27] }, 1000, 'Wave 2 with Bluetooth.');
ap('Aruba', 'Campus AP-345', 'ceiling', 'Wi-Fi 5', 2018, 6, { '2.4': [4, 24], '5': [4, 28] }, 2500, 'Flagship Wave 2, 2.5 GbE.');
ap('Aruba', 'Campus AP-505', 'ceiling', 'Wi-Fi 6', 2019, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Wi-Fi 6 entry campus.');
ap('Aruba', 'Campus AP-555', 'ceiling', 'Wi-Fi 6', 2019, 6, { '2.4': [4, 24], '5': [4, 28] }, 5000, 'High-density 4x4, 5 GbE.');
ap('Aruba', 'Campus AP-575', 'outdoor', 'Wi-Fi 6', 2020, 8, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'Outdoor IP67 campus AP.');

/* -------------------------------------------------------------------- Cisco */
ap('Cisco', 'Meraki MR20', 'ceiling', 'Wi-Fi 5', 2018, 4, { '2.4': [2, 20], '5': [2, 23] }, 1000, 'Entry cloud-managed AP.');
ap('Cisco', 'Meraki MR30H', 'wall', 'Wi-Fi 5', 2018, 4, { '2.4': [2, 20], '5': [2, 23] }, 1000, 'In-room wall AP with switch.');
ap('Cisco', 'Meraki MR44', 'ceiling', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 22], '5': [4, 26] }, 2500, 'Wi-Fi 6 4x4 5 GHz.');
ap('Cisco', 'Meraki MR45', 'ceiling', 'Wi-Fi 6', 2019, 6, { '2.4': [4, 23], '5': [4, 27] }, 2500, 'High-density Wi-Fi 6.');
ap('Cisco', 'Meraki MR55', 'ceiling', 'Wi-Fi 6', 2019, 6, { '2.4': [4, 24], '5': [4, 28] }, 5000, 'Flagship 8x8 5 GHz.');
ap('Cisco', 'Meraki MR76', 'outdoor', 'Wi-Fi 6', 2020, 8, { '2.4': [2, 24], '5': [2, 27] }, 1000, 'Outdoor IP67 AP.');
ap('Cisco', 'Meraki MR86', 'outdoor', 'Wi-Fi 6', 2020, 9, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'Outdoor high-density.');
ap('Cisco', 'Meraki CW9162', 'ceiling', 'Wi-Fi 6E', 2022, 5, { '2.4': [2, 22], '5': [2, 25], '6': [2, 24] }, 2500, 'Entry Catalyst 6E.');
ap('Cisco', 'Meraki CW9164', 'ceiling', 'Wi-Fi 6E', 2022, 6, { '2.4': [4, 23], '5': [4, 27], '6': [2, 25] }, 5000, 'Catalyst 6E 4x4.');
ap('Cisco', 'Catalyst C9136I', 'ceiling', 'Wi-Fi 6E', 2021, 6, { '2.4': [4, 23], '5': [4, 27], '6': [4, 26] }, 5000, 'Flagship 6E with 5 GbE.');

/* ------------------------------------------------------------------- Ruckus */
ap('Ruckus', 'R310', 'ceiling', 'Wi-Fi 5', 2016, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Entry BeamFlex Wave 2.');
ap('Ruckus', 'R510', 'ceiling', 'Wi-Fi 6', 2019, 5, { '2.4': [2, 22], '5': [4, 26] }, 1000, 'Mid-range Wi-Fi 6.');
ap('Ruckus', 'R610', 'ceiling', 'Wi-Fi 6', 2019, 5, { '2.4': [4, 23], '5': [4, 27] }, 1000, '4x4 Wi-Fi 6.');
ap('Ruckus', 'R710', 'ceiling', 'Wi-Fi 6', 2019, 6, { '2.4': [4, 24], '5': [4, 28] }, 2500, 'High-end Wi-Fi 6.');
ap('Ruckus', 'R730', 'ceiling', 'Wi-Fi 6', 2019, 6, { '2.4': [4, 24], '5': [4, 29] }, 5000, 'Flagship 8x8, 5 GbE.');
ap('Ruckus', 'R750', 'ceiling', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 24], '5': [4, 29] }, 5000, 'High-density Wi-Fi 6.');
ap('Ruckus', 'R850', 'ceiling', 'Wi-Fi 6', 2021, 7, { '2.4': [4, 25], '5': [4, 30] }, 5000, 'Flagship 8x8 high power.');
ap('Ruckus', 'T310', 'outdoor', 'Wi-Fi 5', 2017, 8, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Outdoor Wave 2.');
ap('Ruckus', 'T610', 'outdoor', 'Wi-Fi 6', 2019, 8, { '2.4': [2, 24], '5': [4, 27] }, 1000, 'Outdoor Wi-Fi 6.');
ap('Ruckus', 'T710', 'outdoor', 'Wi-Fi 6', 2019, 9, { '2.4': [4, 25], '5': [4, 29] }, 2500, 'Outdoor high-density.');

/* ----------------------------------------------------------------- EnGenius */
ap('EnGenius', 'EAP1250', 'ceiling', 'Wi-Fi 5', 2017, 4, { '2.4': [2, 21], '5': [2, 23] }, 1000, 'Wave 2 ceiling AP.');
ap('EnGenius', 'EAP1300', 'ceiling', 'Wi-Fi 5', 2018, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Wave 2 with mesh.');
ap('EnGenius', 'ECW115', 'ceiling', 'Wi-Fi 6', 2021, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Cloud entry Wi-Fi 6.');
ap('EnGenius', 'ECW160', 'ceiling', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'SMB Wi-Fi 6.');
ap('EnGenius', 'ECW220', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [4, 26] }, 1000, '4x4 5 GHz cloud AP.');
ap('EnGenius', 'ECW260', 'outdoor', 'Wi-Fi 6', 2021, 8, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Outdoor cloud AP.');
ap('EnGenius', 'EWS356', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Managed Wi-Fi 6.');
ap('EnGenius', 'EWS860AP', 'outdoor', 'Wi-Fi 5', 2018, 10, { '2.4': [2, 24], '5': [2, 26] }, 1000, 'Outdoor directional AP.');

/* -------------------------------------------------------------------- Zyxel */
ap('Zyxel', 'NWA55AXE', 'outdoor', 'Wi-Fi 6', 2022, 6, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Outdoor Nebula AP.');
ap('Zyxel', 'NWA210AX', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 24], '5': [4, 28] }, 2500, '4x4 high-density.');
ap('Zyxel', 'NWA220BE', 'ceiling', 'Wi-Fi 7', 2024, 6, { '2.4': [2, 24], '5': [2, 27], '6': [2, 26] }, 2500, 'BE6500 Nebula AP.');
ap('Zyxel', 'WAX510D', 'ceiling', 'Wi-Fi 6', 2020, 5, { '2.4': [4, 23], '5': [4, 27] }, 1000, 'Wi-Fi 6 4x4.');
ap('Zyxel', 'WAX610D', 'ceiling', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 24], '5': [4, 27] }, 2500, 'High-density 4x4.');
ap('Zyxel', 'WAX650S', 'ceiling', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 25], '5': [4, 29] }, 5000, 'Flagship 8x8.');
ap('Zyxel', 'WAC500', 'ceiling', 'Wi-Fi 5', 2018, 5, { '2.4': [4, 23], '5': [4, 25] }, 1000, 'Wave 2 4x4.');
ap('Zyxel', 'WAC6303D-S', 'ceiling', 'Wi-Fi 5', 2017, 6, { '2.4': [4, 24], '5': [4, 27] }, 1000, 'High-end Wave 2.');

/* --------------------------------------------------------------- Grandstream */
ap('Grandstream', 'GWN7600', 'ceiling', 'Wi-Fi 5', 2017, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Wave 2 ceiling AP.');
ap('Grandstream', 'GWN7605', 'outdoor', 'Wi-Fi 5', 2019, 6, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Outdoor Wave 2.');
ap('Grandstream', 'GWN7610', 'ceiling', 'Wi-Fi 5', 2017, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Mid-range Wave 2.');
ap('Grandstream', 'GWN7615', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Wi-Fi 6 ceiling AP.');
ap('Grandstream', 'GWN7620', 'ceiling', 'Wi-Fi 5', 2019, 5, { '2.4': [4, 23], '5': [4, 26] }, 1000, '4x4 Wave 2.');
ap('Grandstream', 'GWN7630', 'ceiling', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 24], '5': [4, 27] }, 1000, '4x4 Wi-Fi 6.');
ap('Grandstream', 'GWN7650', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 24], '5': [4, 28] }, 2500, 'High-density 4x4.');
ap('Grandstream', 'GWN7662', 'ceiling', 'Wi-Fi 6E', 2023, 6, { '2.4': [2, 23], '5': [4, 28], '6': [2, 26] }, 2500, 'Tri-band 6E AP.');

/* ------------------------------------------------------------------ Netgear */
ap('Netgear', 'Nighthawk RAX20', 'router', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'AX1800 router.');
ap('Netgear', 'Nighthawk RAX40', 'router', 'Wi-Fi 6', 2019, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX3000 router.');
ap('Netgear', 'Nighthawk RAX50', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 24], '5': [4, 26] }, 1000, 'AX5400 router.');
ap('Netgear', 'Nighthawk RAX70', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 25], '5': [4, 27] }, 2500, 'AX6600 tri-band.');
ap('Netgear', 'Nighthawk RAX80', 'router', 'Wi-Fi 6', 2019, 7, { '2.4': [4, 26], '5': [4, 28] }, 2500, 'AX6000 8x8.');
ap('Netgear', 'Nighthawk RAX120', 'router', 'Wi-Fi 6', 2019, 7, { '2.4': [4, 26], '5': [4, 29] }, 5000, 'AX6000 with 5G port.');
ap('Netgear', 'Nighthawk RAX200', 'router', 'Wi-Fi 6', 2019, 7, { '2.4': [4, 27], '5': [4, 29] }, 2500, 'AX11000 tri-band.');
ap('Netgear', 'Nighthawk XR500', 'router', 'Wi-Fi 5', 2017, 6, { '2.4': [4, 25], '5': [4, 27] }, 1000, 'Pro Gaming Wave 2.');
ap('Netgear', 'Nighthawk XR700', 'router', 'Wi-Fi 5', 2018, 7, { '2.4': [4, 26], '5': [4, 28] }, 1000, 'AD7200 gaming router.');
ap('Netgear', 'Nighthawk XR1000', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 25], '5': [4, 27] }, 1000, 'AX5400 gaming router.');
ap('Netgear', 'Orbi RBK50', 'desktop', 'Wi-Fi 5', 2016, 6, { '2.4': [4, 24], '5': [4, 26] }, 1000, 'AC3000 mesh kit.');
ap('Netgear', 'Orbi RBK753', 'desktop', 'Wi-Fi 6', 2020, 6, { '2.4': [2, 24], '5': [4, 27] }, 1000, 'AX4200 mesh kit.');
ap('Netgear', 'Orbi RBK852', 'desktop', 'Wi-Fi 6', 2019, 7, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'AX6000 mesh kit.');
ap('Netgear', 'WAX610', 'ceiling', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Insight Wi-Fi 6 AP.');
ap('Netgear', 'CAX80', 'router', 'Wi-Fi 6', 2021, 7, { '2.4': [4, 26], '5': [4, 28] }, 2500, 'AX6000 cable modem router.');

/* ----------------------------------------------------------------- MikroTik */
ap('MikroTik', 'hAP ac2', 'router', 'Wi-Fi 5', 2018, 4, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'Dual-band RouterOS AP.');
ap('MikroTik', 'hAP ac3', 'router', 'Wi-Fi 5', 2020, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'Dual-band with 5 GbE.');
ap('MikroTik', 'hAP ax lite', 'router', 'Wi-Fi 6', 2023, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Compact Wi-Fi 6 router.');
ap('MikroTik', 'cAP ac', 'ceiling', 'Wi-Fi 5', 2017, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Ceiling Wave 2 AP.');
ap('MikroTik', 'cAP lite', 'ceiling', 'Wi-Fi 5', 2016, 3, { '2.4': [2, 20], '5': [2, 22] }, 100, 'Budget 2.4/5 GHz ceiling AP.');
ap('MikroTik', 'wAP ac', 'wall', 'Wi-Fi 5', 2017, 6, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Weatherproof wall AP.');
ap('MikroTik', 'Chateau 5G', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 26] }, 2500, '5G CPE router with Wi-Fi 6.');
ap('MikroTik', 'Chateau LTE12', 'router', 'Wi-Fi 5', 2020, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'LTE Cat12 router.');
ap('MikroTik', 'RB4011iGS+5HacQ2HnD', 'router', 'Wi-Fi 5', 2019, 6, { '2.4': [4, 23], '5': [4, 27] }, 2500, 'Powerful RouterOS router.');
ap('MikroTik', 'mAP lite', 'desktop', 'Wi-Fi 5', 2015, 2, { '2.4': [2, 19] }, 100, 'Pocket 2.4 GHz AP.');
ap('MikroTik', 'LHG 5', 'outdoor', 'Wi-Fi 5', 2017, 14, { '5': [2, 32] }, 1000, 'Directional outdoor CPE.');

/* ------------------------------------------------------------------- Huawei */
ap('Huawei', 'Wi-Fi AX2', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX3000 router.');
ap('Huawei', 'Wi-Fi AX3', 'router', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX3000 dual-band.');
ap('Huawei', 'Wi-Fi AX3 Pro', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 24], '5': [4, 27] }, 1000, 'AX3000 high-power.');
ap('Huawei', 'Wi-Fi AX6', 'router', 'Wi-Fi 6', 2022, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'AX7200 tri-band.');
ap('Huawei', 'Wi-Fi BE3', 'router', 'Wi-Fi 7', 2024, 5, { '2.4': [2, 25], '5': [2, 27], '6': [2, 25] }, 2500, 'BE3600 router.');
ap('Huawei', 'Wi-Fi BE7', 'router', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 26], '5': [4, 28], '6': [4, 26] }, 2500, 'BE6500 tri-band.');
ap('Huawei', 'Wi-Fi BE7 Pro', 'router', 'Wi-Fi 7', 2024, 7, { '2.4': [4, 27], '5': [4, 29], '6': [4, 27] }, 10000, 'BE6500 Pro with 2.5G ports.');
ap('Huawei', 'WS5200', 'router', 'Wi-Fi 5', 2018, 5, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'AC1200 router.');
ap('Huawei', 'WS7200', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 24], '5': [4, 27] }, 1000, 'AX3 Pro sibling.');
ap('Huawei', 'AirEngine 5761-21', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 24], '5': [4, 28] }, 2500, 'Enterprise 4x4 AP.');
ap('Huawei', 'AirEngine 5762-16W', 'wall', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'In-wall enterprise AP.');
ap('Huawei', 'AirEngine 6760-X1E', 'ceiling', 'Wi-Fi 6E', 2022, 7, { '2.4': [4, 25], '5': [4, 29], '6': [4, 27] }, 10000, 'Tri-band 6E flagship.');

/* ------------------------------------------------------------------- Ruijie */
ap('Ruijie', 'RG-RAP1200(F)', 'wall', 'Wi-Fi 5', 2020, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'In-wall Reyee AP.');
ap('Ruijie', 'RG-RAP1260(G)', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Reyee Wi-Fi 6 AP.');
ap('Ruijie', 'RG-RAP2200(E)', 'ceiling', 'Wi-Fi 5', 2019, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Wave 2 ceiling AP.');
ap('Ruijie', 'RG-RAP2260(E)', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 23], '5': [4, 27] }, 2500, '4x4 Reyee AP.');
ap('Ruijie', 'RG-RAP6260', 'outdoor', 'Wi-Fi 6', 2022, 8, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Outdoor Reyee AP.');
ap('Ruijie', 'RG-AP820-L', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 23], '5': [4, 27] }, 2500, 'Enterprise 4x4.');
ap('Ruijie', 'RG-AP840-L', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 24], '5': [4, 28] }, 5000, 'High-density enterprise.');
ap('Ruijie', 'RG-AP680', 'outdoor', 'Wi-Fi 6', 2021, 9, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'Outdoor high-density.');

/* ----------------------------------------------------------------- Keenetic */
ap('Keenetic', 'Extra (KN-1711)', 'router', 'Wi-Fi 5', 2019, 5, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'AC1300 router.');
ap('Keenetic', 'Air (KN-1611)', 'router', 'Wi-Fi 5', 2019, 4, { '2.4': [2, 21], '5': [2, 23] }, 1000, 'AC1300 compact router.');
ap('Keenetic', 'City (KN-1511)', 'router', 'Wi-Fi 5', 2019, 5, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'AC1300 router.');
ap('Keenetic', 'Start (KN-1111)', 'router', 'Wi-Fi 5', 2019, 4, { '2.4': [2, 21], '5': [2, 23] }, 1000, 'AC1200 router.');
ap('Keenetic', '4G (KN-1211)', 'router', 'Wi-Fi 5', 2020, 4, { '2.4': [2, 21], '5': [2, 23] }, 1000, '4G LTE router.');
ap('Keenetic', 'LTE (KN-2211)', 'router', 'Wi-Fi 5', 2020, 5, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'LTE Cat4 router.');
ap('Keenetic', 'Speedster (KN-3010)', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 25] }, 2500, 'AX1800 with 2.5G WAN.');
ap('Keenetic', 'Viva (KN-1910)', 'router', 'Wi-Fi 5', 2019, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'AC1300 with SFP.');
ap('Keenetic', 'Hopper (KN-3810)', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 24], '5': [4, 27] }, 2500, 'AX3000 flagship.');
ap('Keenetic', 'Titan (KN-1810)', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'High-power AX3000.');

/* --------------------------------------------------------------------- ASUS */
ap('ASUS', 'RT-AX55', 'router', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX1800 router.');
ap('ASUS', 'RT-AX57', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'AX3000 router.');
ap('ASUS', 'RT-AX58U', 'router', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 24], '5': [2, 26] }, 1000, 'AX3000 dual-band.');
ap('ASUS', 'RT-AX68U', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 25], '5': [4, 27] }, 1000, 'AX2700 4x4.');
ap('ASUS', 'RT-AX82U', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 25], '5': [4, 27] }, 1000, 'AX5400 gaming.');
ap('ASUS', 'RT-AX86U', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'AX5700 gaming.');
ap('ASUS', 'RT-AX88U', 'router', 'Wi-Fi 6', 2019, 6, { '2.4': [4, 26], '5': [4, 28] }, 1000, 'AX6000 8x8.');
ap('ASUS', 'RT-AX89X', 'router', 'Wi-Fi 6', 2019, 7, { '2.4': [4, 26], '5': [4, 29] }, 10000, 'AX6000 dual 10G.');
ap('ASUS', 'RT-AX11000', 'router', 'Wi-Fi 6', 2019, 7, { '2.4': [4, 26], '5': [4, 29] }, 2500, 'Tri-band AX11000.');
ap('ASUS', 'RT-AXE7800', 'router', 'Wi-Fi 6E', 2022, 6, { '2.4': [4, 25], '5': [4, 27], '6': [4, 25] }, 2500, 'Tri-band 6E.');
ap('ASUS', 'RT-AXE16000', 'router', 'Wi-Fi 6E', 2022, 7, { '2.4': [4, 26], '5': [4, 29], '6': [4, 27] }, 10000, 'Quad-band 6E flagship.');
ap('ASUS', 'GT-AX11000', 'router', 'Wi-Fi 6', 2019, 7, { '2.4': [4, 27], '5': [4, 30] }, 2500, 'ROG Rapture tri-band.');
ap('ASUS', 'GT-AXE16000', 'router', 'Wi-Fi 6E', 2022, 7, { '2.4': [4, 27], '5': [4, 30], '6': [4, 28] }, 10000, 'ROG quad-band 6E.');
ap('ASUS', 'RT-BE86U', 'router', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 26], '5': [4, 29], '6': [2, 27] }, 10000, 'BE6800 Wi-Fi 7.');
ap('ASUS', 'ZenWiFi XT8', 'desktop', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 25], '5': [4, 27] }, 2500, 'AX6600 mesh kit.');

/* ------------------------------------------------------------------- Xiaomi */
ap('Xiaomi', 'Router AX1500', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'Entry AX1500.');
ap('Xiaomi', 'Router AX1800', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX1800 router.');
ap('Xiaomi', 'Router AX3000', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'AX3000 router.');
ap('Xiaomi', 'Router AX3200', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 24], '5': [4, 26] }, 1000, 'AX3200 4x4.');
ap('Xiaomi', 'Router AX3600', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 25], '5': [4, 27] }, 1000, 'AX3600 with AIoT antenna.');
ap('Xiaomi', 'Router AX9000', 'router', 'Wi-Fi 6', 2021, 7, { '2.4': [4, 26], '5': [4, 29] }, 2500, 'Tri-band flagship.');
ap('Xiaomi', 'Redmi Router AX3000', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'Redmi AX3000.');
ap('Xiaomi', 'Redmi Router AX5400', 'router', 'Wi-Fi 6', 2022, 6, { '2.4': [4, 24], '5': [4, 27] }, 2500, 'Redmi AX5400.');
ap('Xiaomi', 'Redmi Router AX6000', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'Redmi AX6000.');
ap('Xiaomi', 'Mesh System AX3000', 'desktop', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'Mesh unit, AX3000.');
ap('Xiaomi', 'Router BE5000', 'router', 'Wi-Fi 7', 2024, 5, { '2.4': [2, 25], '5': [2, 27], '6': [2, 25] }, 2500, 'BE5000 tri-band.');
ap('Xiaomi', 'Router BE10000', 'router', 'Wi-Fi 7', 2024, 7, { '2.4': [4, 27], '5': [4, 30], '6': [4, 28] }, 10000, 'Flagship BE10000.');

/* --------------------------------------------------------- mesh and others */
ap('eero', 'eero 6', 'desktop', 'Wi-Fi 6', 2020, 4, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'AX1800 mesh node.');
ap('eero', 'eero Pro 6', 'desktop', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 23], '5': [4, 26] }, 1000, 'Tri-band AX4200 mesh.');
ap('eero', 'eero 6E', 'desktop', 'Wi-Fi 6E', 2021, 5, { '2.4': [2, 22], '5': [2, 25], '6': [2, 24] }, 1000, '6E mesh node.');
ap('eero', 'eero PoE 6', 'ceiling', 'Wi-Fi 6', 2023, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'PoE ceiling mesh AP.');
ap('Google', 'Nest Wifi (router)', 'router', 'Wi-Fi 5', 2019, 4, { '2.4': [2, 21], '5': [2, 23] }, 1000, 'AC2200 mesh router.');
ap('Google', 'Google Wifi', 'desktop', 'Wi-Fi 5', 2016, 4, { '2.4': [2, 20], '5': [2, 22] }, 1000, 'AC1200 mesh node.');
ap('Linksys', 'MX4200', 'desktop', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 23], '5': [4, 26] }, 1000, 'Velop AX4200 mesh.');
ap('Linksys', 'MX5300', 'desktop', 'Wi-Fi 6', 2019, 6, { '2.4': [4, 24], '5': [4, 27] }, 2500, 'Velop AX5300.');
ap('Linksys', 'WHW0303', 'desktop', 'Wi-Fi 5', 2018, 5, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'Velop AC6600 kit.');
ap('Linksys', 'MR9600', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 25], '5': [4, 27] }, 2500, 'Max-Stream AX6000.');
ap('D-Link', 'DIR-878', 'router', 'Wi-Fi 5', 2018, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AC1900 router.');
ap('D-Link', 'DIR-882', 'router', 'Wi-Fi 5', 2018, 5, { '2.4': [4, 24], '5': [4, 26] }, 1000, 'AC2600 4x4.');
ap('D-Link', 'DIR-1960', 'router', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX1800 router.');
ap('D-Link', 'DIR-2150', 'router', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 24], '5': [2, 26] }, 1000, 'AX3000 router.');
ap('D-Link', 'DIR-2660', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 24], '5': [4, 26] }, 1000, 'AX2600 4x4.');
ap('D-Link', 'DIR-3060', 'router', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 25], '5': [4, 27] }, 2500, 'AX3000 with 2.5G.');
ap('D-Link', 'DIR-X1560', 'router', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'AX1500 router.');
ap('D-Link', 'COVR-X1870', 'desktop', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX1800 mesh kit.');
ap('Tenda', 'AC23', 'router', 'Wi-Fi 5', 2019, 5, { '2.4': [4, 24], '5': [4, 26] }, 1000, 'AC2100 4x4.');
ap('Tenda', 'AX12', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX3000 router.');
ap('Tenda', 'AX1803', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'AX1800 router.');
ap('Tenda', 'MW6', 'desktop', 'Wi-Fi 5', 2018, 4, { '2.4': [2, 21], '5': [2, 23] }, 1000, 'AC1200 mesh kit.');
ap('Tenda', 'Nova MX12', 'desktop', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX3000 mesh kit.');
ap('MERCUSYS', 'MR30G', 'router', 'Wi-Fi 5', 2020, 4, { '2.4': [2, 21], '5': [2, 23] }, 1000, 'AC1200 router.');
ap('MERCUSYS', 'MR60X', 'router', 'Wi-Fi 6', 2021, 4, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'AX1500 router.');
ap('MERCUSYS', 'MR80X', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX3000 router.');
ap('MERCUSYS', 'Halo H70X', 'desktop', 'Wi-Fi 6', 2022, 4, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'AX1800 mesh unit.');
ap('TRENDnet', 'TEW-821DAP', 'ceiling', 'Wi-Fi 5', 2018, 4, { '2.4': [2, 21], '5': [2, 23] }, 1000, 'Wave 2 PoE AP.');
ap('TRENDnet', 'TEW-825DAP', 'ceiling', 'Wi-Fi 5', 2019, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Wave 2 4x4.');
ap('TRENDnet', 'TEW-929DRU', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX1800 router.');
ap('Cambium', 'XV2-2T', 'outdoor', 'Wi-Fi 6', 2021, 8, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'Outdoor Wi-Fi 6.');
ap('Cambium', 'XV2-22H', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Hotel / MDU AP.');
ap('Cambium', 'XV3-8', 'ceiling', 'Wi-Fi 6', 2020, 7, { '2.4': [4, 24], '5': [4, 28] }, 5000, 'High-density tri-radio.');
ap('Extreme', 'AP410C', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [4, 26] }, 2500, 'Universal Wi-Fi 6.');
ap('Extreme', 'AP460C', 'outdoor', 'Wi-Fi 6', 2021, 8, { '2.4': [4, 24], '5': [4, 27] }, 2500, 'Outdoor IP67.');
ap('Extreme', 'AP510C', 'ceiling', 'Wi-Fi 6E', 2022, 6, { '2.4': [4, 23], '5': [4, 27], '6': [2, 25] }, 5000, 'Tri-band 6E.');
ap('Juniper Mist', 'AP24', 'wall', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [4, 26] }, 1000, 'Wall-plate Wi-Fi 6.');
ap('Juniper Mist', 'AP32', 'ceiling', 'Wi-Fi 6', 2020, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Entry Mist AP.');
ap('Juniper Mist', 'AP43', 'ceiling', 'Wi-Fi 6', 2020, 6, { '2.4': [4, 23], '5': [4, 27] }, 2500, 'High-density Mist AP.');
ap('Fortinet', 'FortiAP 221E', 'ceiling', 'Wi-Fi 6', 2019, 4, { '2.4': [2, 21], '5': [2, 24] }, 1000, 'Entry FortiAP.');
ap('Fortinet', 'FortiAP 234F', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [4, 26] }, 1000, '4x4 5 GHz FortiAP.');
ap('Fortinet', 'FortiAP 431G', 'ceiling', 'Wi-Fi 6E', 2023, 6, { '2.4': [4, 24], '5': [4, 28], '6': [2, 26] }, 5000, 'Tri-band 6E FortiAP.');
ap('Fortinet', 'FortiAP 433F', 'ceiling', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 24], '5': [4, 28] }, 2500, 'High-density 4x4.');
ap('Sophos', 'AP6 420', 'ceiling', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 22], '5': [4, 26] }, 2500, 'Sophos AP6 4x4.');
ap('Sophos', 'AP6 840E', 'ceiling', 'Wi-Fi 6E', 2022, 7, { '2.4': [4, 24], '5': [4, 28], '6': [4, 26] }, 5000, 'Flagship 6E AP.');

/* ------------------------------------------------------- routers, new brands */
ap('AVM', 'FRITZ!Box 7590 AX', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'DSL flagship with 2.5G LAN.');
ap('AVM', 'FRITZ!Box 7530 AX', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'DSL Wi-Fi 6 router.');
ap('AVM', 'FRITZ!Box 5590 Fiber', 'router', 'Wi-Fi 6', 2022, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'Fiber router, Wi-Fi 6.');
ap('AVM', 'FRITZ!Box 4060', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [4, 24], '5': [4, 27] }, 2500, 'Tri-band mesh repeater/router.');
ap('AVM', 'FRITZ!Box 6660 Cable', 'router', 'Wi-Fi 6', 2020, 5, { '2.4': [2, 23], '5': [2, 25] }, 2500, 'Cable router with 2.5G.');
ap('AVM', 'FRITZ!Box 7690', 'router', 'Wi-Fi 7', 2024, 7, { '2.4': [4, 26], '5': [4, 29], '6': [4, 27] }, 2500, 'Wi-Fi 7 DSL flagship.');
ap('AVM', 'FRITZ!Box 4050', 'router', 'Wi-Fi 6', 2023, 5, { '2.4': [2, 24], '5': [2, 26] }, 2500, 'Budget Wi-Fi 6 router.');
ap('AVM', 'FRITZ!Box 7520', 'router', 'Wi-Fi 5', 2019, 5, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'DSL AC1300 router.');
ap('DrayTek', 'Vigor 2866ax', 'router', 'Wi-Fi 6', 2022, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'SMB DSL router, AX6000.');
ap('DrayTek', 'Vigor 2927ax', 'router', 'Wi-Fi 6', 2022, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'VDSL2 / Ethernet router.');
ap('DrayTek', 'Vigor 2766ax', 'router', 'Wi-Fi 6', 2022, 6, { '2.4': [4, 25], '5': [4, 28] }, 2500, 'G.Fast router.');
ap('DrayTek', 'Vigor 2135ax', 'router', 'Wi-Fi 6', 2023, 5, { '2.4': [2, 23], '5': [2, 26] }, 1000, 'AX3000 SMB router.');
ap('DrayTek', 'Vigor 2620Ln', 'router', 'Wi-Fi 5', 2019, 5, { '2.4': [2, 21], '5': [2, 23] }, 1000, 'ADSL/VDSL router.');
ap('DrayTek', 'Vigor 167', 'router', 'Wi-Fi 5', 2018, 3, { '2.4': [2, 20] }, 100, 'Compact 2.4 GHz router.');
ap('DrayTek', 'Vigor 2765ax', 'router', 'Wi-Fi 6', 2022, 6, { '2.4': [4, 24], '5': [4, 27] }, 2500, 'Supervectoring router.');
ap('DrayTek', 'Vigor 3910', 'router', 'Wi-Fi 6', 2023, 6, { '2.4': [4, 25], '5': [4, 28] }, 10000, '10G SMB router.');
ap('ZTE', 'MC888', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [2, 25] }, 2500, '5G CPE, AX3600.');
ap('ZTE', 'MC889', 'router', 'Wi-Fi 7', 2024, 6, { '2.4': [4, 25], '5': [4, 28], '6': [2, 26] }, 2500, '5G CPE with Wi-Fi 7.');
ap('ZTE', 'H298A', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'GPON ONT router.');
ap('ZTE', 'H3601P', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'Mesh ONT router.');
ap('ZTE', 'H388X', 'router', 'Wi-Fi 6', 2021, 6, { '2.4': [4, 24], '5': [4, 26] }, 1000, 'High-end GPON router.');
ap('ZTE', 'E2637', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 24] }, 1000, 'LTE router.');
ap('H3C', 'Magic NX30', 'router', 'Wi-Fi 6', 2022, 5, { '2.4': [2, 23], '5': [2, 25] }, 1000, 'AX3000 consumer router.');
ap('H3C', 'Magic NX54', 'router', 'Wi-Fi 6', 2023, 6, { '2.4': [4, 24], '5': [4, 27] }, 2500, 'AX5400 router.');
ap('H3C', 'Magic BX54', 'router', 'Wi-Fi 6', 2022, 6, { '2.4': [4, 24], '5': [4, 27] }, 2500, 'AX5400 mesh router.');
ap('H3C', 'Magic R365', 'router', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'AX3000 router.');
ap('H3C', 'WA6320', 'ceiling', 'Wi-Fi 6', 2021, 5, { '2.4': [2, 22], '5': [2, 25] }, 1000, 'Enterprise ceiling AP.');
ap('H3C', 'WA6630X', 'ceiling', 'Wi-Fi 6', 2022, 7, { '2.4': [4, 24], '5': [4, 28] }, 5000, 'High-density enterprise AP.');

export const AP_PRESETS = presets;
export const PRESET_COUNT = presets.length;

const byId = new Map(presets.map((p) => [p.id, p]));
export const presetById = (id) => byId.get(id) ?? presets[0];

export const VENDORS = [...new Set(presets.map((p) => p.vendor))]
  .sort((a, b) => a.localeCompare(b))
  .map((name) => ({
    name,
    accent: VENDOR_ACCENTS[name] ?? '#64748b',
    count: presets.filter((p) => p.vendor === name).length,
  }));

export function defaultBandOf(preset) {
  if (preset.bands['5']) return '5';
  if (preset.bands['6']) return '6';
  return '2.4';
}

/** Conducted transmit power that produces the preset's typical EIRP. */
export function defaultTxPower(preset, bandId) {
  const b = preset.bands[bandId] ?? preset.bands['5'] ?? preset.bands['2.4'];
  return Math.round((b[1] - preset.gainDbi - 0.5) * 2) / 2;
}
