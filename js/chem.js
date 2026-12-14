/* ============================================================
   Bond Quest – chemistry logic: building compounds, names,
   formulas, answer checking and distractors
   ============================================================ */

const ROMAN = { 1: 'i', 2: 'ii', 3: 'iii', 4: 'iv', 5: 'v', 6: 'vi', 7: 'vii' };

function gcd(a, b) { return b ? gcd(b, a % b) : a; }
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

/* ---------- display helpers ---------- */
function fmtHTML(formula) {
  return formula.replace(/(\d+)/g, '<sub>$1</sub>');
}
function chargeText(c, sign) { return (c > 1 ? c : '') + sign; }
function ionHTML(ion, sign) {
  return `${fmtHTML(ion.f)}<sup>${chargeText(ion.c, sign === '+' ? '+' : '−')}</sup>`;
}
const SUB_DIGITS = '₀₁₂₃₄₅₆₇₈₉';
function toSubscript(formula) {
  return formula.replace(/\d/g, d => SUB_DIGITS[d]);
}

/* ---------- formula parsing ---------- */
function parseSimple(formula) {
  const out = [];
  formula.replace(/([A-Z][a-z]?)(\d*)/g, (m, el, n) => { out.push([el, n ? parseInt(n, 10) : 1]); return m; });
  return out;
}

/* Parse a formula with brackets into atom counts. Returns null if it can't be read. */
function parseCounts(s) {
  let i = 0;
  function num() {
    const m = s.slice(i).match(/^\d+/);
    if (m) { i += m[0].length; return parseInt(m[0], 10); }
    return 1;
  }
  function group() {
    const counts = {};
    while (i < s.length) {
      const ch = s[i];
      if (ch === '(' || ch === '[') {
        i++;
        const inner = group();
        if (s[i] !== ')' && s[i] !== ']') throw new Error('bracket');
        i++;
        const n = num();
        for (const k in inner) counts[k] = (counts[k] || 0) + inner[k] * n;
      } else if (ch === ')' || ch === ']') {
        break;
      } else {
        const m = s.slice(i).match(/^[A-Z][a-z]?/);
        if (!m) throw new Error('symbol');
        i += m[0].length;
        const n = num();
        counts[m[0]] = (counts[m[0]] || 0) + n;
      }
    }
    return counts;
  }
  try {
    const c = group();
    if (i !== s.length) return null;
    return c;
  } catch (e) { return null; }
}
function sameCounts(a, b) {
  if (!a || !b) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every(k => a[k] === b[k]);
}

/* ============================================================
   IONIC COMPOUNDS
   ============================================================ */
function groupPart(f, n, poly) {
  if (n === 1) return f;
  return poly ? `(${f})${n}` : f + n;
}

function makeIonic(cat, an) {
  const g = gcd(cat.c, an.c);
  const a = an.c / g, b = cat.c / g;
  const formula = groupPart(cat.f, a, cat.poly) + groupPart(an.f, b, an.poly);
  const name = `${cat.n} ${an.n}`;
  const alts = (an.alts || []).map(x => `${cat.n} ${x}`);
  let level = Math.max(cat.lv, an.lv);
  if ((an.poly && b > 1) || (cat.poly && a > 1)) level = 3;
  return { ctype: 'ionic', formula, name, alts, cat, an, a, b, level, id: 'i:' + formula + ':' + cat.c };
}

const NP_OK = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Sr', 'Al', 'Zn'];
const HIGH_CHARGE_BAD = ['CO3', 'HCO3', 'SO3', 'NO2', 'CN', 'MnO4', 'Cr2O7', 'HSO4'];
const HCO3_OK = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Sr', 'NH4'];

function sensibleCombo(cat, an) {
  if ((an.f === 'N' || an.f === 'P') && !NP_OK.includes(cat.f)) return false;
  if (cat.c >= 3 && HIGH_CHARGE_BAD.includes(an.f)) return false;
  if (cat.c === 4 && !['O', 'Cl', 'F', 'Br'].includes(an.f)) return false;
  if (cat.f === 'NH4' && ['N', 'P', 'O', 'OH'].includes(an.f)) return false;
  if (an.f === 'HCO3' && !HCO3_OK.includes(cat.f)) return false;
  return true;
}

const IONIC_COMPOUNDS = [];
CATIONS.filter(c => !c.ref).forEach(cat => {
  ANIONS.filter(a => !a.ref).forEach(an => {
    if (sensibleCombo(cat, an)) IONIC_COMPOUNDS.push(makeIonic(cat, an));
  });
});

