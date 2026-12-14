/* ============================================================
   Bond Quest – interactive diagram builders
   IonicBuilder : dot-and-cross diagrams of ionic compounds
   LewisBuilder : Lewis / dot-and-cross diagrams of molecules
   ============================================================ */

const SVGNS = 'http://www.w3.org/2000/svg';

function markerSVG(x, y, type, cls = '') {
  if (type === 1) return `<circle class="e-dot ${cls}" cx="${x}" cy="${y}" r="4.6"/>`;
  if (type === 2) {
    const s = 4.4;
    return `<g class="e-cross ${cls}"><line x1="${x - s}" y1="${y - s}" x2="${x + s}" y2="${y + s}"/><line x1="${x - s}" y1="${y + s}" x2="${x + s}" y2="${y - s}"/></g>`;
  }
  return '';
}

/* Lewis dot positions: pairs on the 4 sides of the symbol (top, right, bottom, left) */
function lewisSlotPos(i, cx, cy, d = 34) {
  const side = Math.floor(i / 2), off = (i % 2 ? 1 : -1) * 9;
  if (side === 0) return [cx + off, cy - d];
  if (side === 1) return [cx + d, cy + off];
  if (side === 2) return [cx + off, cy + d];
  return [cx - d, cy + off];
}

function styleToggleHTML(style, shellLabel) {
  return `<span class="tool-label">Style:</span>
    <button type="button" class="tool ${style === 'shell' ? 'on' : ''}" data-style="shell">◎ ${shellLabel}</button>
    <button type="button" class="tool ${style === 'lewis' ? 'on' : ''}" data-style="lewis"><b class="lw">:X:</b> Lewis dot</button>
    <span class="tool-sep"></span>`;
}

/* ------------------------------------------------------------
   IONIC BUILDER
   ------------------------------------------------------------ */
class IonicBuilder {
  constructor(root, comp, opts = {}) {
    this.root = root;
    this.comp = comp;
    this.readOnly = !!opts.readOnly;
    this.onChange = opts.onChange || (() => {});
    this.onStyle = opts.onStyle || (() => {});
    this.style = opts.style === 'lewis' ? 'lewis' : 'shell';
    this.tool = 1; // 1 dot, 2 cross, 0 erase
    if (opts.preset) {
      this.cards = opts.preset;
    } else {
      this.cards = comp.cards.map(() => ({ count: 1, charge: 0, slots: Array(8).fill(0) }));
    }
    if (!this.readOnly) root.addEventListener('click', e => this.handle(e));
    this.render();
  }

  static answerState(comp) {
    return comp.cards.map(c => {
      const slots = Array(8).fill(0);
      if (!c.metal) {
        // own electrons = dots, gained = crosses; spread pairs around the shell
        const order = [0, 2, 4, 6, 1, 3, 5, 7];
        for (let i = 0; i < 8; i++) slots[order[i]] = i < c.val ? 1 : 2;
      }
      return { count: c.count, charge: c.charge, slots };
    });
  }

  slotPos(i) {
    if (this.style === 'lewis') return lewisSlotPos(i, 100, 99);
    // 8 positions: pairs at top, right, bottom, left of the shell
    const base = [-90, -90, 0, 0, 90, 90, 180, 180][i];
    const off = i % 2 === 0 ? -15 : 15;
    const a = (base + off) * Math.PI / 180;
    return [100 + 52 * Math.cos(a), 100 + 52 * Math.sin(a)];
  }

  cardSVG(ci) {
    const st = this.cards[ci];
    const sym = this.comp.cards[ci].sym;
    const metal = this.comp.cards[ci].metal;
    let s = `<svg viewBox="0 0 220 200" class="ion-svg" role="img" aria-label="${sym} ion">`;
    const lewis = this.style === 'lewis';
    const bare = lewis && metal; // Lewis style: a metal ion is just its symbol and charge
    // brackets
    if (!bare) s += `<path class="bracket" d="M38 30 h-12 v140 h12"/><path class="bracket" d="M162 30 h12 v140 h-12"/>`;
    // shell
    if (!metal && !lewis) s += `<circle class="shell" cx="100" cy="100" r="52"/>`;
    s += `<text class="ion-sym" x="100" y="111" text-anchor="middle">${sym}</text>`;
    // charge
    const ch = st.charge;
    const chTxt = ch === 0 ? (this.readOnly ? '' : '?') : (Math.abs(ch) > 1 ? Math.abs(ch) : '') + (ch > 0 ? '+' : '−');
    s += `<text class="ion-charge ${ch === 0 ? 'unset' : ''}" x="${bare ? 126 : 180}" y="${bare ? 84 : 34}">${chTxt}</text>`;
    // coefficient
    if (st.count > 1) s += `<text class="ion-coef" x="${bare ? 46 : 4}" y="112">${st.count}</text>`;
    // slots
    for (let i = 0; i < (metal ? 0 : 8); i++) {
      const [x, y] = this.slotPos(i);
      if (!this.readOnly) s += `<circle class="slot ${st.slots[i] ? 'filled' : ''}" data-card="${ci}" data-slot="${i}" cx="${x}" cy="${y}" r="10"/>`;
      s += markerSVG(x, y, st.slots[i], 'nohit');
    }
    s += '</svg>';
    return s;
  }

