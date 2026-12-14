/* ============================================================
   Bond Quest – chemistry data
   ============================================================ */

/* [Z, symbol, name, group, period, category]
   categories: am alkali metal, ae alkaline earth, tm transition metal,
   pm post-transition metal, ml metalloid, nm non-metal, ha halogen, ng noble gas */
const ELEMENT_ROWS = [
  [1,'H','Hydrogen',1,1,'nm'],[2,'He','Helium',18,1,'ng'],
  [3,'Li','Lithium',1,2,'am'],[4,'Be','Beryllium',2,2,'ae'],[5,'B','Boron',13,2,'ml'],[6,'C','Carbon',14,2,'nm'],
  [7,'N','Nitrogen',15,2,'nm'],[8,'O','Oxygen',16,2,'nm'],[9,'F','Fluorine',17,2,'ha'],[10,'Ne','Neon',18,2,'ng'],
  [11,'Na','Sodium',1,3,'am'],[12,'Mg','Magnesium',2,3,'ae'],[13,'Al','Aluminium',13,3,'pm'],[14,'Si','Silicon',14,3,'ml'],
  [15,'P','Phosphorus',15,3,'nm'],[16,'S','Sulfur',16,3,'nm'],[17,'Cl','Chlorine',17,3,'ha'],[18,'Ar','Argon',18,3,'ng'],
  [19,'K','Potassium',1,4,'am'],[20,'Ca','Calcium',2,4,'ae'],[21,'Sc','Scandium',3,4,'tm'],[22,'Ti','Titanium',4,4,'tm'],
  [23,'V','Vanadium',5,4,'tm'],[24,'Cr','Chromium',6,4,'tm'],[25,'Mn','Manganese',7,4,'tm'],[26,'Fe','Iron',8,4,'tm'],
  [27,'Co','Cobalt',9,4,'tm'],[28,'Ni','Nickel',10,4,'tm'],[29,'Cu','Copper',11,4,'tm'],[30,'Zn','Zinc',12,4,'tm'],
  [31,'Ga','Gallium',13,4,'pm'],[32,'Ge','Germanium',14,4,'ml'],[33,'As','Arsenic',15,4,'ml'],[34,'Se','Selenium',16,4,'nm'],
  [35,'Br','Bromine',17,4,'ha'],[36,'Kr','Krypton',18,4,'ng'],
  [37,'Rb','Rubidium',1,5,'am'],[38,'Sr','Strontium',2,5,'ae'],[39,'Y','Yttrium',3,5,'tm'],[40,'Zr','Zirconium',4,5,'tm'],
  [41,'Nb','Niobium',5,5,'tm'],[42,'Mo','Molybdenum',6,5,'tm'],[43,'Tc','Technetium',7,5,'tm'],[44,'Ru','Ruthenium',8,5,'tm'],
  [45,'Rh','Rhodium',9,5,'tm'],[46,'Pd','Palladium',10,5,'tm'],[47,'Ag','Silver',11,5,'tm'],[48,'Cd','Cadmium',12,5,'tm'],
  [49,'In','Indium',13,5,'pm'],[50,'Sn','Tin',14,5,'pm'],[51,'Sb','Antimony',15,5,'ml'],[52,'Te','Tellurium',16,5,'ml'],
  [53,'I','Iodine',17,5,'ha'],[54,'Xe','Xenon',18,5,'ng'],
  [55,'Cs','Caesium',1,6,'am'],[56,'Ba','Barium',2,6,'ae'],
  [72,'Hf','Hafnium',4,6,'tm'],[73,'Ta','Tantalum',5,6,'tm'],[74,'W','Tungsten',6,6,'tm'],[75,'Re','Rhenium',7,6,'tm'],
  [76,'Os','Osmium',8,6,'tm'],[77,'Ir','Iridium',9,6,'tm'],[78,'Pt','Platinum',10,6,'tm'],[79,'Au','Gold',11,6,'tm'],
  [80,'Hg','Mercury',12,6,'tm'],[81,'Tl','Thallium',13,6,'pm'],[82,'Pb','Lead',14,6,'pm'],[83,'Bi','Bismuth',15,6,'pm'],
  [84,'Po','Polonium',16,6,'pm'],[85,'At','Astatine',17,6,'ha'],[86,'Rn','Radon',18,6,'ng'],
  [87,'Fr','Francium',1,7,'am'],[88,'Ra','Radium',2,7,'ae'],
  [104,'Rf','Rutherfordium',4,7,'tm'],[105,'Db','Dubnium',5,7,'tm'],[106,'Sg','Seaborgium',6,7,'tm'],[107,'Bh','Bohrium',7,7,'tm'],
  [108,'Hs','Hassium',8,7,'tm'],[109,'Mt','Meitnerium',9,7,'tm'],[110,'Ds','Darmstadtium',10,7,'tm'],[111,'Rg','Roentgenium',11,7,'tm'],
  [112,'Cn','Copernicium',12,7,'tm'],[113,'Nh','Nihonium',13,7,'pm'],[114,'Fl','Flerovium',14,7,'pm'],[115,'Mc','Moscovium',15,7,'pm'],
  [116,'Lv','Livermorium',16,7,'pm'],[117,'Ts','Tennessine',17,7,'ha'],[118,'Og','Oganesson',18,7,'ng']
];

