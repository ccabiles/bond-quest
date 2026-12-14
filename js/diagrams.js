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

/* ------------------------------------------------------------
   IONIC BUILDER
   ------------------------------------------------------------ */
class IonicBuilder {
  constructor(root, comp, opts = {}) {
    this.root = root;
    this.comp = comp;
    this.readOnly = !!opts.readOnly;
    this.onChange = opts.onChange || (() => {});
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
    // 8 positions: pairs at top, right, bottom, left of the shell
    const base = [-90, -90, 0, 0, 90, 90, 180, 180][i];
    const off = i % 2 === 0 ? -15 : 15;
    const a = (base + off) * Math.PI / 180;
    return [100 + 52 * Math.cos(a), 100 + 52 * Math.sin(a)];
  }

  cardSVG(ci) {
    const st = this.cards[ci];
    const sym = this.comp.cards[ci].sym;
    let s = `<svg viewBox="0 0 220 200" class="ion-svg" role="img" aria-label="${sym} ion">`;
    // brackets
    s += `<path class="bracket" d="M38 30 h-12 v140 h12"/><path class="bracket" d="M162 30 h12 v140 h-12"/>`;
    // shell
    s += `<circle class="shell" cx="100" cy="100" r="52"/>`;
    s += `<text class="ion-sym" x="100" y="111" text-anchor="middle">${sym}</text>`;
    // charge
    const ch = st.charge;
    const chTxt = ch === 0 ? (this.readOnly ? '' : '?') : (Math.abs(ch) > 1 ? Math.abs(ch) : '') + (ch > 0 ? '+' : '−');
    s += `<text class="ion-charge ${ch === 0 ? 'unset' : ''}" x="180" y="34">${chTxt}</text>`;
    // coefficient
    if (st.count > 1) s += `<text class="ion-coef" x="4" y="112">${st.count}</text>`;
    // slots
    for (let i = 0; i < 8; i++) {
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
      h += `<div class="tool-row">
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
        h += `</div><div class="ecount">Outer-shell electrons drawn: <b>${n}</b></div>`;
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
    const t = e.target.closest('[data-tool],[data-act],[data-slot],[data-charge]');
    if (!t || !this.root.contains(t)) return;
    if (t.dataset.tool !== undefined) { this.tool = +t.dataset.tool; this.render(); return; }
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
      if (exp.metal) {
        const good = total === 0 || (total === 8 && (dots === 0 || crosses === 0));
        if (!good) { ok = false; msgs.push(`The ${el} ion has lost its outer electrons — its outer shell should be drawn empty.`); }
      } else {
        if (total !== 8) {
          ok = false; msgs.push(`The ${el} ion should have a full outer shell of 8 electrons (you drew ${total}).`);
        } else if (!((dots === exp.val && crosses === 8 - exp.val) || (crosses === exp.val && dots === 8 - exp.val))) {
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