  render() {
    const ro = this.readOnly;
    let h = `<div class="ionic-builder ${ro ? 'readonly' : ''}">`;
    if (!ro) {
      h += `<div class="tool-row">${styleToggleHTML(this.style, 'Dot &amp; cross (shell)')}
        <span class="tool-label">Pen:</span>
        <button type="button" class="tool ${this.tool === 1 ? 'on' : ''}" data-tool="1"><span class="sw-dot"></span> Dot</button>
        <button type="button" class="tool ${this.tool === 2 ? 'on' : ''}" data-tool="2"><span class="sw-cross">×</span> Cross</button>
        <button type="button" class="tool ${this.tool === 0 ? 'on' : ''}" data-tool="0">⌫ Erase</button>
        <button type="button" class="tool ghost" data-act="clear">Clear all</button>
      </div>`;
    }
    h += `<div class="ion-cards">`;
    this.cards.forEach((st, ci) => {
      const info = this.comp.cards[ci];
      const n = st.slots.filter(Boolean).length;
      h += `<div class="ion-card">
        <div class="ion-title">${info.metal ? 'Positive ion' : 'Negative ion'} from <b>${ELEMENTS[info.sym].name}</b></div>
        ${this.cardSVG(ci)}`;
      if (!ro) {
        h += `<div class="ctrl"><span>How many?</span>
            <button type="button" class="step" data-card="${ci}" data-act="cnt-">−</button>
            <b class="cnt">${st.count}</b>
            <button type="button" class="step" data-card="${ci}" data-act="cnt+">+</button></div>
          <div class="ctrl charge-row"><span>Charge:</span>`;
        [-3, -2, -1, 1, 2, 3].forEach(c => {
          const lab = (Math.abs(c) > 1 ? Math.abs(c) : '') + (c > 0 ? '+' : '−');
          h += `<button type="button" class="chg ${st.charge === c ? 'on' : ''}" data-card="${ci}" data-charge="${c}">${lab}</button>`;
        });
        h += `</div><div class="ecount">${info.metal ? 'Its outer electrons have moved to the non-metal — no electrons to draw.' : `Outer-shell electrons drawn: <b>${n}</b>`}</div>`;
      } else {
        h += `<div class="ecount">${st.count} × ${info.sym}<sup>${st.charge === 0 ? '' : (Math.abs(st.charge) > 1 ? Math.abs(st.charge) : '') + (st.charge > 0 ? '+' : '−')}</sup></div>`;
      }
      h += `</div>`;
      if (ci < this.cards.length - 1) h += `<div class="ion-plus">+</div>`;
    });
    h += `</div></div>`;
    this.root.innerHTML = h;
  }

  handle(e) {
    if (this.locked) return;
    const t = e.target.closest('[data-tool],[data-act],[data-slot],[data-charge],[data-style]');
    if (!t || !this.root.contains(t)) return;
    if (t.dataset.tool !== undefined) { this.tool = +t.dataset.tool; this.render(); return; }
    if (t.dataset.style) { this.style = t.dataset.style; this.onStyle(this.style); this.render(); return; }
    const ci = t.dataset.card !== undefined ? +t.dataset.card : null;
    const act = t.dataset.act;
    if (act === 'clear') {
      this.cards = this.cards.map(() => ({ count: 1, charge: 0, slots: Array(8).fill(0) }));
    } else if (act === 'cnt+') {
      this.cards[ci].count = Math.min(4, this.cards[ci].count + 1);
    } else if (act === 'cnt-') {
      this.cards[ci].count = Math.max(1, this.cards[ci].count - 1);
    } else if (t.dataset.charge !== undefined) {
      const c = +t.dataset.charge;
      this.cards[ci].charge = this.cards[ci].charge === c ? 0 : c;
    } else if (t.dataset.slot !== undefined) {
      const si = +t.dataset.slot;
      const cur = this.cards[ci].slots[si];
      this.cards[ci].slots[si] = (this.tool === 0 || cur === this.tool) ? 0 : this.tool;
    }
    this.render();
    this.onChange();
  }