const ELEMENTS = {};
ELEMENT_ROWS.forEach(([z, sym, name, group, period, cat]) => {
  ELEMENTS[sym] = { z, sym, name, group, period, cat };
});

const CATEGORY_INFO = {
  am: { label: 'Alkali metal', kind: 'metal' },
  ae: { label: 'Alkaline earth metal', kind: 'metal' },
  tm: { label: 'Transition metal', kind: 'metal' },
  pm: { label: 'Other metal', kind: 'metal' },
  ml: { label: 'Metalloid', kind: 'metalloid' },
  nm: { label: 'Non-metal', kind: 'non-metal' },
  ha: { label: 'Halogen (non-metal)', kind: 'non-metal' },
  ng: { label: 'Noble gas (non-metal)', kind: 'non-metal' }
};

/* Valence (outer-shell) electrons for main-group elements */
function valenceElectrons(sym) {
  const e = ELEMENTS[sym];
  if (!e) return null;
  if (sym === 'He') return 2;
  if (e.group <= 2) return e.group;
  if (e.group >= 13) return e.group - 10;
  return null; // transition metals – varies
}

/* Typical ion charge by group (for the periodic-table info box) */
function typicalIon(sym) {
  const e = ELEMENTS[sym];
  if (!e) return '';
  if (sym === 'H') return 'H⁺ or H⁻';
  const map = { 1: '+1', 2: '+2', 13: '+3', 15: '−3', 16: '−2', 17: '−1', 18: 'none (stable)' };
  if (e.cat === 'tm') return 'varies (use Roman numerals)';
  if (e.group === 14) return 'usually forms covalent bonds';
  return map[e.group] || '';
}

/* ---------- Greek prefixes ---------- */
const PREFIXES = ['', 'mono', 'di', 'tri', 'tetra', 'penta', 'hexa', 'hepta', 'octa', 'nona', 'deca'];

/* "-ide" stems for non-metals */
const IDE_ROOTS = {
  H: 'hydr', B: 'bor', C: 'carb', N: 'nitr', O: 'ox', F: 'fluor', Si: 'silic', P: 'phosph',
  S: 'sulf', Cl: 'chlor', As: 'arsen', Se: 'selen', Br: 'brom', Te: 'tellur', I: 'iod'
};

/* ---------- Ions ----------
   f: formula, n: name, c: charge (magnitude), lv: earliest level it appears,
   poly: polyatomic, alts: other accepted names, ref: reference list only (not quizzed) */