/* Ionic compounds for dot-and-cross drawing */
const IONIC_DRAW = [];
DRAW_CATIONS.forEach(cs => {
  DRAW_ANIONS.forEach(as => {
    const cat = CATIONS.find(c => c.f === cs && !c.roman);
    const an = ANIONS.find(a => a.f === as);
    if (!sensibleCombo(cat, an)) return;
    const comp = makeIonic(cat, an);
    let level;
    if (cat.c === 3 || an.c === 3) level = 3;
    else if (comp.a === 1 && comp.b === 1) level = 1;
    else level = 2;
    comp.level = level;
    comp.id = 'd' + comp.id;
    comp.cards = [
      { sym: cat.f, count: comp.a, charge: cat.c, metal: true, val: valenceElectrons(cat.f) },
      { sym: an.f, count: comp.b, charge: -an.c, metal: false, val: valenceElectrons(an.f) }
    ];
    IONIC_DRAW.push(comp);
  });
});

/* ============================================================
   MOLECULAR COMPOUNDS
   ============================================================ */
function prefixed(prefix, root) {
  // drop the final a/o of the prefix before a vowel o (e.g. mono + oxide → monoxide)
  if (/[ao]$/.test(prefix) && /^o/.test(root)) return { main: prefix.slice(0, -1) + root, alt: prefix + root };
  return { main: prefix + root, alt: null };
}

function makeMolecular(formula, level) {
  const parts = parseSimple(formula);
  const [[e1, n1], [e2, n2]] = parts;
  const name1 = ELEMENTS[e1].name.toLowerCase();
  const firstMain = (n1 > 1 ? PREFIXES[n1] : '') + name1;
  const firstOpts = [firstMain];
  if (n1 > 1) { const p = prefixed(PREFIXES[n1], name1); firstOpts.push(p.main); }
  const root = IDE_ROOTS[e2] + 'ide';
  const sec = prefixed(PREFIXES[n2], root);
  const secOpts = [sec.main]; if (sec.alt) secOpts.push(sec.alt);
  const name = firstMain + ' ' + sec.main;
  const alts = [];
  firstOpts.forEach(f => secOpts.forEach(s => { const x = f + ' ' + s; if (x !== name) alts.push(x); }));
  return { ctype: 'molecular', formula, name, alts, parts, e1, n1, e2, n2, level, id: 'm:' + formula };
}

const MOLECULAR_COMPOUNDS = [];
[1, 2, 3].forEach(lv => MOLECULAR_FORMULAS[lv].forEach(f => MOLECULAR_COMPOUNDS.push(makeMolecular(f, lv))));

/* Lewis molecules */
const LEWIS_LIST = LEWIS_MOLECULES.map(m => ({
  ...m, ctype: 'molecular', formula: m.f, name: m.n, level: m.lv, id: 'L:' + m.f
}));

/* ============================================================
   ANSWER CHECKING
   ============================================================ */
function normName(s) {
  s = (s || '').toLowerCase().trim();
  s = s.replace(/sulph/g, 'sulf').replace(/aluminum/g, 'aluminium').replace(/cesium/g, 'caesium');
  s = s.replace(/[\s\-\(\)\[\]\+,.]/g, '');
  s = s.replace(/[1-7]/g, d => ROMAN[d]);
  return s;
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return d[m][n];
}

const PREFIX_RE = /^(mono|di|tri|tetra|tetr|penta|pent|hexa|hex|hepta|hept|octa|oct|nona|non|deca|dec)/;