  check() {
    const msgs = [];
    let ok = true;
    this.comp.cards.forEach((exp, i) => {
      const st = this.cards[i];
      const dots = st.slots.filter(x => x === 1).length;
      const crosses = st.slots.filter(x => x === 2).length;
      const total = dots + crosses;
      const el = ELEMENTS[exp.sym].name.toLowerCase();
      if (st.charge !== exp.charge) {
        ok = false;
        msgs.push(st.charge === 0
          ? `Give the ${el} ion a charge.`
          : `Check the charge on the ${el} ion — how many electrons does it ${exp.metal ? 'lose' : 'gain'}?`);
      }
      if (!exp.metal) {
        if (total !== 8) {
          ok = false; msgs.push(`The ${el} ion should have a full outer shell of 8 electrons (you drew ${total}).`);
        } else if (this.style !== 'lewis' && !((dots === exp.val && crosses === 8 - exp.val) || (crosses === exp.val && dots === 8 - exp.val))) {
          ok = false; msgs.push(`Show where the ${el} ion’s electrons came from: ${exp.val} of its own with one symbol, ${8 - exp.val} gained from the metal with the other.`);
        }
      }
      if (st.count !== exp.count) {
        ok = false;
        msgs.push(`Check how many ${el} ions you need so the positive and negative charges cancel.`);
      }
    });
    return { ok, msgs: [...new Set(msgs)] };
  }

  lock() { this.locked = true; this.root.classList.add('locked'); }
}

/* ------------------------------------------------------------
   LEWIS BUILDER
   ------------------------------------------------------------ */
class LewisBuilder {
  constructor(root, mol, opts = {}) {
    this.root = root;
    this.mol = mol;
    this.readOnly = !!opts.readOnly;
    this.level = opts.level || 1;
    this.style = opts.style || 'lines';
    this.helper = opts.helper !== undefined ? opts.helper : this.level === 1;
    this.onChange = opts.onChange || (() => {});
    this.bonds = opts.preset ? opts.preset.bonds.slice() : mol.edges.map(() => 0);
    this.markers = this.twoColour();
    // each atom gets electron "spots" around it: 2 per free direction
    this.dirs = mol.atoms.map((_, i) => {
      const used = this.neighbourAngles(i);
      // 4 directions (8 spots) for every atom except H, so the spots never give the answer away
      return this.pickAngles(used, mol.atoms[i][0] === 'H' ? 1 : 4, [0, 90, 180, 270, 45, 135, 225, 315]);
    });
    this.es = this.dirs.map(d => Array(d.length * 2).fill(0));
    if (opts.preset) opts.preset.lp.forEach((n, i) => { for (let k = 0; k < 2 * n; k++) this.es[i][k] = 1; });
    if (!this.readOnly) {
      root.addEventListener('click', e => this.handle(e, 1));
      root.addEventListener('contextmenu', e => {
        if (e.target.closest('[data-edge],[data-atom],[data-es]')) { e.preventDefault(); this.handle(e, -1); }
      });
    }
    this.render();
  }

  static answerState(mol) {
    return { bonds: mol.edges.map(e => e[2]), lp: mol.lp.slice() };
  }

  twoColour() {
    const n = this.mol.atoms.length;
    const m = Array(n).fill(-1);
    // start from the most connected atom so central atoms get crosses
    const deg = Array(n).fill(0);
    this.mol.edges.forEach(([a, b]) => { deg[a]++; deg[b]++; });
    const start = deg.indexOf(Math.max(...deg));
    const queue = [start]; m[start] = 2;
    while (queue.length) {
      const i = queue.shift();
      this.mol.edges.forEach(([a, b]) => {
        const j = a === i ? b : b === i ? a : -1;
        if (j >= 0 && m[j] === -1) { m[j] = m[i] === 2 ? 1 : 2; queue.push(j); }
      });
    }
    return m.map(x => x === -1 ? 1 : x);
  }

  neighbourAngles(i) {
    const [, x, y] = this.mol.atoms[i];
    const out = [];
    this.mol.edges.forEach(([a, b]) => {
      const j = a === i ? b : b === i ? a : -1;
      if (j < 0) return;
      const [, x2, y2] = this.mol.atoms[j];
      out.push(Math.atan2(y2 - y, x2 - x) * 180 / Math.PI);
    });
    return out;
  }

