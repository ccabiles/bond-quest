/* ============================================================
   Bond Quest – PROPERTIES mode
   Properties of ionic, simple molecular and giant covalent
   substances: facts, diagrams, data tables, graphs, simulations.
   Every question is multiple choice.
   ============================================================ */

/* ---------------- substance data (approximate literature values) ----------------
   type: ionic | molecular (simple molecular) | giant (giant covalent)
   mp / bp in °C (null = not applicable); sol = soluble in water
   cs = conducts as a solid; cl = conducts when liquid (molten or dissolved), null = n/a */
const PROP_SUBS = {
  NaCl: { n: 'sodium chloride', f: 'NaCl', type: 'ionic', mp: 801, bp: 1413, sol: true },
  KI: { n: 'potassium iodide', f: 'KI', type: 'ionic', mp: 681, bp: 1330, sol: true },
  KBr: { n: 'potassium bromide', f: 'KBr', type: 'ionic', mp: 734, bp: 1435, sol: true },
  CaCl2: { n: 'calcium chloride', f: 'CaCl2', type: 'ionic', mp: 772, bp: 1935, sol: true },
  MgO: { n: 'magnesium oxide', f: 'MgO', type: 'ionic', mp: 2852, bp: 3600, sol: false },
  Al2O3: { n: 'aluminium oxide', f: 'Al2O3', type: 'ionic', mp: 2072, bp: 2977, sol: false },
  CH4: { n: 'methane', f: 'CH4', type: 'molecular', mp: -182, bp: -162, sol: false },
  NH3: { n: 'ammonia', f: 'NH3', type: 'molecular', mp: -78, bp: -33, sol: true },
  C2H5OH: { n: 'ethanol', f: 'C2H5OH', type: 'molecular', mp: -114, bp: 78, sol: true },
  C6H14: { n: 'hexane', f: 'C6H14', type: 'molecular', mp: -95, bp: 69, sol: false },
  I2: { n: 'iodine', f: 'I2', type: 'molecular', mp: 114, bp: 184, sol: false },
  S8: { n: 'sulfur', f: 'S8', type: 'molecular', mp: 115, bp: 445, sol: false },
  C10H8: { n: 'naphthalene', f: 'C10H8', type: 'molecular', mp: 80, bp: 218, sol: false },
  glucose: { n: 'glucose (a sugar)', f: 'C6H12O6', type: 'molecular', mp: 146, bp: null, bpNote: 'decomposes', sol: true },
  diamond: { n: 'diamond', f: 'C', type: 'giant', mp: 3550, mpNote: '≈ 3550 (sublimes)', bp: null, sol: false, cs: false, cl: null },
  graphite: { n: 'graphite', f: 'C', type: 'giant', mp: 3650, mpNote: '≈ 3650 (sublimes)', bp: null, sol: false, cs: true, cl: null },
  SiO2: { n: 'silicon dioxide (sand)', f: 'SiO2', type: 'giant', mp: 1710, bp: 2230, sol: false, cs: false, cl: false }
};
Object.values(PROP_SUBS).forEach(s => {
  if (s.cs === undefined) s.cs = false;
  if (s.cl === undefined) s.cl = s.type === 'ionic';
});

const TYPE_LABEL = { ionic: 'Ionic compound', molecular: 'Simple molecular (covalent) substance', giant: 'Giant covalent substance' };
const TYPE_SHORT = { ionic: 'ionic', molecular: 'simple molecular', giant: 'giant covalent' };
const LETTERS = ['W', 'X', 'Y', 'Z'];

function tagFor(type) { return type === 'ionic' ? 'ionic' : 'molecular'; }
function subsOfType(type, filter = () => true) { return Object.keys(PROP_SUBS).filter(k => PROP_SUBS[k].type === type && filter(PROP_SUBS[k])); }
function pickN(arr, n) { return shuffle(arr).slice(0, n); }
function fmtT(v) { return v === null || v === undefined ? '—' : (v < 0 ? '−' + Math.abs(v) : String(v)); }
function stateAt25(s) { return s.mp > 25 ? 'Solid' : (s.bp !== null && s.bp < 25) ? 'Gas' : 'Liquid'; }

/* ============================================================
   STATIC FIGURES (SVG, drawn from real geometry where possible)
   ============================================================ */
function project([x, y, z], yaw, pitch, scale, cx, cy) {
  const ca = Math.cos(yaw), sa = Math.sin(yaw);
  const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
  const cb = Math.cos(pitch), sb = Math.sin(pitch);
  const y1 = y * cb - z1 * sb, z2 = y * sb + z1 * cb;
  return [cx + x1 * scale, cy - y1 * scale, z2];
}

function figNaCl() {
  const pts = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) pts.push({ p: [i - 1, j - 1, k - 1], cl: (i + j + k) % 2 === 0 });
  const P = pts.map(o => ({ ...o, q: project(o.p, 0.62, 0.42, 62, 190, 150) }));
  let s = `<svg viewBox="0 0 400 300" class="fig-svg" role="img" aria-label="Lattice of alternating sodium and chloride ions">`;
  for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
    const d = P[a].p.reduce((t, v, i) => t + Math.abs(v - P[b].p[i]), 0);
    if (d === 1) s += `<line x1="${P[a].q[0]}" y1="${P[a].q[1]}" x2="${P[b].q[0]}" y2="${P[b].q[1]}" class="lat-line"/>`;
  }
  P.sort((a, b) => a.q[2] - b.q[2]).forEach(o => {
    const f = 0.85 + 0.12 * o.q[2];
    s += o.cl
      ? `<circle cx="${o.q[0]}" cy="${o.q[1]}" r="${15 * f}" class="ion-cl"/>`
      : `<circle cx="${o.q[0]}" cy="${o.q[1]}" r="${9 * f}" class="ion-na"/>`;
  });
  s += `<g class="fig-legend"><circle cx="300" cy="262" r="7" class="ion-na"/><text x="312" y="267">Na⁺</text><circle cx="350" cy="262" r="10" class="ion-cl"/><text x="365" y="267">Cl⁻</text></g>`;
  return s + '</svg>';
}

function figDiamond() {
  const base = [[0, 0, 0], [0, .5, .5], [.5, 0, .5], [.5, .5, 0]];
  const pts = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
    base.forEach(([x, y, z]) => {
      [[0, 0, 0], [.25, .25, .25]].forEach(([u, v, w]) => {
        const p = [x + u + a, y + v + b, z + w + c];
        if (p.every(t => t > -0.01 && t < 1.01)) pts.push(p);
      });
    });
  }
  const uniq = [];
  pts.forEach(p => { if (!uniq.some(q => q.every((t, i) => Math.abs(t - p[i]) < 1e-6))) uniq.push(p); });
  const P = uniq.map(p => ({ p, q: project(p.map(t => t - 0.5), 0.55, 0.35, 190, 200, 150) }));
  let s = `<svg viewBox="0 0 400 300" class="fig-svg" role="img" aria-label="Network of carbon atoms, each bonded to four others">`;
  const deg = P.map(() => 0);
  for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
    const d = Math.hypot(...P[a].p.map((t, i) => t - P[b].p[i]));
    if (Math.abs(d - Math.sqrt(3) / 4) < 0.01) { deg[a]++; deg[b]++; s += `<line x1="${P[a].q[0]}" y1="${P[a].q[1]}" x2="${P[b].q[0]}" y2="${P[b].q[1]}" class="cov-line"/>`; }
  }
  P.filter((o, i) => deg[i] > 0).sort((a, b) => a.q[2] - b.q[2]).forEach(o => { s += `<circle cx="${o.q[0]}" cy="${o.q[1]}" r="${7 + 1.5 * o.q[2]}" class="atom-c"/>`; });
  s += `<g class="fig-legend"><circle cx="318" cy="268" r="7" class="atom-c"/><text x="330" y="273">C atom</text></g>`;
  return s + '</svg>';
}