function checkName(input, comp) {
  const ni = normName(input);
  if (!ni) return { ok: false, msg: 'Type a name first.' , empty: true };
  const accepted = [comp.name, ...comp.alts].map(normName);
  if (accepted.includes(ni)) return { ok: true };

  const words = (input || '').toLowerCase().trim().split(/\s+/);
  if (comp.ctype === 'ionic') {
    // Greek prefixes used in an ionic name
    const stripped = normName(words.map(w => w.replace(PREFIX_RE, '')).join(' '));
    if (stripped !== ni && accepted.includes(stripped)) {
      return { ok: false, msg: 'Ionic compounds do <b>not</b> use Greek prefixes (di-, tri-…). The charges already fix the ratio.' };
    }
    if (comp.cat.roman) {
      const noRoman = normName(comp.cat.n.replace(/\(.*\)/, '') + ' ' + comp.an.n);
      if (ni === noRoman) return { ok: false, msg: `${cap(comp.cat.n.replace(/\(.*\)/, ''))} can form more than one ion — show its charge with a Roman numeral in brackets, e.g. iron(III).` };
      const metal = normName(comp.cat.n.replace(/\(.*\)/, ''));
      if (ni.startsWith(metal) && ni.endsWith(normName(comp.an.n))) {
        return { ok: false, msg: 'Check the Roman numeral — work out the metal ion’s charge from the charge of the negative ion(s).' };
      }
    }
    if (!comp.an.poly) {
      const elName = ELEMENTS[comp.an.f].name.toLowerCase();
      if (ni === normName(comp.cat.n + ' ' + elName)) {
        return { ok: false, msg: `The negative ion is named with an <b>-ide</b> ending: ${elName} → ${comp.an.n}.` };
      }
    }
    if (ni === normName(comp.an.n + ' ' + comp.cat.n)) {
      return { ok: false, msg: 'Name the <b>positive ion (metal)</b> first, then the negative ion.' };
    }
  } else {
    const name1 = ELEMENTS[comp.e1].name.toLowerCase();
    if (comp.n1 === 1 && accepted.map(a => 'mono' + a).includes(ni)) {
      return { ok: false, msg: 'Almost! Don’t use <b>mono-</b> on the <b>first</b> element.' };
    }
    const noPrefix = normName(name1 + ' ' + IDE_ROOTS[comp.e2] + 'ide');
    if (ni === noPrefix) {
      return { ok: false, msg: 'Molecular compounds need <b>Greek prefixes</b> to show how many of each atom there are.' };
    }
    const elName2 = ELEMENTS[comp.e2].name.toLowerCase();
    if (ni.endsWith(normName(elName2)) && !ni.endsWith('ide')) {
      return { ok: false, msg: `The second element takes an <b>-ide</b> ending: ${elName2} → ${IDE_ROOTS[comp.e2]}ide.` };
    }
    if (ni.startsWith(normName(IDE_ROOTS[comp.e2]))) {
      return { ok: false, msg: 'Name the elements in the order they appear in the formula.' };
    }
  }
  const dist = Math.min(...accepted.map(a => levenshtein(a, ni)));
  if (dist <= 2) return { ok: false, msg: 'Very close — check your spelling.' };
  return { ok: false, msg: comp.ctype === 'ionic'
    ? 'Not quite. Ionic name = positive ion name + negative ion name.'
    : 'Not quite. Use a prefix for each element (except mono- on the first) and end the second with -ide.' };
}

function normFormula(s) {
  s = (s || '').replace(/[₀-₉]/g, c => SUB_DIGITS.indexOf(c));
  return s.replace(/\s+/g, '');
}