  static angDist(a, b) {
    let d = Math.abs(((a - b) % 360 + 360) % 360);
    return d > 180 ? 360 - d : d;
  }

  pickAngles(used, count, cands) {
    const chosen = [];
    for (let k = 0; k < count; k++) {
      let best = null, bestD = -1;
      cands.forEach(c => {
        if (chosen.includes(c)) return;
        const all = used.concat(chosen);
        const d = all.length ? Math.min(...all.map(u => LewisBuilder.angDist(c, u))) : 360;
        if (d > bestD + 0.01) { bestD = d; best = c; }
      });
      chosen.push(best);
    }
    return chosen;
  }

  electronsAround(i) {
    let s = 0;
    this.mol.edges.forEach(([a, b], k) => { if (a === i || b === i) s += 2 * this.bonds[k]; });
    return s + this.nonBonding(i);
  }

  nonBonding(i) { return this.es[i].reduce((a, b) => a + b, 0); }

  unpaired(i) {
    for (let d = 0; d < this.dirs[i].length; d++) if (this.es[i][2 * d] !== this.es[i][2 * d + 1]) return true;
    return false;
  }

  totals() {
    const total = this.mol.atoms.reduce((s, a) => s + valenceElectrons(a[0]), 0);
    const used = 2 * this.bonds.reduce((a, b) => a + b, 0) + this.mol.atoms.reduce((a, _, i) => a + this.nonBonding(i), 0);
    return { total, used };
  }

  svg() {
    const { atoms, edges } = this.mol;
    const dc = this.style === 'dots';
    const xs = atoms.map(a => a[1]), ys = atoms.map(a => a[2]);
    const pad = 72;
    let x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
    if (y1 - y0 < 170) { const c = (y0 + y1) / 2; y0 = c - 85; y1 = c + 85; }
    const w = x1 - x0, hgt = y1 - y0;
    const scale = this.readOnly ? 1.15 : 1.5;
    let s = `<svg viewBox="${x0} ${y0} ${w} ${hgt}" class="lewis-svg ${dc ? 'dc' : ''}" style="max-width:${Math.round(w * scale)}px">`;
    // dot-and-cross: overlapping shells
    if (dc) atoms.forEach(([el, x, y]) => { s += `<circle class="dc-shell" cx="${x}" cy="${y}" r="${el === 'H' ? 46 : 56}"/>`; });

    // bonds
    edges.forEach(([a, b], k) => {
      const [, x1, y1] = atoms[a], [, x2, y2] = atoms[b];
      const len = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
      const px = -uy, py = ux;
      const r = 21;
      const sx = x1 + ux * r, sy = y1 + uy * r, ex = x2 - ux * r, ey = y2 - uy * r;
      const order = this.bonds[k];
      if (order === 0 && !this.readOnly) {
        s += `<line class="bond-guide" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}"/>`;
      }
      if (dc) {
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        for (let p = 0; p < order; p++) {
          const off = (p - (order - 1) / 2) * 13;
          const cx = mx + px * off, cy = my + py * off;
          s += markerSVG(cx - ux * 6, cy - uy * 6, this.markers[a], 'nohit');
          s += markerSVG(cx + ux * 6, cy + uy * 6, this.markers[b], 'nohit');
        }
      } else {
        for (let p = 0; p < order; p++) {
          const off = (p - (order - 1) / 2) * 8;
          s += `<line class="bond" x1="${sx + px * off}" y1="${sy + py * off}" x2="${ex + px * off}" y2="${ey + py * off}"/>`;
        }
      }
      if (!this.readOnly) s += `<line class="bond-hit" data-edge="${k}" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}"/>`;
    });

    // atoms + lone pairs
    atoms.forEach(([el, x, y], i) => {
      const used = this.neighbourAngles(i);
      s += `<g class="atom ${this.readOnly ? '' : 'editable'}" ${this.readOnly ? '' : `data-atom="${i}"`}>`;
      s += `<circle class="atom-bg" cx="${x}" cy="${y}" r="19"/>`;
      s += `<text class="atom-sym" x="${x}" y="${y + 8}" text-anchor="middle">${el}</text></g>`;
      const filledDirs = [];
      this.dirs[i].forEach((deg, d) => {
        const a = deg * Math.PI / 180;
        const cx = x + 32 * Math.cos(a), cy = y + 32 * Math.sin(a);
        const qx = -Math.sin(a) * 7, qy = Math.cos(a) * 7;
        if (this.es[i][2 * d] || this.es[i][2 * d + 1]) filledDirs.push(deg);
        [[cx + qx, cy + qy], [cx - qx, cy - qy]].forEach(([ex, ey], k) => {
          const on = this.es[i][2 * d + k];
          if (!this.readOnly) s += `<circle class="e-spot ${on ? 'on' : ''}" data-es="${i}:${2 * d + k}" cx="${ex}" cy="${ey}" r="6.5"/>`;
          if (on) s += dc ? markerSVG(ex, ey, this.markers[i], 'nohit') : `<circle class="lp-dot" cx="${ex}" cy="${ey}" r="3.6"/>`;
        });
      });
      const lpAngles = this.readOnly ? filledDirs : this.dirs[i];
      if (this.helper && !this.readOnly) {
        const target = el === 'H' ? 2 : 8;
        const n = this.electronsAround(i);
        const [deg] = this.pickAngles(used.concat(lpAngles), 1, [45, 135, 225, 315]);
        const a = deg * Math.PI / 180;
        const bx = x + 30 * Math.cos(a), by = y + 30 * Math.sin(a);
        s += `<g class="e-badge ${n === target ? 'good' : n > target ? 'over' : ''}"><rect x="${bx - 13}" y="${by - 9}" width="26" height="17" rx="8"/><text x="${bx}" y="${by + 4}" text-anchor="middle">${n}</text></g>`;
      }
    });
    s += '</svg>';
    return s;
  }