function figGraphite() {
  const layer = [];
  const r3 = Math.sqrt(3);
  for (let n1 = -4; n1 <= 4; n1++) for (let n2 = -4; n2 <= 4; n2++) {
    [[0, 0], [0, 1]].forEach(([bx, bz]) => {
      const x = n1 * r3 + n2 * r3 / 2 + bx, z = n2 * 1.5 + bz;
      if (Math.abs(x) <= 3.6 && Math.abs(z - 0.5) <= 2.3) layer.push([x, z]);
    });
  }
  const layers = [[-1.7, 0], [0, 1], [1.7, 0]];
  let s = `<svg viewBox="0 0 450 300" class="fig-svg" role="img" aria-label="Stacked flat layers of hexagonally bonded carbon atoms">`;
  const proj = (x, y, z) => project([x, y, z], 0.25, 0.5, 34, 185, 150);
  // weak forces between layers
  layers.slice(0, 2).forEach(([y], li) => {
    [[-r3, 0], [r3 / 2 * 0, 1], [r3, 0]].forEach(([x, z]) => {
      const a = proj(x, y, z), b = proj(x, layers[li + 1][0], z);
      s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="weak-line"/>`;
    });
  });
  layers.forEach(([y, shift]) => {
    const pts = layer.map(([x, z]) => proj(x, y, z + shift));
    const raw = layer.map(([x, z]) => [x, z + shift]);
    for (let a = 0; a < raw.length; a++) for (let b = a + 1; b < raw.length; b++) {
      if (Math.abs(Math.hypot(raw[a][0] - raw[b][0], raw[a][1] - raw[b][1]) - 1) < 0.01) {
        s += `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" class="cov-line thin"/>`;
      }
    }
    pts.forEach(p => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="3.6" class="atom-c"/>`; });
  });
  s += `<g class="fig-note"><path d="M378 112 h10 v60 h-10" class="note-bracket"/><text x="394" y="136">weak</text><text x="394" y="150">forces</text><text x="394" y="164">between</text><text x="394" y="178">layers</text></g>`;
  return s + '</svg>';
}

function figIodine() {
  const mols = [[70, 80, 20], [160, 70, -25], [250, 85, 30], [95, 170, -30], [190, 160, 15], [285, 175, -20], [140, 245, 25], [235, 245, -15]];
  let s = `<svg viewBox="0 0 400 300" class="fig-svg" role="img" aria-label="Separate two-atom molecules with gaps between them">`;
  [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [3, 6], [4, 7], [6, 7]].forEach(([a, b]) => {
    s += `<line x1="${mols[a][0]}" y1="${mols[a][1]}" x2="${mols[b][0]}" y2="${mols[b][1]}" class="weak-line"/>`;
  });
  mols.forEach(([x, y, ang]) => {
    const dx = 11 * Math.cos(ang * Math.PI / 180), dy = 11 * Math.sin(ang * Math.PI / 180);
    s += `<circle cx="${x - dx}" cy="${y - dy}" r="15" class="atom-i"/><circle cx="${x + dx}" cy="${y + dy}" r="15" class="atom-i"/>`;
    s += `<line x1="${x - dx}" y1="${y - dy}" x2="${x + dx}" y2="${y + dy}" class="cov-line"/>`;
  });
  s += `<g class="fig-note"><line x1="296" y1="70" x2="322" y2="44" class="note-arrow"/><text x="300" y="24">covalent bond</text><text x="300" y="38">(inside I<tspan font-size="75%" dy="3">2</tspan><tspan dy="-3">)</tspan></text>
    <line x1="232" y1="208" x2="330" y2="228" class="note-arrow"/><text x="300" y="244">forces between</text><text x="300" y="258">molecules</text></g>`;
  return s + '</svg>';
}

function figTransfer() {
  let s = `<svg viewBox="0 0 440 200" class="fig-svg" role="img" aria-label="An electron moving from a sodium atom to a chlorine atom">`;
  s += `<circle cx="90" cy="100" r="44" class="shell-c"/><text x="90" y="108" text-anchor="middle" class="fig-sym">Na</text>`;
  s += markerSVG(134, 100, 2);
  s += `<circle cx="300" cy="100" r="44" class="shell-c"/><text x="300" y="108" text-anchor="middle" class="fig-sym">Cl</text>`;
  [-90, -70, 0, 20, 90, 110, 200].forEach(d => { const a = d * Math.PI / 180; s += markerSVG(300 + 44 * Math.cos(a), 100 + 44 * Math.sin(a), 1); });
  const a = 160 * Math.PI / 180;
  s += `<circle cx="${300 + 44 * Math.cos(a)}" cy="${100 + 44 * Math.sin(a)}" r="6" class="slot-ghost"/>`;
  s += `<path d="M138 88 C 170 30, 230 30, 255 80" class="move-arrow" marker-end="url(#fa)"/>`;
  s += `<defs><marker id="fa" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#ea580c"/></marker></defs>`;
  s += `<text x="190" y="30" text-anchor="middle" class="fig-cap">electron</text>`;
  s += `<text x="390" y="95" text-anchor="middle" class="fig-cap">→ Na⁺ and</text><text x="390" y="112" text-anchor="middle" class="fig-cap">Cl⁻ ions</text>`;
  return s + '</svg>';
}

function figSharing() {
  let s = `<svg viewBox="0 0 400 200" class="fig-svg" role="img" aria-label="Hydrogen and chlorine atoms overlapping with a shared pair of electrons">`;
  s += `<circle cx="150" cy="100" r="40" class="shell-c"/><circle cx="232" cy="100" r="52" class="shell-c"/>`;
  s += `<text x="140" y="108" text-anchor="middle" class="fig-sym">H</text><text x="240" y="108" text-anchor="middle" class="fig-sym">Cl</text>`;
  s += markerSVG(186, 92, 2) + markerSVG(186, 110, 1);
  [[-80, -100], [-10, 10], [80, 100]].forEach(([d1, d2]) => [d1, d2].forEach(d => { const a = (d) * Math.PI / 180; s += markerSVG(232 + 52 * Math.cos(a) * 1, 100 + 52 * Math.sin(a), 1); }));
  s += `<line x1="186" y1="125" x2="186" y2="165" class="note-arrow"/><text x="186" y="182" text-anchor="middle" class="fig-cap">shared pair of electrons</text>`;
  return s + '</svg>';
}

const FIGURES = { nacl: figNaCl, diamond: figDiamond, graphite: figGraphite, iodine: figIodine, transfer: figTransfer, sharing: figSharing };

/* ============================================================
   TABLES & GRAPHS
   ============================================================ */
function dataTableHTML(keys, labels) {
  const rows = keys.map((k, i) => {
    const s = PROP_SUBS[k];
    const cl = s.cl === null ? '— (doesn’t melt or dissolve)' : s.cl ? 'Yes' : 'No';
    return `<tr><th>${labels ? labels[i] : cap(s.n)}</th><td>${s.mpNote || fmtT(s.mp)}</td><td>${s.bpNote || fmtT(s.bp)}</td>
      <td>${s.sol ? 'Soluble' : 'Insoluble'}</td><td>${s.cs ? 'Yes' : 'No'}</td><td>${cl}</td></tr>`;
  }).join('');
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Substance</th><th>Melting point (°C)</th><th>Boiling point (°C)</th>
    <th>Solubility in water</th><th>Conducts as a solid?</th><th>Conducts when molten or dissolved?</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function niceStep(range) {
  for (const s of [10, 20, 25, 50, 100, 200, 250, 500, 1000]) if (range / s <= 8) return s;
  return 1000;
}

function barChartSVG(items, opts = {}) {
  // items: [{label, value}]
  const W = 460, H = 280, L = 58, R = 14, T = 18, B = 44;
  const vals = items.map(i => i.value);
  let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
  const step = niceStep(hi - lo);
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  if (hi === lo) hi = lo + step;
  const y = v => T + (H - T - B) * (hi - v) / (hi - lo);
  const bw = (W - L - R) / items.length;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${opts.title || 'Bar chart'}">`;
  for (let v = lo; v <= hi + 1e-9; v += step) {
    s += `<line x1="${L}" y1="${y(v)}" x2="${W - R}" y2="${y(v)}" class="grid ${v === 0 ? 'zero' : ''}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="tick">${fmtT(v)}</text>`;
  }
  s += `<text x="14" y="${(H - B + T) / 2}" transform="rotate(-90 14 ${(H - B + T) / 2})" text-anchor="middle" class="axis-lab">${opts.yLabel || 'Temperature (°C)'}</text>`;
  if (opts.roomTemp) {
    s += `<line x1="${L}" y1="${y(25)}" x2="${W - R}" y2="${y(25)}" class="room-line"/><text x="${W - R - 4}" y="${y(25) - 5}" text-anchor="end" class="room-lab">room temperature (25 °C)</text>`;
  }
  items.forEach((it, i) => {
    const x = L + i * bw + bw * 0.2, w = bw * 0.6;
    const y0 = y(0), y1 = y(it.value);
    s += `<rect x="${x}" y="${Math.min(y0, y1)}" width="${w}" height="${Math.max(1, Math.abs(y1 - y0))}" class="bar b${i}"/>`;
    if (opts.showValues) s += `<text x="${x + w / 2}" y="${it.value >= 0 ? y1 - 5 : y1 + 14}" text-anchor="middle" class="bar-val">${fmtT(it.value)}</text>`;
    s += `<text x="${x + w / 2}" y="${H - B + 18}" text-anchor="middle" class="bar-lab">${it.label}</text>`;
  });
  return s + '</svg>';
}

function heatingCurveSVG(sub) {
  const W = 460, H = 280, L = 58, R = 14, T = 16, B = 44;
  const start = 20, top = sub.bp + Math.max(40, (sub.bp - start) * 0.12);
  // time (min) for each stage, proportional-ish
  const pts = [[0, start]];
  const r1 = 4 + (sub.mp - start) / (top - start) * 8;
  pts.push([pts[0][0] + r1, sub.mp]);
  pts.push([pts[1][0] + 4, sub.mp]);
  const r2 = 2 + (sub.bp - sub.mp) / (top - start) * 8;
  pts.push([pts[2][0] + r2, sub.bp]);
  pts.push([pts[3][0] + 6, sub.bp]);
  pts.push([pts[4][0] + 2, top]);
  const tMax = Math.ceil(pts[5][0] / 5) * 5;
  const step = niceStep(top);
  const hi = Math.ceil(top / step) * step;
  const x = t => L + (W - L - R) * t / tMax, y = v => T + (H - T - B) * (hi - v) / hi;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Heating curve">`;
  for (let v = 0; v <= hi; v += step) s += `<line x1="${L}" y1="${y(v)}" x2="${W - R}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="tick">${v}</text>`;
  for (let t = 0; t <= tMax; t += 5) s += `<text x="${x(t)}" y="${H - B + 16}" text-anchor="middle" class="tick">${t}</text>`;
  s += `<text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle" class="axis-lab">Time heated (minutes)</text>`;
  s += `<text x="14" y="${(H - B + T) / 2}" transform="rotate(-90 14 ${(H - B + T) / 2})" text-anchor="middle" class="axis-lab">Temperature (°C)</text>`;
  s += `<polyline points="${pts.map(([t, v]) => `${x(t)},${y(v)}`).join(' ')}" class="curve"/>`;
  return s + '</svg>';
}

/* ============================================================
   SIMULATION 1 – conductivity tester
   ============================================================ */
const PARTICLE_STYLE = { ionic: 'ions', molecular: 'molecules', giant: 'network' };

class ConductivitySim {
  constructor(root, keys) {
    this.root = root;
    this.keys = keys;
    this.sub = keys[0];
    this.state = 'solid';
    this.tested = new Set();
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-sub],[data-state]');
      if (!b || b.disabled) return;
      if (b.dataset.sub) { this.sub = b.dataset.sub; if (!this.available(this.state)) this.state = 'solid'; }
      if (b.dataset.state) this.state = b.dataset.state;
      this.render();
    });
    this.render();
  }

  available(state) {
    const s = PROP_SUBS[this.sub];
    if (state === 'dissolved') return s.sol;
    if (state === 'molten') return s.type !== 'giant' || this.sub === 'SiO2';
    return true;
  }

  conducts() {
    const s = PROP_SUBS[this.sub];
    return this.state === 'solid' ? s.cs : !!s.cl;
  }

  particles() {
    const s = PROP_SUBS[this.sub];
    const moving = this.state !== 'solid';
    const cx = 0, cy = 0;
    let h = '';
    if (s.type === 'ionic') {
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        const spread = this.state === 'dissolved' ? 30 : this.state === 'molten' ? 24 : 21;
        const x = cx + (i - 2) * spread + (moving ? (Math.random() - 0.5) * 8 : 0);
        const y = cy + (j - 2) * spread + (moving ? (Math.random() - 0.5) * 8 : 0);
        const pos = (i + j) % 2 === 0;
        const anim = moving ? `class="wander w${1 + ((i * 5 + j) % 3)}" style="animation-delay:-${(i * 0.37 + j * 0.53).toFixed(2)}s"` : '';
        h += `<g ${anim}><circle cx="${x}" cy="${y}" r="${pos ? 7 : 9.5}" class="${pos ? 'p-pos' : 'p-neg'}"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="p-sign">${pos ? '+' : '−'}</text></g>`;
      }
      if (this.state === 'dissolved') {
        [[-45, -15], [15, -45], [45, 15], [-15, 45], [-45, 45], [45, -45]].forEach(([x, y], k) => {
          h += `<g class="wander w${1 + k % 3}" style="animation-delay:-${k * 0.4}s"><circle cx="${x}" cy="${y}" r="4" class="p-water"/><circle cx="${x - 5}" cy="${y + 4}" r="2.5" class="p-water"/><circle cx="${x + 5}" cy="${y + 4}" r="2.5" class="p-water"/></g>`;
        });
      }
    } else if (s.type === 'molecular') {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const sp = this.state === 'solid' ? 30 : 36;
        const x = (i - 1) * sp, y = (j - 1) * sp;
        const anim = moving ? `class="wander w${1 + (i + j) % 3}" style="animation-delay:-${(i * 0.5 + j * 0.3).toFixed(2)}s"` : '';
        h += `<g ${anim}><circle cx="${x - 6}" cy="${y}" r="8" class="p-mol"/><circle cx="${x + 6}" cy="${y}" r="8" class="p-mol"/></g>`;
      }
    } else if (this.sub === 'graphite') {
      [-30, 0, 30].forEach((y, li) => {
        let d = '';
        for (let k = -4; k <= 4; k++) d += `${k === -4 ? 'M' : 'L'}${k * 14} ${y + (k % 2 ? 5 : -5)} `;
        h += `<path d="${d}" class="p-layer"/>`;
        for (let e = 0; e < 2; e++) h += `<circle cx="0" cy="${y}" r="3" class="p-elec slide" style="animation-delay:-${(li * 0.7 + e * 1.1).toFixed(2)}s"/>`;
      });
    } else {
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        const x = i * 22 + (j % 2 ? 11 : 0), y = j * 20;
        h += `<line x1="${x}" y1="${y}" x2="${x + 22}" y2="${y}" class="p-bond"/><line x1="${x}" y1="${y}" x2="${x + 11}" y2="${y + 20}" class="p-bond"/><circle cx="${x}" cy="${y}" r="4.5" class="p-c"/>`;
      }
    }
    return h;
  }

  render() {
    const s = PROP_SUBS[this.sub];
    const on = this.conducts();
    this.tested.add(this.sub + ':' + this.state);
    let svg = `<svg viewBox="0 0 470 290" class="sim-svg" role="img" aria-label="Conductivity tester">`;
    svg += `<defs><clipPath id="pvClip"><circle cx="0" cy="0" r="62"/></clipPath><radialGradient id="glow"><stop offset="0" stop-color="#fde047" stop-opacity=".9"/><stop offset="1" stop-color="#fde047" stop-opacity="0"/></radialGradient></defs>`;
    // wires
    svg += `<path d="M44 120 V40 H192 M228 40 H254 V150" class="wire ${on ? 'live' : ''}"/>`;
    svg += `<path d="M172 150 V100 H104 V210 H44 V172" class="wire ${on ? 'live' : ''}"/>`;
    // battery
    svg += `<rect x="30" y="120" width="28" height="52" rx="4" class="battery"/><rect x="38" y="114" width="12" height="6" class="battery-top"/><text x="44" y="141" text-anchor="middle" class="bat-txt">+</text><text x="44" y="164" text-anchor="middle" class="bat-txt">−</text>`;
    // bulb
    if (on) svg += `<circle cx="210" cy="40" r="40" fill="url(#glow)"/>`;
    svg += `<circle cx="210" cy="40" r="17" class="bulb ${on ? 'on' : ''}"/><path d="M203 44 q7 -12 14 0" class="filament"/>`;
    // container
    const molten = this.state === 'molten';
    if (molten) {
      svg += `<path d="M178 262 l8 -18 l8 18 z M200 262 l8 -22 l8 22 z M222 262 l8 -18 l8 18 z" class="flame"/>`;
    }
    svg += `<path d="M150 130 V232 q0 10 10 10 H266 q10 0 10 -10 V130" class="beaker"/>`;
    if (this.state === 'solid') svg += `<polygon points="160,242 160,196 176,184 250,184 266,196 266,242" class="crystal ${s.type}"/>`;
    if (molten) svg += `<path d="M151 170 H275 V232 q0 9 -9 9 H160 q-9 0 -9 -9 z" class="melt ${s.type}"/>`;
    if (this.state === 'dissolved') svg += `<path d="M151 150 H275 V232 q0 9 -9 9 H160 q-9 0 -9 -9 z" class="water"/>`;
    // electrodes
    svg += `<rect x="168" y="146" width="8" height="84" class="electrode"/><rect x="250" y="146" width="8" height="84" class="electrode"/>`;
    // particle view
    svg += `<g transform="translate(385 150)"><circle r="64" class="pv-ring"/><g clip-path="url(#pvClip)"><circle r="62" class="pv-bg ${this.state}"/>${this.particles()}</g></g>`;
    svg += `<text x="385" y="74" text-anchor="middle" class="pv-title">Particle view</text>`;
    svg += `<line x1="276" y1="190" x2="322" y2="160" class="pv-pointer"/>`;
    svg += '</svg>';

    const stateBtn = (k, label) => {
      const ok = this.available(k);
      let why = '';
      if (!ok && k === 'dissolved') why = ' (insoluble)';
      if (!ok && k === 'molten') why = ' (too high to melt)';
      return `<button type="button" class="tool ${this.state === k ? 'on' : ''}" data-state="${k}" ${ok ? '' : 'disabled'}>${label}${why}</button>`;
    };
    this.root.innerHTML = `<div class="sim">
      <div class="sim-ctrls"><span class="tool-label">Substance:</span>${this.keys.map(k => `<button type="button" class="tool ${this.sub === k ? 'on' : ''}" data-sub="${k}">${cap(PROP_SUBS[k].n)}</button>`).join('')}</div>
      <div class="sim-ctrls"><span class="tool-label">State:</span>${stateBtn('solid', '🧊 Solid')}${stateBtn('molten', '🔥 Molten (melted)')}${stateBtn('dissolved', '💧 Dissolved in water')}</div>
      ${svg}
      <div class="sim-status ${on ? 'on' : ''}">${on ? '💡 Bulb ON — current flows' : '⚫ Bulb OFF — no current'}: ${s.n}, ${this.state === 'dissolved' ? 'dissolved in water' : this.state}</div>
    </div>`;
  }
}