function checkFormula(input, comp) {
  const ni = normFormula(input);
  if (!ni) return { ok: false, msg: 'Type a formula first.', empty: true };
  if (ni === comp.formula) return { ok: true };
  if (ni.toLowerCase() === comp.formula.toLowerCase()) {
    return { ok: false, msg: 'Check your capital letters: every element symbol starts with a capital, and a second letter is lower-case (e.g. Cl, not CL).' };
  }
  const want = parseCounts(comp.formula);
  const got = parseCounts(ni);
  if (got === null) return { ok: false, msg: 'I can’t read that formula. Use element symbols, numbers and brackets, e.g. Al2(SO4)3.' };
  if (sameCounts(want, got)) {
    if (comp.ctype === 'ionic' && (comp.an.poly || comp.cat.poly) && !/\(/.test(ni) && /\(/.test(comp.formula)) {
      return { ok: false, msg: 'Right atoms! Now put <b>brackets</b> around the polyatomic ion and write the number outside, e.g. Ca(NO3)2.' };
    }
    return { ok: false, msg: 'Right atoms, wrong layout. Write the positive ion / first element first, and keep polyatomic ions together.' };
  }
  const gotEls = Object.keys(got).sort().join(), wantEls = Object.keys(want).sort().join();
  if (gotEls === wantEls) {
    return { ok: false, msg: comp.ctype === 'ionic'
      ? 'Right elements, wrong ratio. Make sure the total positive charge equals the total negative charge.'
      : 'Right elements, wrong numbers. The prefixes tell you how many of each atom there are.' };
  }
  return { ok: false, msg: 'Not quite — check which elements (or ions) are in this compound.' };
}

/* ============================================================
   MULTIPLE-CHOICE DISTRACTORS (Level 1)
   ============================================================ */
function uniqueTake(cands, exclude, n) {
  const seen = new Set(exclude.map(x => x.toLowerCase()));
  const out = [];
  for (const c of shuffle(cands)) {
    if (!c || seen.has(c.toLowerCase())) continue;
    seen.add(c.toLowerCase());
    out.push(c);
    if (out.length === n) break;
  }
  return out;
}

function ionicFormulaDistractors(comp) {
  const { cat, an } = comp;
  const c = [];
  [[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [2, 2]].forEach(([x, y]) => {
    c.push(groupPart(cat.f, x, cat.poly) + groupPart(an.f, y, an.poly));
  });
  c.push(groupPart(an.f, comp.b, an.poly) + groupPart(cat.f, comp.a, cat.poly));
  return uniqueTake(c, [comp.formula], 3);
}

function ionicNameDistractors(comp) {
  const { cat, an } = comp;
  const c = [];
  if (!an.poly) {
    const el = ELEMENTS[an.f].name.toLowerCase();
    c.push(`${cat.n} ${el}`);
    c.push(`${cat.n} ${IDE_ROOTS[an.f]}ate`);
    c.push(`${an.n} ${cat.n}`);
    const p1 = comp.a > 1 ? PREFIXES[comp.a] : 'mono';
    const p2 = comp.b > 1 ? PREFIXES[comp.b] : 'mono';
    c.push(`${p1}${cat.n} ${prefixed(p2, an.n).main}`);
    c.push(`${cat.n} ${prefixed(PREFIXES[Math.max(2, comp.b)], an.n).main}`);
  } else {
    c.push(`${cat.n} ${an.n.replace(/ate$/, 'ide').replace(/ite$/, 'ide')}`);
    c.push(`${an.n} ${cat.n}`);
  }
  return uniqueTake(c, [comp.name, ...comp.alts], 3);
}

function molecularNameDistractors(comp) {
  const name1 = ELEMENTS[comp.e1].name.toLowerCase();
  const el2 = ELEMENTS[comp.e2].name.toLowerCase();
  const root = IDE_ROOTS[comp.e2] + 'ide';
  const first = (n) => (n > 1 ? PREFIXES[n] : '') + name1;
  const second = (n) => prefixed(PREFIXES[n], root).main;
  const c = [];
  c.push(`${name1} ${root}`);
  c.push(`${first(comp.n1)} ${PREFIXES[comp.n2]}${el2}`);
  if (comp.n2 < 10) c.push(`${first(comp.n1)} ${second(comp.n2 + 1)}`);
  if (comp.n2 > 1) c.push(`${first(comp.n1)} ${second(comp.n2 - 1)}`);
  if (comp.n1 !== comp.n2) c.push(`${first(comp.n2)} ${second(comp.n1)}`);
  if (comp.n1 === 1) c.push(`mono${name1} ${second(comp.n2)}`);
  else c.push(`${first(comp.n1 + 1)} ${second(comp.n2)}`);
  return uniqueTake(c, [comp.name, ...comp.alts], 3);
}

function molecularFormulaDistractors(comp) {
  const f = (a, n1, b, n2) => a + (n1 > 1 ? n1 : '') + b + (n2 > 1 ? n2 : '');
  const { e1, n1, e2, n2 } = comp;
  const c = [
    f(e1, n2, e2, n1),
    f(e1, n1, e2, n2 + 1),
    f(e1, n1, e2, Math.max(1, n2 - 1)),
    f(e2, n2, e1, n1),
    f(e1, n1 + 1, e2, n2),
    e1 + e2
  ];
  return uniqueTake(c, [comp.formula], 3);
}

/* ============================================================
   EXPLANATIONS & HINTS
   ============================================================ */
function explainIonic(comp) {
  const { cat, an, a, b } = comp;
  const pos = a * cat.c, neg = b * an.c;
  let s = `Ions: <b>${cat.n}</b> ${ionHTML(cat, '+')} and <b>${an.n}</b> ${ionHTML(an, '-')}. `;
  s += `${a} × (+${cat.c}) = +${pos} and ${b} × (−${an.c}) = −${neg}, so the charges cancel → <b>${fmtHTML(comp.formula)}</b>.`;
  if (cat.roman) s += ` The Roman numeral shows the metal ion’s charge (${chargeText(cat.c, '+')}).`;
  if ((an.poly && b > 1) || (cat.poly && a > 1)) s += ' Brackets keep the polyatomic ion together when you need more than one.';
  return s;
}

function explainMolecular(comp) {
  const p1 = comp.n1 > 1 ? `${PREFIXES[comp.n1]}-` : 'no prefix (only one, and it comes first)';
  return `Two non-metals → molecular (covalent), so use Greek prefixes. ${comp.n1} ${comp.e1} → ${p1}; ` +
    `${comp.n2} ${comp.e2} → ${PREFIXES[comp.n2]}- + ${IDE_ROOTS[comp.e2]}ide. Answer: <b>${comp.name}</b> = <b>${fmtHTML(comp.formula)}</b>.`;
}

function explainIonicDraw(comp) {
  const [m, n] = comp.cards;
  const mv = m.val, nv = n.val, gained = 8 - nv;
  const mEl = ELEMENTS[m.sym].name.toLowerCase(), nEl = ELEMENTS[n.sym].name.toLowerCase();
  let s = `${cap(mEl)} (group ${ELEMENTS[m.sym].group}) has ${mv} outer electron${mv > 1 ? 's' : ''} and loses ${mv > 1 ? 'them' : 'it'} → ${m.sym}<sup>${chargeText(m.charge, '+')}</sup> (empty outer shell shown). `;
  s += `${cap(nEl)} has ${nv} outer electrons and gains ${gained} → ${n.sym}<sup>${chargeText(-n.charge, '−')}</sup> with a full shell of 8 (${nv} of its own + ${gained} transferred, drawn with the other symbol). `;
  s += m.count > 1 || n.count > 1 ? `You need ${m.count} ${m.sym} ion${m.count > 1 ? 's' : ''} and ${n.count} ${n.sym} ion${n.count > 1 ? 's' : ''} so the charges cancel.` : 'One of each ion balances the charges.';
  return s;
}

function explainLewis(mol) {
  const total = mol.atoms.reduce((s, a) => s + valenceElectrons(a[0]), 0);
  const counts = {};
  mol.atoms.forEach(a => counts[a[0]] = (counts[a[0]] || 0) + 1);
  const parts = Object.entries(counts).map(([el, n]) => `${n}×${el}(${valenceElectrons(el)})`).join(' + ');
  const multi = mol.edges.some(e => e[2] > 1);
  return `Total valence electrons: ${parts} = <b>${total}</b>. Each H shares 2 electrons; every other atom gets 8 (an octet).` +
    (multi ? ' To give every atom an octet here, some atoms must share more than one pair — a double or triple bond.' : '');
}

function hintFor(q) {
  const c = q.comp;
  if (q.kind === 'name') {
    if (c.ctype === 'ionic') {
      let s = 'This has a metal (or NH<sub>4</sub><sup>+</sup>) → <b>ionic</b>. Name the positive ion first, then the negative ion (-ide for single non-metals, or the polyatomic ion’s name). No Greek prefixes!';
      if (c.cat.roman) s += ' The metal can form different ions — work out its charge from the negative ion(s) and write it as a Roman numeral.';
      return s;
    }
    return 'Only non-metals → <b>molecular</b>. Use Greek prefixes for the number of each atom (never mono- on the first element) and end the second element with <b>-ide</b>.';
  }
  if (q.kind === 'write') {
    if (c.ctype === 'ionic') return `The ions are ${ionHTML(c.cat, '+')} and ${ionHTML(c.an, '-')}. Use enough of each so the total charge is zero.`;
    return `The prefixes give the numbers: ${c.n1 > 1 ? PREFIXES[c.n1] + '- = ' + c.n1 : 'no prefix = 1'} ${c.e1}, ${PREFIXES[c.n2]}- = ${c.n2} ${c.e2}.`;
  }
  if (q.kind === 'draw') {
    if (c.ctype === 'ionic') {
      const [m, n] = c.cards;
      return `${m.sym} is in group ${ELEMENTS[m.sym].group} (${m.val} outer electron${m.val > 1 ? 's' : ''} to lose). ${n.sym} is in group ${ELEMENTS[n.sym].group} (${n.val} outer electrons, needs ${8 - n.val} more). Draw the non-metal’s own electrons with one symbol and the gained ones with the other.`;
    }
    return explainLewis(c);
  }
  return '';
}