  render() {
    const ro = this.readOnly;
    let h = `<div class="lewis-builder ${ro ? 'readonly' : ''}">`;
    if (!ro) {
      const { total, used } = this.totals();
      h += `<div class="tool-row">
        <span class="tool-label">View:</span>
        <button type="button" class="tool ${this.style === 'lines' ? 'on' : ''}" data-style="lines">— Lines (Lewis)</button>
        <button type="button" class="tool ${this.style === 'dots' ? 'on' : ''}" data-style="dots">•× Dot &amp; cross</button>
        ${this.level < 3 ? `<label class="tool ghost chk"><input type="checkbox" data-act="helper" ${this.helper ? 'checked' : ''}> Electron counts</label>` : ''}
        <button type="button" class="tool ghost" data-act="reset">Reset</button>
        <span class="e-counter ${this.level < 3 && used === total ? 'good' : ''} ${this.level < 3 && used > total ? 'over' : ''}">Electrons used: <b>${used}</b>${this.level < 3 ? ` / ${total}` : ''}</span>
      </div>`;
    }
    h += this.svg();
    if (!ro) h += `<p class="help">Tap the <b>gap between two atoms</b> to add a bond (tap again → double → triple → none). Tap a <b>small circle</b> next to an atom to place or remove a single non-bonding electron (or tap the atom itself to add the next one). Right-click to go back one.</p>`;
    h += `</div>`;
    this.root.innerHTML = h;
  }

  handle(e, dir) {
    if (this.locked) return;
    const t = e.target.closest('[data-edge],[data-atom],[data-es],[data-style],[data-act]');
    if (!t || !this.root.contains(t)) return;
    if (t.dataset.style) { this.style = t.dataset.style; this.render(); return; }
    if (t.dataset.act === 'helper') { this.helper = t.querySelector('input') ? !this.helper : t.checked; this.render(); return; }
    if (t.dataset.act === 'reset') {
      this.bonds = this.bonds.map(() => 0); this.es = this.es.map(a => a.map(() => 0));
    } else if (t.dataset.edge !== undefined) {
      const k = +t.dataset.edge;
      this.bonds[k] = (this.bonds[k] + dir + 4) % 4;
    } else if (t.dataset.atom !== undefined) {
      const i = +t.dataset.atom;
      const arr = this.es[i];
      if (dir > 0) { const k = arr.indexOf(0); if (k >= 0) arr[k] = 1; }
      else { const k = arr.lastIndexOf(1); if (k >= 0) arr[k] = 0; }
    } else if (t.dataset.es !== undefined) {
      const [i, k] = t.dataset.es.split(':').map(Number);
      this.es[i][k] = dir > 0 ? 1 - this.es[i][k] : 0;
    }
    this.render();
    this.onChange();
  }