/* ============================================================
   SIMULATION 2 – applying a force: ionic lattice vs graphite layers
   ============================================================ */
class ForceModel {
  constructor(root, kind) {
    this.root = root;
    this.kind = kind;
    this.stage = 0;
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-force]');
      if (!b) return;
      if (b.dataset.force === 'go' && this.stage === 0) this.run();
      if (b.dataset.force === 'reset') { this.stage = 0; this.update(); }
    });
    this.render();
  }

  latticeSVG() {
    let top = '', bottom = '';
    const sp = 40, x0 = 70, y0 = 52;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      const pos = (r + c) % 2 === 0;
      const x = x0 + c * sp, y = y0 + r * sp;
      const g = `<g><circle cx="${x}" cy="${y}" r="${pos ? 11 : 15}" class="${pos ? 'p-pos' : 'p-neg'}"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="p-sign big">${pos ? '+' : '−'}</text></g>`;
      if (r < 2) top += g; else bottom += g;
    }
    let rep = '';
    for (let c = 1; c < 7; c++) {
      const x = x0 + c * sp;
      rep += `<g class="repel"><line x1="${x}" y1="${y0 + sp + 16}" x2="${x}" y2="${y0 + sp + 8}" /><line x1="${x}" y1="${y0 + 2 * sp - 16}" x2="${x}" y2="${y0 + 2 * sp - 8}"/></g>`;
    }
    return `<svg viewBox="0 0 420 220" class="sim-svg force">
      <path d="M40 112 H400" class="slip-line"/>
      <g class="force-top">${top}<g class="repel-wrap">${rep}</g></g><g>${bottom}</g>
      <g class="hammer"><rect x="2" y="44" width="30" height="34" rx="4"/><rect x="-40" y="56" width="44" height="10" rx="3"/></g>
    </svg>`;
  }

  graphiteSVG() {
    let layers = '';
    [40, 80, 120, 160].forEach((y, li) => {
      let d = '';
      for (let k = 0; k <= 14; k++) d += `${k === 0 ? 'M' : 'L'}${60 + k * 22} ${y + (k % 2 ? 7 : -7)} `;
      const atoms = Array.from({ length: 15 }, (_, k) => `<circle cx="${60 + k * 22}" cy="${y + (k % 2 ? 7 : -7)}" r="4.5" class="atom-c"/>`).join('');
      layers += `<g class="${li < 2 ? 'force-top' : ''}"><path d="${d}" class="cov-line"/>${atoms}</g>`;
    });
    return `<svg viewBox="0 0 420 220" class="sim-svg force">
      <path d="M40 100 H400" class="slip-line"/>${layers}
      <g class="hammer"><rect x="2" y="30" width="30" height="34" rx="4"/><rect x="-40" y="42" width="44" height="10" rx="3"/></g>
    </svg>`;
  }

  run() {
    this.stage = 1; this.update();
    setTimeout(() => { if (this.stage === 1) { this.stage = 2; this.update(); } }, 1000);
    if (this.kind === 'ionic') setTimeout(() => { if (this.stage === 2) { this.stage = 3; this.update(); } }, 2400);
  }

  update() {
    const st = this.root.querySelector('.force-stage');
    if (!st) return this.render();
    st.className = `force-stage s${this.stage} ${this.kind}`;
    this.root.querySelector('[data-force="go"]').disabled = !!this.stage;
    this.root.querySelector('.sim-status').textContent = this.notes()[Math.min(this.stage, this.notes().length - 1)];
  }

  notes() {
    return this.kind === 'ionic'
      ? ['A regular lattice of alternating + and − ions.', 'A force pushes the top layers along by one ion…', 'Now ions with the SAME charge are next to each other — they repel!', 'The layers push apart and the crystal shatters.']
      : ['Layers of carbon atoms, each layer held together by strong covalent bonds.', 'A force pushes on the top layers…', 'The layers slide over each other easily — nothing breaks.'];
  }

  render() {
    const ionic = this.kind === 'ionic';
    const notes = this.notes();
    this.root.innerHTML = `<div class="sim">
      <div class="sim-ctrls">
        <button type="button" class="tool" data-force="go" ${this.stage ? 'disabled' : ''}>🔨 Apply a force</button>
        <button type="button" class="tool ghost" data-force="reset">↺ Reset</button>
      </div>
      <div class="force-stage s${this.stage} ${this.kind}">${ionic ? this.latticeSVG() : this.graphiteSVG()}</div>
      <div class="sim-status">${notes[Math.min(this.stage, notes.length - 1)]}</div>
    </div>`;
  }
}