const CATIONS = [
  { f: 'Li', n: 'lithium', c: 1, lv: 1 },
  { f: 'Na', n: 'sodium', c: 1, lv: 1 },
  { f: 'K', n: 'potassium', c: 1, lv: 1 },
  { f: 'Mg', n: 'magnesium', c: 2, lv: 1 },
  { f: 'Ca', n: 'calcium', c: 2, lv: 1 },
  { f: 'Ba', n: 'barium', c: 2, lv: 2 },
  { f: 'Sr', n: 'strontium', c: 2, lv: 2 },
  { f: 'Al', n: 'aluminium', c: 3, lv: 2 },
  { f: 'Zn', n: 'zinc', c: 2, lv: 2 },
  { f: 'Ag', n: 'silver', c: 1, lv: 2 },
  { f: 'Fe', n: 'iron(II)', c: 2, lv: 3, roman: true },
  { f: 'Fe', n: 'iron(III)', c: 3, lv: 3, roman: true },
  { f: 'Cu', n: 'copper(I)', c: 1, lv: 3, roman: true },
  { f: 'Cu', n: 'copper(II)', c: 2, lv: 3, roman: true },
  { f: 'Pb', n: 'lead(II)', c: 2, lv: 3, roman: true },
  { f: 'Pb', n: 'lead(IV)', c: 4, lv: 3, roman: true },
  { f: 'Sn', n: 'tin(II)', c: 2, lv: 3, roman: true },
  { f: 'Sn', n: 'tin(IV)', c: 4, lv: 3, roman: true },
  { f: 'Cr', n: 'chromium(III)', c: 3, lv: 3, roman: true },
  { f: 'Mn', n: 'manganese(II)', c: 2, lv: 3, roman: true },
  { f: 'Co', n: 'cobalt(II)', c: 2, lv: 3, roman: true },
  { f: 'Ni', n: 'nickel(II)', c: 2, lv: 3, roman: true },
  { f: 'NH4', n: 'ammonium', c: 1, lv: 3, poly: true },
  { f: 'H3O', n: 'hydronium', c: 1, lv: 9, poly: true, ref: true, alts: ['oxonium'] }
];

const ANIONS = [
  { f: 'F', n: 'fluoride', c: 1, lv: 1 },
  { f: 'Cl', n: 'chloride', c: 1, lv: 1 },
  { f: 'Br', n: 'bromide', c: 1, lv: 1 },
  { f: 'I', n: 'iodide', c: 1, lv: 1 },
  { f: 'O', n: 'oxide', c: 2, lv: 1 },
  { f: 'S', n: 'sulfide', c: 2, lv: 1 },
  { f: 'N', n: 'nitride', c: 3, lv: 2 },
  { f: 'P', n: 'phosphide', c: 3, lv: 2 },
  { f: 'OH', n: 'hydroxide', c: 1, lv: 2, poly: true },
  { f: 'NO3', n: 'nitrate', c: 1, lv: 2, poly: true },
  { f: 'SO4', n: 'sulfate', c: 2, lv: 2, poly: true },
  { f: 'CO3', n: 'carbonate', c: 2, lv: 2, poly: true },
  { f: 'HCO3', n: 'hydrogencarbonate', c: 1, lv: 3, poly: true, alts: ['hydrogen carbonate', 'bicarbonate'] },
  { f: 'NO2', n: 'nitrite', c: 1, lv: 3, poly: true },
  { f: 'SO3', n: 'sulfite', c: 2, lv: 3, poly: true },
  { f: 'PO4', n: 'phosphate', c: 3, lv: 3, poly: true },
  { f: 'ClO3', n: 'chlorate', c: 1, lv: 3, poly: true },
  { f: 'MnO4', n: 'permanganate', c: 1, lv: 3, poly: true },
  { f: 'Cr2O7', n: 'dichromate', c: 2, lv: 3, poly: true },
  { f: 'HSO4', n: 'hydrogensulfate', c: 1, lv: 3, poly: true, alts: ['hydrogen sulfate', 'bisulfate'] },
  { f: 'CN', n: 'cyanide', c: 1, lv: 3, poly: true },
  { f: 'CH3COO', n: 'ethanoate', c: 1, lv: 9, poly: true, ref: true, alts: ['acetate'] },
  { f: 'CrO4', n: 'chromate', c: 2, lv: 9, poly: true, ref: true },
  { f: 'ClO', n: 'hypochlorite', c: 1, lv: 9, poly: true, ref: true },
  { f: 'HPO4', n: 'hydrogenphosphate', c: 2, lv: 9, poly: true, ref: true, alts: ['hydrogen phosphate'] },
  { f: 'SCN', n: 'thiocyanate', c: 1, lv: 9, poly: true, ref: true },
  { f: 'O2', n: 'peroxide', c: 2, lv: 9, poly: true, ref: true }
];