  check() {
    const countsOk = this.mol.edges.every((ed, k) => ed[2] === this.bonds[k]) && this.mol.lp.every((n, i) => 2 * n === this.nonBonding(i));
    const pairedOk = this.mol.atoms.every((_, i) => !this.unpaired(i));
    const ok = countsOk && pairedOk;
    if (ok) return { ok, msgs: [] };
    const msgs = [];
    const { total, used } = this.totals();
    if (used !== total) {
      msgs.push(`You’ve used ${used} electrons, but this molecule has <b>${total}</b> valence electrons in total. Every valence electron must appear once.`);
    }
    const bad = [];
    this.mol.atoms.forEach(([el], i) => {
      const target = el === 'H' ? 2 : 8;
      const n = this.electronsAround(i);
      if (n !== target) bad.push(`${el} has ${n} (needs ${target})`);
    });
    if (bad.length) msgs.push(`Check the outer shells: ${[...new Set(bad)].join('; ')}.`);
    if (!msgs.length && !pairedOk) {
      const atoms = [...new Set(this.mol.atoms.filter((_, i) => this.unpaired(i)).map(a => a[0]))].join(', ');
      msgs.push(`Electron numbers are right! Now pair up the single electrons on ${atoms}: non-bonding electrons sit in <b>lone pairs</b> (two electrons side by side).`);
    }
    if (!msgs.length) msgs.push('Electron totals look right — but check where your bonds and non-bonding electrons go.');
    return { ok, msgs };
  }

  lock() { this.locked = true; this.root.classList.add('locked'); }
}

/* ------------------------------------------------------------
   SHELL BUILDER – draw the ion formed from an atom (all shells)
   ------------------------------------------------------------ */
const SHELL_R = [30, 54, 78, 102];
const SHELL_CAP = [2, 8, 8, 8];
const SHELL_ORDER = [0, 2, 4, 6, 1, 3, 5, 7]; // one electron at each side first, then pair up

class ShellBuilder {
  constructor(root, comp, opts = {}) {
    this.root = root;
    this.comp = comp;
    this.readOnly = !!opts.readOnly;
    this.level = opts.level || 1;
    this.tool = 1;
    this.style = opts.style === 'lewis' ? 'lewis' : 'shell';
    this.onStyle = opts.onStyle || (() => {});
    if (opts.preset) {
      this.charge = opts.preset.charge;
      this.shells = opts.preset.shells.map(a => a.slice());
      this.lewis = opts.preset.lewis.slice();
    } else {
      const n = this.level >= 3 ? 4 : comp.atom.length;
      this.charge = 0;
      this.shells = Array.from({ length: n }, (_, i) => Array(SHELL_CAP[i]).fill(0));
      this.lewis = Array(8).fill(0); // Lewis style keeps its own valence-electron drawing
      if (this.level === 1) this.fillAtom();
    }
    if (!this.readOnly) root.addEventListener('click', e => this.handle(e));
    this.render();
  }

  static fill(arr, n, symbolFor) {
    const order = arr.length === 2 ? [0, 1] : SHELL_ORDER;
    for (let k = 0; k < n; k++) arr[order[k]] = symbolFor(k);
  }

  static answerState(c) {
    const last = c.ion.length - 1;
    const shells = c.ion.map((n, i) => {
      const arr = Array(SHELL_CAP[i]).fill(0);
      ShellBuilder.fill(arr, n, k => (!c.metal && i === last && k >= c.atom[i]) ? 2 : 1);
      return arr;
    });
    const lewis = Array(8).fill(0);
    if (!c.metal) ShellBuilder.fill(lewis, 8, k => k >= c.val ? 2 : 1);
    return { charge: c.charge, shells, lewis };
  }

  fillAtom() {
    this.shells.forEach((sh, i) => { sh.fill(0); ShellBuilder.fill(sh, this.comp.atom[i] || 0, () => 1); });
    this.lewis.fill(0);
    ShellBuilder.fill(this.lewis, this.comp.val, () => 1);
    this.charge = 0;
  }

  lewisSVG() {
    const B = 58;
    const scale = this.readOnly ? 1.1 : 1.45;
    const w = 2 * B + 60;
    let s = `<svg viewBox="${-B - 12} ${-B - 30} ${w} ${2 * B + 46}" class="shell-svg" style="max-width:${Math.round(w * scale)}px" role="img" aria-label="${this.comp.sym} ion, Lewis dot">`;
    s += `<path class="bracket" d="M${-B} ${-B} h-10 v${2 * B} h10"/><path class="bracket" d="M${B} ${-B} h10 v${2 * B} h-10"/>`;
    s += `<text class="ion-sym" x="0" y="12" text-anchor="middle">${this.comp.sym}</text>`;
    const ch = this.charge;
    const chTxt = ch === 0 ? (this.readOnly ? '' : '?') : (Math.abs(ch) > 1 ? Math.abs(ch) : '') + (ch > 0 ? '+' : '−');
    s += `<text class="ion-charge ${ch === 0 ? 'unset' : ''}" x="${B + 14}" y="${-B + 4}">${chTxt}</text>`;
    this.lewis.forEach((v, k) => {
      const [x, y] = lewisSlotPos(k, 0, 0);
      if (!this.readOnly) s += `<circle class="slot ${v ? 'filled' : ''}" data-lewis="${k}" cx="${x}" cy="${y}" r="8.5"/>`;
      s += markerSVG(x, y, v, 'nohit');
    });
    return s + '</svg>';
  }