/* ============================================================
   QUESTION BANK (facts, with optional figures)
   ============================================================ */
const PROP_FACTS = [
  // ---------- Level 1 ----------
  { lv: 1, tag: 'both', q: 'A spoon made of solid salt or solid sugar would be…', a: 'A poor conductor of heat (a thermal insulator)', d: ['An excellent conductor of heat, like copper', 'A good conductor of heat but not electricity', 'Hot to touch even at room temperature'], ex: 'Ionic and simple molecular solids have no free electrons to carry heat energy quickly, so they are poor thermal conductors (insulators). Metals conduct heat well because of their delocalised electrons.' },
  { lv: 2, tag: 'molecular', q: 'Which of these is a very good conductor of <b>heat</b> but does <b>not</b> conduct electricity?', a: 'Diamond', d: ['Graphite', 'Sodium chloride', 'Wax (a simple molecular solid)'], ex: 'Diamond has no free electrons, so it is an electrical insulator. But its rigid, strongly bonded network passes vibrations (heat) from atom to atom extremely well — better than copper. Graphite conducts both heat and electricity.' },
  { lv: 2, tag: 'molecular', q: 'Why is graphite used for electrodes and also conducts heat well along its layers?', a: 'Each carbon has one delocalised electron that can move along the layers', d: ['It contains ions that are free to move', 'Its layers are held by strong ionic bonds', 'It is a simple molecular substance'], ex: 'Each C atom forms 3 covalent bonds; the 4th outer electron is delocalised. These mobile electrons carry charge and heat energy along the layers.' },
  { lv: 3, tag: 'both', q: 'A student finds that substance Q melts at 80 °C, does not conduct electricity in any state and is a poor conductor of heat. Q is most likely…', a: 'A simple molecular substance', d: ['An ionic compound', 'A giant covalent substance like diamond', 'Graphite'], ex: 'A low melting point means weak forces between molecules. No ions or free electrons → no electrical conduction, and poor heat conduction too.' },
  { lv: 1, tag: 'ionic', q: 'In ionic bonding, what happens to the electrons?', a: 'They are transferred from a metal atom to a non-metal atom', d: ['They are shared between two non-metal atoms', 'They are shared between two metal atoms', 'They are destroyed when the ions form'], ex: 'Metal atoms lose electrons and non-metal atoms gain them. The positive and negative ions formed attract each other strongly.' },
  { lv: 1, tag: 'molecular', q: 'In a covalent bond, what do the two atoms do?', a: 'Share a pair of electrons', d: ['Transfer electrons to form ions', 'Swap protons', 'Lose all their outer electrons'], ex: 'A covalent bond is a shared pair of electrons between two non-metal atoms.' },
  { lv: 1, tag: 'ionic', q: 'Ionic compounds usually have…', a: 'High melting and boiling points', d: ['Low melting and boiling points', 'Melting points below 0 °C', 'No melting point at all'], ex: 'The strong electrostatic attraction between oppositely charged ions takes a lot of energy to overcome (NaCl melts at 801 °C).' },
  { lv: 1, tag: 'molecular', q: 'Simple molecular substances usually have…', a: 'Low melting and boiling points', d: ['Very high melting points', 'Good electrical conductivity when solid', 'A giant lattice of ions'], ex: 'Only the weak forces between molecules need to be overcome to melt or boil them.' },
  { lv: 1, tag: 'ionic', q: 'At room temperature (25 °C), what state are ionic compounds?', a: 'Solid', d: ['Liquid', 'Gas', 'It depends on their colour'], ex: 'Their melting points are far above room temperature, so they are crystalline solids.' },
  { lv: 1, tag: 'molecular', q: 'Which of these is a gas at room temperature?', a: 'Methane, CH₄', d: ['Sodium chloride, NaCl', 'Magnesium oxide, MgO', 'Diamond, C'], ex: 'Methane is simple molecular with very weak forces between its molecules — it boils at −162 °C.' },
  { lv: 1, tag: 'both', q: 'Which substance conducts electricity when dissolved in water?', a: 'Sodium chloride (salt)', d: ['Glucose (sugar)', 'Ethanol', 'Iodine'], ex: 'Dissolved ionic compounds have ions that are free to move and carry charge. Sugar and ethanol dissolve as neutral molecules; iodine barely dissolves.' },
  { lv: 1, tag: 'ionic', q: 'Ionic crystals are hard, but when hit with a hammer they…', a: 'Shatter — they are brittle', d: ['Bend without breaking', 'Squash like clay', 'Melt instantly'], ex: 'A shift of the layers lines up ions with the same charge. They repel, so the crystal splits apart.' },
  { lv: 1, tag: 'ionic', fig: 'nacl', q: 'The diagram shows the structure of sodium chloride. What is this type of structure called?', a: 'A giant ionic lattice', d: ['A simple molecule', 'A giant covalent network', 'Layers of graphite'], ex: 'Sodium chloride is a giant ionic lattice: a regular 3D arrangement of alternating Na⁺ and Cl⁻ ions held by strong electrostatic forces.' },
  { lv: 1, tag: 'ionic', fig: 'transfer', q: 'What type of bonding is shown in the diagram?', a: 'Ionic — an electron is transferred', d: ['Covalent — electrons are shared', 'Metallic — electrons are delocalised', 'No bonding takes place'], ex: 'Sodium gives its outer electron to chlorine, forming Na⁺ and Cl⁻ ions which attract each other.' },
  { lv: 1, tag: 'molecular', fig: 'sharing', q: 'What type of bonding is shown in the diagram?', a: 'Covalent — a pair of electrons is shared', d: ['Ionic — an electron is transferred', 'Metallic — electrons are delocalised', 'No bonding takes place'], ex: 'H and Cl each provide one electron to make a shared pair — a single covalent bond.' },
  { lv: 1, tag: 'ionic', q: 'Table salt is the common name for which compound?', a: 'Sodium chloride, NaCl', d: ['Sodium carbonate, Na₂CO₃', 'Calcium carbonate, CaCO₃', 'Sodium hydroxide, NaOH'], ex: 'Table salt is sodium chloride, a giant ionic lattice of Na⁺ and Cl⁻ ions.' },
  { lv: 1, tag: 'molecular', q: 'Diamond and graphite are both made of…', a: 'Only carbon atoms', d: ['Sodium and chloride ions', 'Carbon dioxide molecules', 'Carbon and hydrogen atoms'], ex: 'Diamond and graphite are two forms (allotropes) of pure carbon. Their atoms are bonded in different arrangements.' },
  { lv: 1, tag: 'molecular', q: 'Which of these substances is the hardest?', a: 'Diamond', d: ['Graphite', 'Sodium chloride', 'Iodine'], ex: 'Every carbon atom in diamond is held by four strong covalent bonds in a rigid 3D network.' },
  { lv: 1, tag: 'ionic', q: 'An ionic bond is the attraction between…', a: 'Oppositely charged ions', d: ['A shared pair of electrons and two nuclei', 'Neighbouring neutral molecules', 'Two atoms of the same element'], ex: 'Ionic bonding is the strong electrostatic attraction between positive and negative ions.' },
  { lv: 1, tag: 'molecular', q: 'Many simple molecular substances, such as wax and iodine,…', a: 'Do not dissolve well in water', d: ['Dissolve easily and conduct electricity', 'React with water to form ions', 'Are always gases'], ex: 'Many simple molecular substances are insoluble in water. Some (like sugar and ethanol) do dissolve — but they still don’t conduct, because no ions form.' },

  // ---------- Level 2 ----------
  { lv: 2, tag: 'ionic', q: 'Why do ionic compounds have high melting points?', a: 'Lots of energy is needed to overcome the strong electrostatic attractions between ions in the lattice', d: ['The covalent bonds inside each molecule have to break', 'The ions are very heavy', 'Metals always have high melting points'], ex: 'Every ion is attracted to all the oppositely charged ions around it, in every direction, throughout the giant lattice.' },
  { lv: 2, tag: 'molecular', q: 'Why do simple molecular substances have low melting and boiling points?', a: 'Only the weak forces between molecules need to be overcome', d: ['Their covalent bonds are weak', 'They contain ions that are free to move', 'Their atoms are very small'], ex: 'Melting or boiling separates whole molecules from each other. The strong covalent bonds inside each molecule do not break.' },
  { lv: 2, tag: 'molecular', q: 'When water boils, what is overcome?', a: 'The forces between water molecules', d: ['The O–H covalent bonds inside each molecule', 'Ionic bonds between H⁺ and O²⁻ ions', 'The forces holding the nucleus together'], ex: 'Steam is still made of H₂O molecules. Only the intermolecular forces are overcome when water boils.' },
  { lv: 2, tag: 'ionic', q: 'Why does SOLID sodium chloride not conduct electricity?', a: 'Its ions are held in fixed positions and cannot move', d: ['It does not contain any ions', 'Its electrons are shared in covalent bonds', 'Its ions lose their charge in the solid'], ex: 'To conduct, charged particles must be able to move. In the solid lattice the ions can only vibrate in place.' },
  { lv: 2, tag: 'ionic', q: 'Why does sodium chloride conduct when molten or dissolved in water?', a: 'Its ions are free to move and carry charge', d: ['Electrons flow through the lattice', 'Its molecules carry the charge', 'It turns into a metal'], ex: 'Melting or dissolving breaks up the lattice, so the Na⁺ and Cl⁻ ions can move towards the electrodes.' },
  { lv: 2, tag: 'molecular', q: 'A solution of sugar in water does not conduct electricity. Why?', a: 'Sugar dissolves as neutral molecules, so there are no ions to carry charge', d: ['Sugar does not dissolve in water', 'The sugar ions are fixed in a lattice', 'Water blocks all electric current'], ex: 'Sugar molecules spread out through the water but stay as uncharged molecules.' },
  { lv: 2, tag: 'molecular', q: 'Which statement about the forces in a simple molecular substance is correct?', a: 'Covalent bonds within molecules are much stronger than the forces between molecules', d: ['The forces between molecules are stronger than the covalent bonds', 'Covalent bonds and intermolecular forces are equally strong', 'There are no forces between the molecules'], ex: 'That is why simple molecular substances melt easily (weak forces between molecules) without their molecules falling apart (strong covalent bonds).' },
  { lv: 2, tag: 'molecular', fig: 'iodine', q: 'The diagram shows solid iodine, I₂. What type of structure is this?', a: 'Simple molecular', d: ['Giant ionic lattice', 'Giant covalent network', 'Metallic lattice'], ex: 'Iodine is made of separate I₂ molecules held together by weak intermolecular forces.' },
  { lv: 2, tag: 'molecular', fig: 'iodine', q: 'In solid iodine (shown), which are the WEAKEST?', a: 'The forces between the I₂ molecules', d: ['The covalent bond inside each I₂ molecule', 'The ionic bonds between I⁺ and I⁻ ions', 'They are all equally strong'], ex: 'The weak forces between molecules are why iodine melts at only 114 °C (and sublimes when warmed).' },
  { lv: 2, tag: 'both', q: 'A white solid melts at 186 °C and dissolves in water, but the solution does NOT conduct electricity. It is most likely…', a: 'A simple molecular compound', d: ['An ionic compound', 'A giant covalent substance', 'A metal'], ex: 'Fairly low melting point + non-conducting solution = neutral molecules. (This is sucrose — table sugar.)' },
  { lv: 2, tag: 'both', q: 'A white solid melts at 772 °C. It conducts when molten or dissolved, but not as a solid. It is most likely…', a: 'An ionic compound', d: ['A simple molecular compound', 'A giant covalent substance', 'A metal'], ex: 'High melting point and conducting only when the ions can move is the signature of an ionic compound. (This is calcium chloride.)' },
  { lv: 2, tag: 'ionic', fig: 'nacl', q: 'In the sodium chloride lattice, how many Cl⁻ ions surround each Na⁺ ion?', a: '6', d: ['1', '4', '8'], ex: 'Each ion has 6 nearest neighbours of the opposite charge: above, below, left, right, in front and behind.' },
  { lv: 2, tag: 'both', q: 'Ice melts at 0 °C but sodium chloride melts at 801 °C. Which is the best explanation?', a: 'Melting ice overcomes weak forces between molecules; melting NaCl overcomes strong attractions between ions', d: ['Ice has stronger bonds than sodium chloride', 'Sodium chloride molecules are heavier', 'Ice is an ionic compound'], ex: 'Weak intermolecular forces vs a giant lattice of strongly attracted ions.' },

  // ---------- Level 3 ----------
  { lv: 3, tag: 'molecular', fig: 'diamond', q: 'What type of structure is shown? (Each circle is a carbon atom.)', a: 'Giant covalent — diamond', d: ['Giant covalent — graphite', 'Giant ionic lattice', 'Simple molecular'], ex: 'Each carbon atom is covalently bonded to 4 others in a rigid 3D tetrahedral network.' },
  { lv: 3, tag: 'molecular', fig: 'graphite', q: 'What type of structure is shown? (Each circle is a carbon atom.)', a: 'Giant covalent — graphite', d: ['Giant covalent — diamond', 'Giant ionic lattice', 'Simple molecular'], ex: 'Graphite has flat layers of hexagons (each C bonded to 3 others) with weak forces between the layers.' },
  { lv: 3, tag: 'molecular', q: 'Why is diamond extremely hard?', a: 'Each carbon atom forms four strong covalent bonds in a rigid 3D network', d: ['It has strong ionic bonds', 'It has weak forces between its layers', 'Its small molecules are packed closely together'], ex: 'To scratch or break diamond you have to break many strong covalent bonds.' },
  { lv: 3, tag: 'molecular', q: 'Why does graphite conduct electricity?', a: 'Each carbon forms only 3 bonds, leaving one delocalised electron per atom that can move', d: ['It contains ions that move between the layers', 'It is a metal', 'Each carbon forms 4 bonds that carry the current'], ex: 'The delocalised electrons can move along the layers and carry charge.' },
  { lv: 3, tag: 'molecular', q: 'Why does diamond NOT conduct electricity?', a: 'All four outer electrons of each carbon are used in covalent bonds, so there are no free electrons or ions', d: ['Its delocalised electrons are trapped between layers', 'Its ions are held in fixed positions', 'It is a simple molecular substance'], ex: 'No charged particles are free to move, so no current can flow.' },
  { lv: 3, tag: 'molecular', q: 'Diamond and graphite are covalent, yet both melt (sublime) above 3500 °C. Why?', a: 'Melting means breaking many strong covalent bonds in a giant structure', d: ['They have strong forces between small molecules', 'They are really ionic compounds', 'Carbon atoms are very heavy'], ex: 'In a giant covalent structure there are no separate molecules — the whole structure is held by covalent bonds.' },
  { lv: 3, tag: 'molecular', q: 'Graphite is used in pencils and as a lubricant because…', a: 'Its layers are held by weak forces, so they slide over each other', d: ['Its covalent bonds are weak', 'It contains free ions', 'It is a liquid at room temperature'], ex: 'Within each layer the covalent bonds are strong; between the layers the forces are weak.' },
  { lv: 3, tag: 'molecular', q: 'Silicon dioxide (sand) melts at 1710 °C, is insoluble and never conducts. Its structure is…', a: 'Giant covalent', d: ['Simple molecular', 'Giant ionic', 'Metallic'], ex: 'Like diamond, SiO₂ is a 3D network of strong covalent bonds (each Si bonded to 4 O, each O to 2 Si).' },
  { lv: 3, tag: 'molecular', q: 'Iodine turns straight from a solid into a purple gas when gently warmed. What does this show?', a: 'The forces between I₂ molecules are weak', d: ['The I–I covalent bond is weak and breaks', 'Iodine is an ionic compound', 'Iodine contains delocalised electrons'], ex: 'The purple gas is still I₂ molecules — the covalent bonds do not break.' },
  { lv: 3, tag: 'ionic', q: 'Magnesium oxide melts at 2852 °C, but sodium chloride melts at 801 °C. Why?', a: 'Mg²⁺ and O²⁻ have larger charges, so the attraction between the ions is stronger', d: ['MgO forms larger molecules', 'MgO has covalent bonds', 'NaCl contains more ions'], ex: 'Doubling both charges makes the electrostatic attraction much stronger, so more energy is needed to separate the ions.' },
  { lv: 3, tag: 'ionic', q: 'Why can water dissolve many ionic compounds?', a: 'The slightly charged ends of polar water molecules attract the ions and pull them out of the lattice', d: ['Water splits the ions into neutral atoms', 'Ionic compounds are made of small molecules', 'Water is an ionic compound too'], ex: 'Water molecules cluster around each ion, separating them from the lattice.' },
  { lv: 3, tag: 'both', q: 'Which list is in order of INCREASING melting point?', a: 'Methane < iodine < sodium chloride < diamond', d: ['Diamond < sodium chloride < iodine < methane', 'Iodine < methane < diamond < sodium chloride', 'Sodium chloride < methane < diamond < iodine'], ex: 'Methane −182 °C, iodine 114 °C, sodium chloride 801 °C, diamond ≈ 3550 °C: weak intermolecular forces < strong ionic attractions < giant covalent network.' },
  { lv: 3, tag: 'molecular', q: 'Diamond and graphite are both pure carbon. Which property do they share?', a: 'A very high melting point', d: ['Good electrical conductivity', 'Extreme hardness', 'Slippery layers'], ex: 'Both are giant covalent structures, so both need many strong covalent bonds broken to melt.' },
  { lv: 3, tag: 'both', q: 'Which of these substances conducts electricity as a solid?', a: 'Graphite', d: ['Diamond', 'Sodium chloride', 'Silicon dioxide'], ex: 'Graphite has delocalised electrons that can move. The ions in solid NaCl are fixed, and diamond and SiO₂ have no free charged particles.' },
  { lv: 3, tag: 'molecular', q: 'In graphite, how many other carbon atoms is each carbon atom covalently bonded to?', a: '3', d: ['4', '2', '6'], ex: 'Three bonds within the layer; the fourth outer electron is delocalised.' }
];