/* ---------- Molecular (covalent) compounds for naming / formula writing ---------- */
const MOLECULAR_FORMULAS = {
  1: ['CO2', 'SO2', 'SO3', 'NO2', 'CCl4', 'PCl3', 'SiO2', 'CS2', 'NF3', 'SiCl4', 'BF3', 'CBr4', 'SiF4', 'NCl3', 'SCl2', 'OF2', 'BCl3', 'PBr3'],
  2: ['CO', 'NO', 'N2O', 'N2O4', 'PCl5', 'SF6', 'SF4', 'Cl2O', 'N2O3', 'IF5', 'PBr5', 'XeF4', 'BrF3', 'SeO2', 'ClF3', 'XeF2', 'CI4', 'SeF6'],
  3: ['P4O10', 'N2O5', 'Cl2O7', 'P2O5', 'S2Cl2', 'IF7', 'XeF6', 'P4S3', 'Si3N4', 'P4O6', 'B2H6', 'S4N4', 'As2O3', 'Br3O8', 'P2S5', 'S2F10', 'Cl2O6']
};

/* ---------- Molecules for Lewis / dot-and-cross drawing ----------
   atoms: [symbol, x, y] in a 400 x 300 canvas; edges: [i, j, bondOrder]; lp: lone pairs per atom */