  counts() { return this.shells.map(s => s.filter(Boolean).length); }

  slotPos(i, k) {
    const r = SHELL_R[i];
    if (SHELL_CAP[i] === 2) return k === 0 ? [-r, 0] : [r, 0];
    const base = [-90, -90, 0, 0, 90, 90, 180, 180][k];
    const off = (k % 2 === 0 ? -1 : 1) * (11 / r) * 180 / Math.PI;
    const a = (base + off) * Math.PI / 180;
    return [r * Math.cos(a), r * Math.sin(a)];
  }

  svg() {
    const n = this.shells.length;
    const R = SHELL_R[n - 1];
    const B = R + 14;
    const vb = `${-B - 12} ${-B - 30} ${2 * B + 60} ${2 * B + 46}`;
    const scale = this.readOnly ? 1.1 : 1.45;
    let s = `<svg viewBox="${vb}" class="shell-svg" style="max-width:${Math.round((2 * B + 60) * scale)}px" role="img" aria-label="${this.comp.sym} ion">`;
    s += `<path class="bracket" d="M${-B} ${-B} h-10 v${2 * B} h10"/><path class="bracket" d="M${B} ${-B} h10 v${2 * B} h-10"/>`;
    for (let i = 0; i < n; i++) s += `<circle class="shell ${this.counts()[i] ? '' : 'empty'}" cx="0" cy="0" r="${SHELL_R[i]}"/>`;
    s += `<circle class="nucleus" cx="0" cy="0" r="17"/><text class="nuc-sym" x="0" y="7" text-anchor="middle">${this.comp.sym}</text>`;
    const ch = this.charge;
    const chTxt = ch === 0 ? (this.readOnly ? '' : '?') : (Math.abs(ch) > 1 ? Math.abs(ch) : '') + (ch > 0 ? '+' : '−');
    s += `<text class="ion-charge ${ch === 0 ? 'unset' : ''}" x="${B + 14}" y="${-B + 4}">${chTxt}</text>`;
    this.shells.forEach((sh, i) => sh.forEach((v, k) => {
      const [x, y] = this.slotPos(i, k);
      if (!this.readOnly) s += `<circle class="slot ${v ? 'filled' : ''}" data-shell="${i}" data-slot="${k}" cx="${x}" cy="${y}" r="8.5"/>`;
      s += markerSVG(x, y, v, 'nohit');
    }));
    return s + '</svg>';
  }

  render() {
    const ro = this.readOnly;
    let h = `<div class="shell-builder ${ro ? 'readonly' : ''}">`;
    if (!ro) {
      h += `<div class="tool-row">${styleToggleHTML(this.style, 'Shell diagram')}
        <span class="tool-label">Pen:</span>
        <button type="button" class="tool ${this.tool === 1 ? 'on' : ''}" data-tool="1"><span class="sw-dot"></span> Dot</button>
        <button type="button" class="tool ${this.tool === 2 ? 'on' : ''}" data-tool="2"><span class="sw-cross">×</span> Cross</button>
        <button type="button" class="tool ${this.tool === 0 ? 'on' : ''}" data-tool="0">⌫ Erase</button>
        <button type="button" class="tool ghost" data-act="clear">Clear all</button>
        ${this.level === 1 ? '<button type="button" class="tool ghost" data-act="atom">↺ Back to the atom</button>' : ''}
      </div>`;
      if (this.level === 1) h += `<p class="help top">This is a neutral <b>${this.comp.name}</b> atom. Add or remove electrons to turn it into its ion, then choose the charge.</p>`;
    }
    const lw = this.style === 'lewis';
    h += lw ? this.lewisSVG() : this.svg();
    if (!ro) {
      h += `<div class="ctrl charge-row"><span>Charge:</span>`;
      [-3, -2, -1, 1, 2, 3].forEach(c => {
        const lab = (Math.abs(c) > 1 ? Math.abs(c) : '') + (c > 0 ? '+' : '−');
        h += `<button type="button" class="chg ${this.charge === c ? 'on' : ''}" data-charge="${c}">${lab}</button>`;
      });
      h += `</div>`;
      if (lw) {
        if (this.level < 3) h += `<div class="ecount">Valence (outer) electrons drawn: <b>${this.lewis.filter(Boolean).length}</b></div>`;
        h += `<p class="help">Lewis dot style: show only the <b>outer-shell</b> electrons around the symbol — no shells or inner electrons. Tap a small circle to place an electron.</p>`;
      } else if (this.level < 3) {
        const c = this.counts();
        h += `<div class="ecount">Electrons per shell: <b>${c.join(', ')}</b> · total <b>${c.reduce((a, b) => a + b, 0)}</b>${this.level === 1 ? ` · protons: <b>${this.comp.z}</b>` : ''}</div>`;
      }
      if (!lw) h += `<p class="help">Pick Dot or Cross, then tap a small circle on a shell to place an electron (tap again to remove it).${this.level >= 3 ? ' Leave shells you don’t need empty.' : ''}</p>`;
    } else {
      h += `<div class="ecount">${ionSymbolHTML(this.comp)}${lw ? '' : ` · ${this.comp.ion.join(',')}`}</div>`;
    }
    this.root.innerHTML = h + `</div>`;
  }