/* ============================================================
   QUESTION GENERATORS
   each returns { key, tag, stem, figure?, mount?, a, d, ex, hint, summary }
   ============================================================ */
const DEFAULT_PROP_HINT = 'Think about the particles: ions in a giant lattice, separate molecules with weak forces between them, or a giant network of covalent bonds?';

function genFact(level) {
  const pool = PROP_FACTS.map((f, i) => ({ ...f, i })).filter(f => f.lv === level);
  return pool.map(f => () => ({
    key: 'fact:' + f.i, tag: f.tag, stem: f.q, figure: f.fig ? FIGURES[f.fig]() : '',
    a: f.a, d: f.d, ex: f.ex, hint: f.hint || DEFAULT_PROP_HINT, summary: f.q
  }));
}

function genPair() {
  const metals = ['sodium', 'potassium', 'magnesium', 'calcium', 'lithium', 'aluminium'];
  const nonmetals = ['chlorine', 'oxygen', 'fluorine', 'sulfur', 'bromine', 'nitrogen'];
  const nnPairs = [['carbon', 'oxygen'], ['hydrogen', 'chlorine'], ['nitrogen', 'hydrogen'], ['sulfur', 'oxygen'], ['carbon', 'hydrogen'], ['phosphorus', 'chlorine'], ['nitrogen', 'oxygen'], ['carbon', 'chlorine']];
  const ionic = Math.random() < 0.5;
  const mn = () => `${cap(pick(metals))} and ${pick(nonmetals)}`;
  const nn = () => { const [a, b] = pick(nnPairs); return `${cap(a)} and ${b}`; };
  let a, d;
  if (ionic) { a = mn(); d = []; while (d.length < 3) { const x = nn(); if (!d.includes(x)) d.push(x); } }
  else { a = nn(); d = []; while (d.length < 3) { const x = mn(); if (!d.includes(x)) d.push(x); } }
  return {
    key: 'pair:' + a, tag: ionic ? 'ionic' : 'molecular',
    stem: `Which pair of elements would most likely form ${ionic ? 'an <b>ionic</b>' : 'a <b>covalent (molecular)</b>'} compound?`,
    a, d, hint: 'Use the periodic table: is each element a metal or a non-metal?',
    ex: ionic ? 'A metal and a non-metal form an ionic compound: the metal transfers electrons to the non-metal.' : 'Two non-metals form covalent bonds by sharing electrons.',
    summary: `Which pair forms ${ionic ? 'an ionic' : 'a covalent'} compound?`
  };
}

