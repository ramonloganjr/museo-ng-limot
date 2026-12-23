/**
 * What an editor knows about place names, for scripts/fetch-audits.ts. Reviewed by hand, and small on purpose.
 * Codes are from the Philippine Standard Geographic Code (PSGC), as carried by BetterGov.PH's table.
 */

/** The order and names used in COA's own table of contents. */
export const REGIONS = [
  { id: 'NCR', name: 'National Capital Region' },
  { id: 'CAR', name: 'Cordillera Administrative Region' },
  { id: 'R01', name: 'Ilocos Region' },
  { id: 'R02', name: 'Cagayan Valley' },
  { id: 'R03', name: 'Central Luzon' },
  { id: 'R04A', name: 'CALABARZON' },
  { id: 'R04B', name: 'MIMAROPA' },
  { id: 'R05', name: 'Bicol Region' },
  { id: 'R06', name: 'Western Visayas' },
  { id: 'NIR', name: 'Negros Island Region' },
  { id: 'R07', name: 'Central Visayas' },
  { id: 'R08', name: 'Eastern Visayas' },
  { id: 'R09', name: 'Zamboanga Peninsula' },
  { id: 'R10', name: 'Northern Mindanao' },
  { id: 'R11', name: 'Davao Region' },
  { id: 'R12', name: 'SOCCSKSARGEN' },
  { id: 'R13', name: 'Caraga Region' },
  { id: 'BARMM', name: 'Bangsamoro Autonomous Region in Muslim Mindanao' },
];

/** Independent cities have a code of their own. People look for them in the province around them, so that is where they are listed. */
export const AROUND: Record<string, string> = {
  '03301': '03054', // Angeles, Pampanga
  '03314': '03071', // Olongapo, Zambales
  '04312': '04056', // Lucena, Quezon
  '06310': '06030', // Iloilo City, Iloilo
  '07306': '07022', // Cebu City, Cebu
  '07311': '07022', // Lapu-Lapu, Cebu
  '07313': '07022', // Mandaue, Cebu
  '08316': '08037', // Tacloban, Leyte
  '09317': '09073', // Zamboanga City, Zamboanga del Sur
  '09901': '19007', // Isabela City, Basilan
  '10305': '10043', // Cagayan de Oro, Misamis Oriental
  '10309': '10035', // Iligan, Lanao del Norte
  '11307': '11024', // Davao City, Davao del Sur
  '12308': '12063', // General Santos, South Cotabato
  '14303': '14011', // Baguio, Benguet
  '16304': '16002', // Butuan, Agusan del Norte
  '17315': '17053', // Puerto Princesa, Palawan
  '18302': '18045', // Bacolod, Negros Occidental
};

/** The region COA's latest report lists a province in, where the dataset still has an older one. */
export const MOVED: Record<string, string> = {
  '19066': 'R09', // Sulu: page 421 of the 2025 report
};

/** COA's reports list the towns of both Maguindanao provinces under one heading. */
export const LISTED_WITH: Record<string, string> = { 'maguindanao-del-sur': 'maguindanao-del-norte' };

/** The dataset shortens or misspells these. The full names were checked against two public copies of the PSGC on 2026-12-23. */
export const FULL_NAME: Record<string, string> = {
  '0102910000': 'Gregorio del Pilar',
  '0205015000': 'Alfonso Castañeda',
  '0304905000': 'Carranglan',
  '0304909000': 'General Mamerto Natividad',
  '0304931000': 'Talugtug',
  '0402114000': 'Mendez',
  '0405636000': 'Polillo',
  '0504116000': 'Pio V. Corpus',
  '0601913000': 'President Roxas',
  '0701201000': 'Alburquerque',
  '0701235000': 'President Carlos P. Garcia',
  '0804822000': 'Silvino Lobos',
  '0907211000': 'President Manuel A. Roxas',
  '0907341000': 'Vincenzo A. Sagun',
  '1003506000': 'Sultan Naga Dimaporo',
  '1003511000': 'Magsaysay',
  '1003521000': 'Tangcal',
  '1102506000': 'Governor Generoso',
  '1206510000': 'President Quirino',
  '1206512000': 'Senator Ninoy Aquino',
  '1804508000': 'Enrique B. Magalona',
  '1900705000': 'Sumisip',
  '1900710000': 'Hadji Mohammad Ajul',
  '1903632000': 'Calanogas',
  '1903633000': 'Buadiposo-Buntong',
  '1903637000': 'Amai Manabilang',
  '1903638000': 'Tagoloan II',
  '1906607000': 'Old Panamao',
  '1906615000': 'Banguingui (Tongkil)',
  '1906619000': 'Omar',
  '1908704000': 'Datu Blah T. Sinsuat',
};

/** Two towns that COA's reports list and the dataset has no code for. */
export const OUTSIDE_THE_LIST = [
  { code: '1908811000', name: 'General Salipada K. Pendatun', kind: 'town' as const, region: 'BARMM' },
  { code: '1999906000', name: 'Malidegao', kind: 'town' as const, region: 'BARMM' },
];

/** Other names COA has printed for the same place: an older name, a short form, or a typing error in the report. */
export const SPELLED: Record<string, string[]> = {
  '0205015000': ['Alfonso Catañeda'],
  '0301403000': ['Baliuag'],
  '0301405000': ['Bulakan'],
  '0402107000': ['Gen. E. Aguinaldo'],
  '0502001000': ['Bagamano'],
  '0600613000': ['San Jose de Buenavista'],
  '0701235000': ['Pres. CPG'],
  '0701236000': ['Sagban'],
  '0702237000': ['Pinamugajan'],
  '0702240000': ['Sambaon'],
  '0802618000': ['Quinapundan'],
  '0907214000': ['Sergio Osmeña'],
  '0907226000': ['Leon Postigo', 'Leon B. Postigo', 'Leon B. Postigo (Bacungan)', 'Bacungan'],
  '0908312000': ['RT Lim', 'R. T. Lim'],
  '1003517000': ['Poona Paigapo'],
  '1102317000': ['IGACOS', 'Samal'],
  '1102323000': ['B.E. Dujali'],
  '1108200000': ['Compostela Valley'],
  '1204700000': ['North Cotabato'],
  '1600212000': ['R. T. Romualdez'],
  '1608500000': ['Dinagat Island'],
  '1705323000': ['Dr. Jose P. Rizal'],
  '1804532000': ['Don Salvador Benedicto', 'D. S. Benedicto'],
  '1806100000': ['Siqujor'],
  '1806106000': ['Siqujor'],
  '1900710000': ['Mohammad Ajul'],
  '1906615000': ['Banguingui', 'Tongkil'],
  '1908712000': ['Sultan Sumagka (Talitay)', 'Sultan Sumagka'],
  '1908811000': ['S.K. Pendatun', 'Gen. S.K. Pendatun', 'General S.K. Pendatun'],
};