  handle(e) {
    if (this.locked) return;
    const t = e.target.closest('[data-tool],[data-act],[data-slot],[data-charge],[data-lewis],[data-style]');
    if (!t || !this.root.contains(t)) return;
    if (t.dataset.tool !== undefined) { this.tool = +t.dataset.tool; this.render(); return; }
    if (t.dataset.style) { this.style = t.dataset.style; this.onStyle(this.style); this.render(); return; }
    const act = t.dataset.act;
    if (act === 'clear') { this.shells.forEach(sh => sh.fill(0)); this.lewis.fill(0); this.charge = 0; }
    else if (t.dataset.lewis !== undefined) {
      const k = +t.dataset.lewis;
      this.lewis[k] = (this.tool === 0 || this.lewis[k] === this.tool) ? 0 : this.tool;
    }
    else if (act === 'atom') this.fillAtom();
    else if (t.dataset.charge !== undefined) { const c = +t.dataset.charge; this.charge = this.charge === c ? 0 : c; }
    else if (t.dataset.slot !== undefined) {
      const sh = this.shells[+t.dataset.shell], k = +t.dataset.slot;
      sh[k] = (this.tool === 0 || sh[k] === this.tool) ? 0 : this.tool;
    }
    this.render();
  }

  check() {
    if (this.style === 'lewis') return this.checkLewis();
    const c = this.comp;
    const counts = this.counts();
    const exp = counts.map((_, i) => c.ion[i] || 0);
    const shellsOk = counts.every((n, i) => n === exp[i]);
    const chargeOk = this.charge === c.charge;
    const msgs = [];
    if (!chargeOk) {
      msgs.push(this.charge === 0 ? 'Choose a charge for the ion.' : `Check the charge: charge = protons (${c.z}) − electrons. Does ${c.name} lose or gain electrons?`);
    }
    const total = counts.reduce((a, b) => a + b, 0), expTotal = c.ion.reduce((a, b) => a + b, 0);
    const art = /^[aeiou]/.test(c.name) ? 'An' : 'A';
    if (total !== expTotal) {
      msgs.push(c.metal
        ? `${art} ${c.name} atom has ${c.z} electrons. As a metal it <b>loses</b> its outer-shell electrons — check how many are left.`
        : `${art} ${c.name} atom has ${c.z} electrons. As a non-metal it <b>gains</b> electrons until its outer shell is full — check your total.`);
    } else if (!shellsOk) {
      msgs.push('The total is right, but check the arrangement: the first shell holds 2, the next shells up to 8, and inner shells fill first.');
    }
    return { ok: chargeOk && shellsOk, msgs };
  }

  checkLewis() {
    const c = this.comp;
    const n = this.lewis.filter(Boolean).length;
    const want = c.metal ? 0 : 8;
    const chargeOk = this.charge === c.charge;
    const msgs = [];
    if (!chargeOk) {
      msgs.push(this.charge === 0 ? 'Choose a charge for the ion.' : `Check the charge — how many electrons does ${c.name} lose or gain?`);
    }
    if (n !== want) {
      msgs.push(c.metal
        ? `${cap(c.name)} has ${c.val} valence electron${c.val > 1 ? 's' : ''}. As a metal it <b>loses</b> them, so how many are left to draw?`
        : `${cap(c.name)} has ${c.val} valence electrons and <b>gains</b> electrons until it has a full octet — check how many you drew (${n}).`);
    }
    return { ok: chargeOk && n === want, msgs };
  }

  lock() { this.locked = true; this.root.classList.add('locked'); }
}