function genStateFromData() {
  const key = pick(['NaCl', 'KI', 'I2', 'S8', 'C2H5OH', 'C6H14', 'CH4', 'NH3', 'MgO', 'C10H8']);
  const s = PROP_SUBS[key];
  const ans = stateAt25(s);
  return {
    key: 'state:' + key, tag: tagFor(s.type),
    stem: `Use the data to decide: what is the state of <b>${s.n}</b> at room temperature (25 °C)?`,
    figure: `<div class="table-wrap"><table class="data-table small"><thead><tr><th>Substance</th><th>Melting point (°C)</th><th>Boiling point (°C)</th></tr></thead>
      <tbody><tr><th>${cap(s.n)}</th><td>${fmtT(s.mp)}</td><td>${fmtT(s.bp)}</td></tr></tbody></table></div>`,
    a: ans, d: ['Solid', 'Liquid', 'Gas'].filter(x => x !== ans),
    hint: 'Below its melting point a substance is solid; between melting and boiling point it is liquid; above its boiling point it is a gas.',
    ex: `25 °C is ${s.mp > 25 ? 'below the melting point' : s.bp < 25 ? 'above the boiling point' : 'between the melting and boiling points'} (${fmtT(s.mp)} °C / ${fmtT(s.bp)} °C), so ${s.n} is a <b>${ans.toLowerCase()}</b>.`,
    summary: `State of ${s.n} at 25 °C`
  };
}