const LEWIS_MOLECULES = [
  // Level 1 – single bonds, 2–3 atoms
  { f: 'H2', n: 'hydrogen', lv: 1, atoms: [['H', 150, 150], ['H', 250, 150]], edges: [[0, 1, 1]], lp: [0, 0] },
  { f: 'Cl2', n: 'chlorine', lv: 1, atoms: [['Cl', 150, 150], ['Cl', 250, 150]], edges: [[0, 1, 1]], lp: [3, 3] },
  { f: 'F2', n: 'fluorine', lv: 1, atoms: [['F', 150, 150], ['F', 250, 150]], edges: [[0, 1, 1]], lp: [3, 3] },
  { f: 'Br2', n: 'bromine', lv: 1, atoms: [['Br', 150, 150], ['Br', 250, 150]], edges: [[0, 1, 1]], lp: [3, 3] },
  { f: 'HCl', n: 'hydrogen chloride', lv: 1, atoms: [['H', 150, 150], ['Cl', 250, 150]], edges: [[0, 1, 1]], lp: [0, 3] },
  { f: 'HF', n: 'hydrogen fluoride', lv: 1, atoms: [['H', 150, 150], ['F', 250, 150]], edges: [[0, 1, 1]], lp: [0, 3] },
  { f: 'H2O', n: 'water', lv: 1, atoms: [['O', 200, 150], ['H', 105, 150], ['H', 295, 150]], edges: [[0, 1, 1], [0, 2, 1]], lp: [2, 0, 0] },
  // Level 2 – more atoms, still single bonds
  { f: 'NH3', n: 'ammonia', lv: 2, atoms: [['N', 200, 130], ['H', 105, 130], ['H', 295, 130], ['H', 200, 225]], edges: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], lp: [1, 0, 0, 0] },
  { f: 'CH4', n: 'methane', lv: 2, atoms: [['C', 200, 150], ['H', 105, 150], ['H', 295, 150], ['H', 200, 55], ['H', 200, 245]], edges: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], lp: [0, 0, 0, 0, 0] },
  { f: 'H2S', n: 'hydrogen sulfide', lv: 2, atoms: [['S', 200, 150], ['H', 105, 150], ['H', 295, 150]], edges: [[0, 1, 1], [0, 2, 1]], lp: [2, 0, 0] },
  { f: 'PH3', n: 'phosphine', lv: 2, atoms: [['P', 200, 130], ['H', 105, 130], ['H', 295, 130], ['H', 200, 225]], edges: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], lp: [1, 0, 0, 0] },
  { f: 'CCl4', n: 'tetrachloromethane (carbon tetrachloride)', lv: 2, atoms: [['C', 200, 150], ['Cl', 105, 150], ['Cl', 295, 150], ['Cl', 200, 62], ['Cl', 200, 238]], edges: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], lp: [0, 3, 3, 3, 3] },
  { f: 'PCl3', n: 'phosphorus trichloride', lv: 2, atoms: [['P', 200, 125], ['Cl', 105, 125], ['Cl', 295, 125], ['Cl', 200, 218]], edges: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], lp: [1, 3, 3, 3] },
  { f: 'CH3Cl', n: 'chloromethane', lv: 2, atoms: [['C', 180, 150], ['H', 85, 150], ['H', 180, 55], ['H', 180, 245], ['Cl', 275, 150]], edges: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], lp: [0, 0, 0, 0, 3] },
  { f: 'OF2', n: 'oxygen difluoride', lv: 2, atoms: [['O', 200, 150], ['F', 105, 150], ['F', 295, 150]], edges: [[0, 1, 1], [0, 2, 1]], lp: [2, 3, 3] },
  { f: 'NCl3', n: 'nitrogen trichloride', lv: 2, atoms: [['N', 200, 125], ['Cl', 105, 125], ['Cl', 295, 125], ['Cl', 200, 218]], edges: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], lp: [1, 3, 3, 3] },
  // Level 3 – multiple bonds
  { f: 'O2', n: 'oxygen', lv: 3, atoms: [['O', 150, 150], ['O', 250, 150]], edges: [[0, 1, 2]], lp: [2, 2] },
  { f: 'N2', n: 'nitrogen', lv: 3, atoms: [['N', 150, 150], ['N', 250, 150]], edges: [[0, 1, 3]], lp: [1, 1] },
  { f: 'CO2', n: 'carbon dioxide', lv: 3, atoms: [['C', 200, 150], ['O', 105, 150], ['O', 295, 150]], edges: [[0, 1, 2], [0, 2, 2]], lp: [0, 2, 2] },
  { f: 'HCN', n: 'hydrogen cyanide', lv: 3, atoms: [['H', 105, 150], ['C', 200, 150], ['N', 295, 150]], edges: [[0, 1, 1], [1, 2, 3]], lp: [0, 0, 1] },
  { f: 'C2H4', n: 'ethene', lv: 3, atoms: [['C', 155, 150], ['C', 245, 150], ['H', 90, 85], ['H', 90, 215], ['H', 310, 85], ['H', 310, 215]], edges: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]], lp: [0, 0, 0, 0, 0, 0] },
  { f: 'C2H2', n: 'ethyne', lv: 3, atoms: [['H', 65, 150], ['C', 155, 150], ['C', 245, 150], ['H', 335, 150]], edges: [[0, 1, 1], [1, 2, 3], [2, 3, 1]], lp: [0, 0, 0, 0] },
  { f: 'CH2O', n: 'methanal (formaldehyde)', lv: 3, atoms: [['C', 200, 175], ['O', 200, 80], ['H', 110, 220], ['H', 290, 220]], edges: [[0, 1, 2], [0, 2, 1], [0, 3, 1]], lp: [0, 2, 0, 0] }
];

/* ---------- Ionic compounds for dot-and-cross drawing (binary only) ---------- */
const DRAW_CATIONS = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Al'];
const DRAW_ANIONS = ['F', 'Cl', 'Br', 'O', 'S', 'N'];

/* ---------- Elements for "draw the ion" questions ---------- */
const ION_ELEMENTS = {
  1: ['Li', 'Na', 'Mg', 'F', 'Cl', 'O'],
  2: ['K', 'Ca', 'Al', 'S', 'N', 'P', 'Be'],
  3: ['Li', 'Na', 'K', 'Be', 'Mg', 'Ca', 'Al', 'N', 'P', 'O', 'S', 'F', 'Cl']
};

/* ---------- Ranks ---------- */
const RANKS = [
  { xp: 0, title: 'Atom Apprentice', icon: '⚛️' },
  { xp: 600, title: 'Ion Initiate', icon: '⚡' },
  { xp: 1500, title: 'Bond Builder', icon: '🔗' },
  { xp: 3000, title: 'Molecule Maker', icon: '🧪' },
  { xp: 5000, title: 'Lattice Legend', icon: '💎' },
  { xp: 8000, title: 'Master Chemist', icon: '🏆' }
];