function genBarChart(level) {
  const named = level === 1;
  if (!named && Math.random() < 0.4) {
    // which is a gas at room temperature? (boiling points)
    const gas = pick(['CH4', 'NH3']);
    const others = pickN(['NaCl', 'C2H5OH', 'I2', 'C6H14', 'KI', 'S8'], 3);
    const keys = shuffle([gas, ...others]);
    const labels = ['A', 'B', 'C', 'D'];
    const ans = labels[keys.indexOf(gas)];
    return {
      key: 'barbp:' + keys.join(','), tag: 'molecular',
      stem: 'The bar chart shows the <b>boiling points</b> of four substances. Which one is a <b>gas</b> at room temperature?',
      figure: barChartSVG(keys.map((k, i) => ({ label: labels[i], value: PROP_SUBS[k].bp })), { roomTemp: true, title: 'Boiling points' }),
      a: 'Substance ' + ans, d: labels.filter(l => l !== ans).map(l => 'Substance ' + l),
      hint: 'A substance is a gas when the temperature is above its boiling point.',
      ex: `Only substance ${ans} (${PROP_SUBS[gas].n}) boils below 25 °C, so it is already a gas at room temperature. Its very low boiling point shows weak forces between its molecules — it is simple molecular.`,
      summary: 'Bar chart: which is a gas at room temperature?'
    };
  }
  const target = pick(['ionic', 'molecular']);
  const other = target === 'ionic' ? 'molecular' : 'ionic';
  const t = pick(subsOfType(target, s => s.mp !== null));
  const o = pickN(subsOfType(other, s => s.mp !== null), 3);
  const keys = shuffle([t, ...o]);
  const labels = named ? keys.map(k => cap(PROP_SUBS[k].n.replace(/ \(.*\)/, ''))) : ['A', 'B', 'C', 'D'];
  const ans = labels[keys.indexOf(t)];
  return {
    key: 'bar:' + keys.join(','), tag: tagFor(target),
    stem: `The bar chart shows the <b>melting points</b> of four substances. Which is most likely ${target === 'ionic' ? 'an <b>ionic</b> compound' : 'a <b>simple molecular</b> substance'}?`,
    figure: barChartSVG(keys.map((k, i) => ({ label: labels[i], value: PROP_SUBS[k].mp })), { showValues: named, title: 'Melting points' }),
    a: named ? ans : 'Substance ' + ans, d: labels.filter(l => l !== ans).map(l => named ? l : 'Substance ' + l),
    hint: 'Ionic compounds have high melting points (strong attractions between ions); simple molecular substances have low ones (weak forces between molecules).',
    ex: `${named ? ans : 'Substance ' + ans + ' (' + PROP_SUBS[t].n + ')'} has ${target === 'ionic' ? 'a much higher' : 'a much lower'} melting point (${fmtT(PROP_SUBS[t].mp)} °C) than the others${target === 'ionic' ? ' — strong electrostatic attractions between ions' : ' — only weak forces between molecules'}.`,
    summary: `Bar chart: which is ${TYPE_SHORT[target]}?`
  };
}

function genTable(level) {
  const types = level >= 3 ? ['ionic', 'molecular', 'giant'] : ['ionic', 'molecular'];
  const asState = level === 2 && Math.random() < 0.25;
  if (asState) {
    const liquid = pick(['C2H5OH', 'C6H14']);
    const rest = shuffle([pick(['CH4', 'NH3']), pick(['NaCl', 'KI', 'CaCl2']), pick(['I2', 'S8', 'C10H8'])]);
    const keys = shuffle([liquid, ...rest]);
    const ans = LETTERS[keys.indexOf(liquid)];
    return {
      key: 'tabliq:' + keys.join(','), tag: 'molecular',
      stem: 'Use the data table. Which substance is a <b>liquid</b> at room temperature (25 °C)?',
      figure: dataTableHTML(keys, LETTERS),
      a: 'Substance ' + ans, d: LETTERS.filter(l => l !== ans).map(l => 'Substance ' + l),
      hint: 'A liquid at 25 °C has a melting point below 25 °C and a boiling point above 25 °C.',
      ex: `Substance ${ans} (${PROP_SUBS[liquid].n}) melts at ${fmtT(PROP_SUBS[liquid].mp)} °C and boils at ${fmtT(PROP_SUBS[liquid].bp)} °C, so it is a liquid at 25 °C.`,
      summary: 'Data table: which is a liquid at 25 °C?'
    };
  }
  const target = pick(types);
  const t = pick(subsOfType(target, s => s.mp !== null || target === 'giant'));
  const others = [];
  types.filter(x => x !== target).forEach(x => others.push(pick(subsOfType(x))));
  while (others.length < 3) {
    const x = pick(subsOfType(pick(types.filter(y => y !== target))));
    if (!others.includes(x)) others.push(x);
  }
  const keys = shuffle([t, ...others]);
  const ans = LETTERS[keys.indexOf(t)];
  const s = PROP_SUBS[t];
  const why = {
    ionic: `high melting point (${fmtT(s.mp)} °C) and it conducts only when molten or dissolved — its ions are fixed in the solid but free to move in the liquid.`,
    molecular: `low melting point (${fmtT(s.mp)} °C) and it never conducts — weak forces between neutral molecules.`,
    giant: `very high melting point (${s.mpNote || fmtT(s.mp)} °C), insoluble${s.cs ? ', and it conducts as a solid (graphite’s delocalised electrons)' : ' and it does not conduct'} — a giant network of strong covalent bonds.`
  }[target];
  return {
    key: 'tab:' + keys.join(','), tag: tagFor(target),
    stem: `Use the data table. Which substance is most likely ${target === 'ionic' ? 'an <b>ionic compound</b>' : target === 'molecular' ? 'a <b>simple molecular</b> substance' : 'a <b>giant covalent</b> substance'}?`,
    figure: dataTableHTML(keys, LETTERS),
    a: 'Substance ' + ans, d: LETTERS.filter(l => l !== ans).map(l => 'Substance ' + l),
    hint: 'Compare melting points and conductivity: ionic = high mp, conducts only when molten/dissolved; simple molecular = low mp, never conducts; giant covalent = very high mp, insoluble.',
    ex: `Substance ${ans} is ${s.n}: ${why}`,
    summary: `Data table: which is ${TYPE_SHORT[target]}?`
  };
}

function genHeating(level) {
  const key = pick(['NaCl', 'KI', 'KBr', 'CaCl2', 'I2', 'S8', 'C10H8']);
  const s = PROP_SUBS[key];
  const fig = heatingCurveSVG(s);
  if (level === 2 && Math.random() < 0.5) {
    const opts = [s.mp, s.bp, 20, Math.round(s.mp / 2 / 10) * 10].map(v => `${v} °C`);
    return {
      key: 'heatmp:' + key, tag: tagFor(s.type),
      stem: 'A solid is heated steadily and its temperature is recorded. What is its <b>melting point</b>?',
      figure: fig, a: opts[0], d: opts.slice(1),
      hint: 'While a substance melts, its temperature stays constant — look for the first flat section.',
      ex: `The first flat section is melting (${s.mp} °C); the second is boiling (${s.bp} °C). The temperature stays constant while energy is used to overcome the forces between particles.`,
      summary: 'Heating curve: find the melting point'
    };
  }
  const ans = TYPE_LABEL[s.type];
  return {
    key: 'heattype:' + key, tag: tagFor(s.type),
    stem: 'The heating curve is for a white solid that does <b>not</b> conduct electricity as a solid. What type of substance is it most likely to be?',
    figure: fig, a: ans, d: [TYPE_LABEL.ionic, TYPE_LABEL.molecular, TYPE_LABEL.giant].filter(x => x !== ans),
    hint: 'Read the melting point from the first flat section. Is it high (hundreds of °C) or low?',
    ex: `It melts at ${s.mp} °C and boils at ${s.bp} °C. ${s.type === 'ionic' ? 'Such high temperatures show strong attractions between ions — an ionic compound (it is ' + s.n + ').' : 'These low temperatures show only weak forces between molecules — simple molecular (it is ' + s.n + ').'}`,
    summary: 'Heating curve: what type of substance?'
  };
}

function genConductivity(level) {
  const variants = {
    1: ['ionic', 'sugar'],
    2: ['which', 'whyMolten', 'ionic'],
    3: ['solid', 'whyMolten', 'which']
  }[level];
  const v = pick(variants);
  const mk = (keys, o) => ({ ...o, mount: el => new ConductivitySim(el, keys), figure: '' });
  if (v === 'ionic') {
    const k = pick(['NaCl', 'KI', 'CaCl2']);
    return mk([k, 'glucose', 'S8'], {
      key: 'sim-ionic:' + k, tag: 'ionic',
      stem: `Use the conductivity tester to test <b>${PROP_SUBS[k].n}</b> as a solid, when molten and when dissolved. When does it conduct electricity?`,
      a: 'Only when molten or dissolved in water', d: ['Only when solid', 'In every state', 'Never'],
      hint: 'Try all three states for this substance and watch the bulb (and the particle view).',
      ex: 'In the solid the ions are fixed in the lattice. Melting or dissolving frees the ions to move and carry charge.',
      summary: `Conductivity of ${PROP_SUBS[k].n}`
    });
  }
  if (v === 'sugar') {
    return mk(['glucose', 'NaCl', 'S8'], {
      key: 'sim-sugar', tag: 'molecular',
      stem: 'Use the conductivity tester to test <b>glucose (a sugar)</b> in each state. When does it conduct electricity?',
      a: 'Never — in any state', d: ['Only when dissolved in water', 'Only when molten', 'Only when solid'],
      hint: 'Test glucose as a solid, molten and dissolved. Look at the particle view: are there any charged particles?',
      ex: 'Glucose is simple molecular: its molecules are neutral, so even when they move there are no charged particles to carry a current.',
      summary: 'Conductivity of glucose'
    });
  }
  if (v === 'which') {
    const ion = pick(['NaCl', 'KI', 'CaCl2']);
    const keys = shuffle([ion, 'glucose', pick(['S8', 'I2'])]);
    return mk(keys, {
      key: 'sim-which:' + keys.join(','), tag: 'both',
      stem: 'Test each substance with the conductivity tester (as a solid, molten and dissolved where possible). Which one is an <b>ionic compound</b>?',
      a: cap(PROP_SUBS[ion].n), d: keys.filter(k => k !== ion).map(k => cap(PROP_SUBS[k].n)),
      hint: 'An ionic compound conducts when its ions can move — when it is molten or dissolved.',
      ex: `${cap(PROP_SUBS[ion].n)} conducts when molten or dissolved, showing it contains ions. The others never conduct — they are made of neutral molecules.`,
      summary: 'Conductivity tester: which is ionic?'
    });
  }
  if (v === 'whyMolten') {
    const k = pick(['MgO', 'NaCl', 'KBr']);
    return mk([k], {
      key: 'sim-why:' + k, tag: 'ionic',
      stem: `Test <b>${PROP_SUBS[k].n}</b> as a solid and when molten, and watch the particle view. Why does it conduct only when molten${PROP_SUBS[k].sol ? ' or dissolved' : ''}?`,
      a: 'The ions are free to move in the liquid, but fixed in place in the solid', d: ['Electrons are released when it melts', 'The molten substance is made of molecules', 'The solid contains no ions'],
      hint: 'Compare the particle view for the solid and for the molten substance.',
      ex: 'The same ions are present in both states. Only when the lattice breaks down (melting or dissolving) can they move and carry charge.',
      summary: `Why molten ${PROP_SUBS[k].n} conducts`
    });
  }
  // solid conductor (L3)
  const keys = shuffle(['graphite', 'diamond', 'NaCl', 'S8']);
  return mk(keys, {
    key: 'sim-solid:' + keys.join(','), tag: 'molecular',
    stem: 'Test each substance <b>as a solid</b>. Which one conducts electricity in the solid state?',
    a: 'Graphite', d: ['Diamond', 'Sodium chloride', 'Sulfur'],
    hint: 'Set the state to “Solid” and try each substance.',
    ex: 'Graphite has delocalised electrons that move along its layers. Diamond has none; solid NaCl’s ions are fixed; sulfur is made of neutral molecules.',
    summary: 'Which solid conducts?'
  });
}

function genForce(level) {
  const graphite = level >= 3 && Math.random() < 0.5;
  if (graphite) {
    return {
      key: 'force:graphite', tag: 'molecular', figure: '', mount: el => new ForceModel(el, 'graphite'),
      stem: 'Use the model: press “Apply a force” on the layers of graphite. Why is graphite soft and slippery?',
      a: 'The layers are held together by weak forces, so they slide over each other', d: ['The covalent bonds in each layer are weak', 'Graphite contains ions that repel', 'Graphite is made of small separate molecules'],
      hint: 'Watch what happens to the layers. Does anything break?',
      ex: 'Within each layer the carbon atoms are joined by strong covalent bonds, but the forces between layers are weak — so layers slide (useful in pencils and lubricants).',
      summary: 'Model: why graphite is slippery'
    };
  }
  return {
    key: 'force:ionic', tag: 'ionic', figure: '', mount: el => new ForceModel(el, 'ionic'),
    stem: 'Use the model: press “Apply a force” on the ionic lattice. Why do ionic crystals shatter when hit?',
    a: 'The layers shift so ions with the same charge line up and repel', d: ['The covalent bonds between molecules break', 'The ions lose their electrons', 'The ions turn into neutral atoms'],
    hint: 'After the layer moves, look at which ions end up next to each other.',
    ex: 'Ionic crystals are hard (strong attractions) but brittle: a small shift brings like charges together, the repulsion pushes the layers apart and the crystal cleaves.',
    summary: 'Model: why ionic crystals are brittle'
  };
}

/* Pick a generator for this level, respecting the compound-type filter */
/* Turn Unicode subscript digits (₂) into real <sub> tags so they always render small and lowered */
function subify(str) {
  return typeof str === 'string' ? str.replace(/[₀-₉]+/g, m => '<sub>' + [...m].map(ch => SUB_DIGITS.indexOf(ch)).join('') + '</sub>') : str;
}

function makePropsQuestion(level, typeFilter, avoid) {
  const p = pickPropsQuestion(level, typeFilter, avoid);
  return { ...p, stem: subify(p.stem), a: subify(p.a), d: p.d.map(subify), ex: subify(p.ex), hint: subify(p.hint), summary: subify(p.summary) };
}

function pickPropsQuestion(level, typeFilter, avoid) {
  const gens = [];
  const add = (fn, w) => { for (let i = 0; i < w; i++) gens.push(fn); };
  genFact(level).forEach(f => add(f, 1));
  const nf = genFact(level).length;
  if (level === 1) {
    add(genPair, Math.round(nf * 0.15));
    add(genStateFromData, Math.round(nf * 0.15));
    add(() => genBarChart(1), Math.round(nf * 0.15));
    add(() => genConductivity(1), Math.round(nf * 0.25));
  } else if (level === 2) {
    add(() => genBarChart(2), Math.round(nf * 0.2));
    add(() => genTable(2), Math.round(nf * 0.3));
    add(() => genHeating(2), Math.round(nf * 0.2));
    add(() => genConductivity(2), Math.round(nf * 0.3));
    add(() => genForce(2), Math.round(nf * 0.15));
  } else {
    add(() => genTable(3), Math.round(nf * 0.35));
    add(() => genHeating(3), Math.round(nf * 0.15));
    add(() => genConductivity(3), Math.round(nf * 0.3));
    add(() => genForce(3), Math.round(nf * 0.25));
  }
  const ok = tag => typeFilter === 'both' || tag === 'both' || tag === typeFilter;
  let best = null;
  for (let tries = 0; tries < 60; tries++) {
    const g = pick(gens)();
    if (!ok(g.tag)) continue;
    best = best || g;
    if (!avoid.has(g.key)) return g;
  }
  return best || genFact(level)[0]();
}
