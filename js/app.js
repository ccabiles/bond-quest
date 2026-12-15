/* ============================================================
   Bond Quest – game flow & UI
   ============================================================ */
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  const BASE_POINTS = { 1: 100, 2: 150, 3: 200 };
  const QUESTIONS_PER_LEVEL = 5;
  const LEVEL_INFO = {
    1: { name: 'Spark', icon: '✨', desc: 'Multiple choice · common ions · simple molecules' },
    2: { name: 'Reaction', icon: '⚡', desc: 'Type your answers · more ions, Greek prefixes, polyatomic ions' },
    3: { name: 'Catalyst', icon: '🔥', desc: 'Roman numerals · brackets · double & triple bonds' }
  };
  const KIND_LABEL = { name: 'Naming', write: 'Formula writing', draw: 'Drawing', ion: 'Ion drawing', props: 'Properties' };

  /* ---------------- persistence ---------------- */
  const STORE_KEY = 'bondquest.v1';
  /* preferred diagram style for ions / ionic compounds: 'shell' or 'lewis' */
  const STYLE_KEY = 'bondquest.style';
  let drawStyle = 'shell';
  try { if (localStorage.getItem(STYLE_KEY) === 'lewis') drawStyle = 'lewis'; } catch (e) { /* ignore */ }
  function setDrawStyle(st) {
    drawStyle = st;
    try { localStorage.setItem(STYLE_KEY, st); } catch (e) { /* ignore */ }
  }
  function loadProgress() {
    try {
      const p = JSON.parse(localStorage.getItem(STORE_KEY));
      if (p && p.stars) return p;
    } catch (e) { /* ignore */ }
    return { xp: 0, stars: { 1: 0, 2: 0, 3: 0 }, best: { 1: 0, 2: 0, 3: 0 } };
  }
  function saveProgress() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* ignore */ }
  }
  let progress = loadProgress();
  const settings = { mode: 'challenge', type: 'both', skill: 'all', level: 1 };

  function unlocked(level) { return level === 1 || progress.stars[level - 1] >= 1; }
  function available(level) { return settings.mode === 'practice' || unlocked(level); }

  /* ---------------- rank / XP ---------------- */
  function rankFor(xp) {
    let r = RANKS[0], next = null;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].xp) { r = RANKS[i]; next = RANKS[i + 1] || null; }
    }
    return { r, next };
  }
  function updatePlayer() {
    const { r, next } = rankFor(progress.xp);
    $('#rankIcon').textContent = r.icon;
    $('#rankTitle').textContent = r.title;
    const pct = next ? ((progress.xp - r.xp) / (next.xp - r.xp)) * 100 : 100;
    $('#xpFill').style.width = Math.max(2, Math.min(100, pct)) + '%';
    $('#xpText').textContent = next ? `${progress.xp} XP · ${next.xp - progress.xp} to ${next.title}` : `${progress.xp} XP · max rank!`;
  }

  /* ---------------- screens ---------------- */
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------- home ---------------- */
  function renderLevels() {
    if (!available(settings.level)) settings.level = 1;
    $('#levelCards').innerHTML = [1, 2, 3].map(l => {
      const info = LEVEL_INFO[l];
      const lock = !available(l);
      const stars = progress.stars[l];
      return `<button type="button" class="level-card ${settings.level === l ? 'on' : ''} ${lock ? 'locked' : ''}" data-level="${l}" ${lock ? 'aria-disabled="true"' : ''}>
        <div class="lc-top"><span class="lc-icon">${lock ? '🔒' : info.icon}</span><span class="lc-num">Level ${l}</span></div>
        <div class="lc-name">${info.name}</div>
        <div class="lc-desc">${lock ? `Earn ⭐ on Level ${l - 1} to unlock` : info.desc}</div>
        <div class="lc-stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'got' : ''}">★</span>`).join('')}</div>
        ${progress.best[l] ? `<div class="lc-best">Best: ${progress.best[l]} pts</div>` : ''}
      </button>`;
    }).join('');
    $('#startBtn').textContent = settings.mode === 'practice' ? `Start practising · Level ${settings.level} ▶` : `Start Level ${settings.level} ▶`;
  }

  function bindSeg(sel, key) {
    $(sel).addEventListener('click', e => {
      const b = e.target.closest('button[data-val]');
      if (!b) return;
      settings[key] = b.dataset.val;
      $$(sel + ' button').forEach(x => x.classList.toggle('on', x === b));
      if (key === 'mode') renderLevels();
      if (key === 'skill') $('#typeBlock').classList.toggle('muted', settings.skill === 'ion');
    });
  }
  bindSeg('#modeSel', 'mode');
  bindSeg('#typeSel', 'type');
  bindSeg('#skillSel', 'skill');

  $('#levelCards').addEventListener('click', e => {
    const b = e.target.closest('.level-card');
    if (!b) return;
    const l = +b.dataset.level;
    if (!available(l)) { toast(`Score at least 3/5 on Level ${l - 1} to unlock Level ${l}.`); return; }
    settings.level = l;
    renderLevels();
  });
  $('#startBtn').addEventListener('click', () => settings.mode === 'practice' ? startPractice(settings.level) : startLevel(settings.level));
  $('#homeLink').addEventListener('click', e => { e.preventDefault(); goHome(); });
  $('#resetBtn').addEventListener('click', () => {
    if (confirm('Reset all your XP, stars and unlocked levels?')) {
      progress = { xp: 0, stars: { 1: 0, 2: 0, 3: 0 }, best: { 1: 0, 2: 0, 3: 0 } };
      saveProgress(); updatePlayer(); renderLevels();
      toast('Progress reset.');
    }
  });

  function goHome() {
    closeDrawer();
    renderLevels();
    show('screen-home');
  }

  /* ---------------- round building ---------------- */
  function poolFor(ctype, kind, level) {
    if (kind === 'ion') return ION_LIST.filter(c => c.level === level);
    if (kind === 'draw') return (ctype === 'ionic' ? IONIC_DRAW : LEWIS_LIST).filter(c => c.level === level);
    return (ctype === 'ionic' ? IONIC_COMPOUNDS : MOLECULAR_COMPOUNDS).filter(c => c.level === level);
  }

  function combos() {
    if (settings.skill === 'ion') return [{ t: 'ion', k: 'ion' }];
    if (settings.skill === 'props') return [{ t: 'props', k: 'props' }];
    const types = settings.type === 'both' ? ['ionic', 'molecular'] : [settings.type];
    const kinds = settings.skill === 'all' ? ['name', 'write', 'draw'] : [settings.skill];
    const out = [];
    types.forEach(t => kinds.forEach(k => out.push({ t, k })));
    return out;
  }

  /* Questions whose metal can form more than one ion (named with a Roman numeral) */
  const isMultivalent = c => !!(c && c.cat && c.cat.roman);

  function makeQuestion(level, t, k, avoid, noMultivalent = false) {
    if (k === 'props') {
      const p = makePropsQuestion(level, settings.type, avoid);
      return {
        kind: 'props', level, prop: p, comp: { formula: p.key, name: p.summary, ctype: 'props' },
        mc: true, options: shuffle([p.a, ...p.d]), correctOpt: p.a, attempts: 0, hint: false, done: false
      };
    }
    const base = poolFor(t, k, level).filter(c => !(noMultivalent && isMultivalent(c)));
    if (!base.length) return null;
    let pool = base.filter(c => !avoid.has(c.formula));
    if (!pool.length) pool = base;
    const comp = pick(pool);
    const q = { kind: k, comp, level, mc: level === 1 && k !== 'draw' && k !== 'ion', attempts: 0, hint: false, done: false };
    if (q.mc) {
      let correct, wrong;
      if (k === 'name') {
        correct = comp.name;
        wrong = comp.ctype === 'ionic' ? ionicNameDistractors(comp) : molecularNameDistractors(comp);
      } else {
        correct = comp.formula;
        wrong = comp.ctype === 'ionic' ? ionicFormulaDistractors(comp) : molecularFormulaDistractors(comp);
      }
      q.correctOpt = correct;
      q.options = shuffle([correct, ...wrong]);
    }
    return q;
  }

  function buildRound(level) {
    const cs = combos();
    let seq = [];
    while (seq.length < QUESTIONS_PER_LEVEL) seq = seq.concat(shuffle(cs));
    seq = shuffle(seq.slice(0, QUESTIONS_PER_LEVEL));
    const used = new Set();
    return seq.map(({ t, k }) => {
      const q = makeQuestion(level, t, k, used);
      used.add(q.comp.formula);
      return q;
    });
  }

  /* Continuous practice: deal question types evenly, avoid recent repeats */
  function nextPracticeQuestion() {
    if (!G.deck || !G.deck.length) G.deck = shuffle(combos());
    const { t, k } = G.deck.pop();
    const recent = new Set(G.qs.slice(-12).map(q => q.comp.formula));
    return makeQuestion(G.level, t, k, recent);
  }

  /* ---------------- game ---------------- */
  let G = null;
  let builder = null;

  function startLevel(level) {
    G = { level, qs: buildRound(level), idx: 0, score: 0, streak: 0, bestStreak: 0, practice: false };
    beginGame();
  }

  function startPractice(level) {
    G = { level, qs: [], idx: 0, score: 0, streak: 0, bestStreak: 0, practice: true, xpStart: progress.xp };
    G.qs.push(nextPracticeQuestion());
    beginGame();
  }

  function beginGame() {
    $('#practiceLv').hidden = !G.practice;
    $('#quitBtn').textContent = G.practice ? '■ End practice' : '✕ Quit';
    updateLevelBadge();
    show('screen-game');
    renderQuestion();
  }

  function updateLevelBadge() {
    $('#hudLevel').textContent = G.practice ? `Practice · Level ${G.level}` : `Level ${G.level} · ${LEVEL_INFO[G.level].name}`;
    $$('#practiceLv button').forEach(b => b.classList.toggle('on', +b.dataset.plv === G.level));
  }

  $('#practiceLv').addEventListener('click', e => {
    const b = e.target.closest('[data-plv]');
    if (!b || !G || !G.practice) return;
    const lv = +b.dataset.plv;
    if (lv === G.level) return;
    G.level = lv;
    settings.level = lv;
    updateLevelBadge();
    const q = G.qs[G.idx];
    if (!q.done && q.attempts === 0 && !q.hint) {
      G.qs[G.idx] = nextPracticeQuestion();
      renderQuestion();
      toast(`Switched to Level ${lv}.`);
    } else {
      toast(`The next question will be Level ${lv}.`);
    }
  });

  function renderHUD() {
    $('#hudScore').textContent = G.score;
    $('#hudStreak').textContent = G.streak;
    $('#hudStreakWrap').classList.toggle('hot', G.streak >= 2);
    if (G.practice) {
      const done = G.qs.filter(q => q.done);
      const right = done.filter(q => q.correct).length;
      $('#pips').innerHTML = `<span class="p-stats"><span>Answered <b>${done.length}</b></span><span>Correct <b>${right}</b></span>${done.length ? `<span>Accuracy <b>${Math.round(100 * right / done.length)}%</b></span>` : ''}</span>`;
      return;
    }
    $('#pips').innerHTML = G.qs.map((q, i) => {
      let c = '';
      if (q.done) c = q.correct ? 'right' : 'wrong';
      else if (i === G.idx) c = 'current';
      return `<span class="pip ${c}">${i + 1}</span>`;
    }).join('');
  }

  function subjectHTML(q) {
    const c = q.comp;
    if (q.kind === 'props') return `<div class="q-subject stem">${q.prop.stem}</div><div id="qFigure" class="q-figure ${q.prop.figure || q.prop.mount ? '' : 'empty'}">${q.prop.figure || ''}</div>`;
    if (q.kind === 'name') return `<div class="q-subject formula">${fmtHTML(c.formula)}</div>`;
    if (q.kind === 'write') return `<div class="q-subject name">${cap(c.name)}</div>`;
    if (q.kind === 'ion') return `<div class="q-subject name">${cap(c.name)} <span class="sub-f">${c.sym}</span></div>`;
    return `<div class="q-subject name">${cap(c.name)} <span class="sub-f">${fmtHTML(c.formula)}</span></div>`;
  }

  function promptText(q) {
    if (q.kind === 'props') return q.prop.mount ? '🧪 Simulation — try it, then answer' : q.prop.figure ? 'Look at the evidence, then answer' : 'Choose the best answer';
    if (q.kind === 'name') return 'Name this compound';
    if (q.kind === 'write') return 'Write the chemical formula for';
    if (q.kind === 'ion') return 'Draw the ion formed by';
    return q.comp.ctype === 'ionic' ? 'Draw the dot-and-cross (or Lewis dot) diagram for' : 'Draw the Lewis / dot-and-cross diagram for';
  }

  function renderQuestion() {
    const q = G.qs[G.idx];
    const c = q.comp;
    builder = null;
    let h = `<div class="q-meta">
      <span class="chip">${G.practice ? `Question ${G.idx + 1}` : `Question ${G.idx + 1} of ${G.qs.length}`}</span>
      <span class="chip kind-${q.kind}">${KIND_LABEL[q.kind]}</span>
      ${q.kind === 'ion' || q.kind === 'props' ? '' : q.level === 1 || q.kind === 'draw' ? `<span class="chip ctype">${c.ctype === 'ionic' ? 'Ionic' : 'Molecular'}</span>` : ''}
      <span class="chip pts">${G.practice ? `Level ${q.level} · ` : ''}${BASE_POINTS[q.level]} pts</span>
    </div>
    <h2 class="q-prompt">${promptText(q)}</h2>
    ${subjectHTML(q)}
    <div class="q-answer" id="qAnswer">`;

    if (q.mc) {
      h += `<div class="mc-grid ${q.options.some(o => o.replace(/<[^>]+>/g, '').length > 42) ? 'long' : ''}">` + q.options.map((o, i) =>
        `<button type="button" class="opt" data-opt="${i}">${q.kind === 'write' ? fmtHTML(o) : cap(o)}</button>`).join('') + `</div>`;
    } else if (q.kind === 'name') {
      h += `<input id="ans" class="ans-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the name, e.g. sodium chloride">`;
    } else if (q.kind === 'write') {
      h += `<input id="ans" class="ans-input formula-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the formula, e.g. Al2(SO4)3">
        <div class="preview">Preview: <span id="preview" class="formula">—</span><span class="preview-tip">Type numbers normally — they become subscripts.</span></div>`;
    } else {
      h += `<div id="builder"></div>`;
    }
    h += `</div>
      <div class="q-feedback" id="qFeedback"></div>
      <div class="q-actions" id="qActions">
        <button type="button" class="btn ghost" id="hintBtn">💡 Hint <small>(½ points)</small></button>
        ${isMultivalent(q.comp) ? `<button type="button" class="btn ghost skip-btn" id="skipBtn" title="This compound has a metal that can form more than one ion (named with a Roman numeral). Skip it to get a different question — no points lost.">↷ Skip <small>(multivalent metal)</small></button>` : ''}
        ${q.mc ? '' : `<button type="button" class="btn primary" id="submitBtn">Check answer ✓</button>`}
      </div>`;
    $('#qCard').innerHTML = h;
    $('#qCard').classList.remove('pop');
    void $('#qCard').offsetWidth;
    $('#qCard').classList.add('pop');

    if (q.kind === 'props' && q.prop.mount) q.prop.mount($('#qFigure'));
    if (q.kind === 'ion') builder = new ShellBuilder($('#builder'), c, { level: q.level, style: drawStyle, onStyle: setDrawStyle });
    if (q.kind === 'draw') {
      const root = $('#builder');
      builder = c.ctype === 'ionic'
        ? new IonicBuilder(root, c, { style: drawStyle, onStyle: setDrawStyle })
        : new LewisBuilder(root, c, { level: q.level });
    }
    const input = $('#ans');
    if (input) {
      input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
      if (q.kind === 'write') {
        input.addEventListener('input', () => {
          const v = normFormula(input.value);
          $('#preview').innerHTML = v ? fmtHTML(v.replace(/[<>&]/g, '')) : '—';
        });
      }
      setTimeout(() => input.focus({ preventScroll: true }), 50);
    }
    if (q.mc) {
      $$('.opt').forEach(b => b.addEventListener('click', () => submit(q.options[+b.dataset.opt], b)));
    }
    $('#hintBtn').addEventListener('click', showHint);
    const sk = $('#skipBtn');
    if (sk) sk.addEventListener('click', skipMultivalent);
    const sb = $('#submitBtn');
    if (sb) sb.addEventListener('click', () => submit());
    renderHUD();
  }

  function showHint() {
    const q = G.qs[G.idx];
    if (q.done) return;
    q.hint = true;
    $('#hintBtn').disabled = true;
    const fb = $('#qFeedback');
    fb.innerHTML = `<div class="fb hint">💡 ${hintFor(q)}</div>` + fb.innerHTML;
  }

  function submit(value, btn) {
    const q = G.qs[G.idx];
    if (q.done) return;
    let res;
    if (q.kind === 'draw' || q.kind === 'ion') {
      res = builder.check();
      res.msg = res.msgs.map(m => `• ${m}`).join('<br>');
    } else if (q.mc) {
      res = { ok: value === q.correctOpt };
      if (!res.ok) res.msg = q.kind === 'props' ? 'Not quite — look at the evidence again and think about which particles are present and how strongly they are held.' : q.kind === 'name' ? 'Not that one. ' + (q.comp.ctype === 'ionic'
        ? 'Remember: positive ion first, negative ion ends in -ide, no prefixes.'
        : 'Remember: Greek prefixes, no mono- on the first element, -ide ending.')
        : 'Not that one. ' + (q.comp.ctype === 'ionic' ? 'Check that the charges cancel out.' : 'Use the prefixes to count each atom.');
    } else {
      const v = $('#ans').value;
      res = q.kind === 'name' ? checkName(v, q.comp) : checkFormula(v, q.comp);
      if (res.empty) { toast(res.msg); return; }
      q.given = v;
    }
    if (q.mc) q.given = value;
    q.attempts++;

    if (res.ok) { finishQuestion(true, btn); return; }
    G.streak = 0;
    renderHUD();
    if (btn) { btn.classList.add('wrong'); btn.disabled = true; }
    shake($('#qCard'));
    if (q.attempts < 2) {
      const fb = $('#qFeedback');
      const hint = fb.querySelector('.hint');
      fb.innerHTML = (hint ? hint.outerHTML : '') + `<div class="fb try">❌ ${res.msg}<div class="try-note">Have another go for half points.</div></div>`;
      const acts = $('#qActions');
      if (!$('#revealBtn')) {
        const rb = document.createElement('button');
        rb.type = 'button'; rb.className = 'btn ghost'; rb.id = 'revealBtn'; rb.textContent = 'Show answer';
        rb.addEventListener('click', () => { q.attempts = 2; finishQuestion(false); });
        acts.insertBefore(rb, acts.firstChild);
      }
    } else {
      finishQuestion(false);
    }
  }

  function explanation(q) {
    const c = q.comp;
    if (q.kind === 'ion') return explainIon(c);
    if (q.kind === 'props') return q.prop.ex;
    if (q.kind === 'draw') return c.ctype === 'ionic' ? explainIonicDraw(c) : explainLewis(c);
    return c.ctype === 'ionic' ? explainIonic(c) : explainMolecular(c);
  }

  function answerHTML(q) {
    if (q.kind === 'name') return cap(q.comp.name);
    if (q.kind === 'write') return `<span class="formula">${fmtHTML(q.comp.formula)}</span>`;
    if (q.kind === 'props') return q.correctOpt;
    if (q.kind === 'ion') return `${ionSymbolHTML(q.comp)} (${q.comp.ion.join(',')})`;
    return `${cap(q.comp.name)} (${fmtHTML(q.comp.formula)})`;
  }

  function finishQuestion(correct, btn) {
    const q = G.qs[G.idx];
    q.done = true;
    q.correct = correct;
    let pts = 0;
    if (correct) {
      let mult = q.attempts === 1 ? 1 : 0.5;
      if (q.hint) mult *= 0.5;
      pts = Math.round(BASE_POINTS[q.level] * mult);
      if (q.attempts === 1) {
        G.streak++;
        G.bestStreak = Math.max(G.bestStreak, G.streak);
        if (G.streak >= 2) { q.bonus = 25 * Math.min(G.streak - 1, 8) * q.level; pts += q.bonus; }
      }
      G.score += pts;
      floatPoints(`+${pts}`);
      if (G.streak >= 3) burst(18);
    }
    q.pts = pts;
    if (G.practice && pts) {
      const before = rankFor(progress.xp).r;
      progress.xp += pts;
      saveProgress();
      updatePlayer();
      const after = rankFor(progress.xp).r;
      if (after !== before) { toast(`${after.icon} Rank up! You are now a <b>${after.title}</b>.`); burst(60); }
    }

    // lock inputs
    $$('#qAnswer input, #qAnswer button.opt').forEach(el => { el.disabled = true; });
    if (q.mc) $$('.opt').forEach(b => { if (q.options[+b.dataset.opt] === q.correctOpt) b.classList.add('right'); });
    if (builder) builder.lock();
    const input = $('#ans');
    if (input) input.classList.add(correct ? 'ok' : 'bad');

    const fb = $('#qFeedback');
    let h = correct
      ? `<div class="fb good"><div class="fb-title">✅ ${q.attempts === 1 ? pick(['Correct!', 'Nailed it!', 'Excellent!', 'Spot on!']) : 'Got it on the second try!'} <b>+${pts}</b>${q.bonus ? ` <span class="bonus">(🔥 streak bonus +${q.bonus})</span>` : ''}</div>`
      : `<div class="fb bad"><div class="fb-title">❌ The answer is: <b>${answerHTML(q)}</b></div>`;
    h += `<div class="explain">${explanation(q)}</div>`;
    if (q.kind === 'draw' || q.kind === 'ion') h += `<div class="model-label">${correct ? 'Model answer' : 'Correct diagram'}:</div><div id="modelAnswer" class="model-answer"></div>`;
    h += `</div>`;
    fb.innerHTML = h;
    if (q.kind === 'ion') new ShellBuilder($('#modelAnswer'), q.comp, { readOnly: true, preset: ShellBuilder.answerState(q.comp), style: builder.style });
    if (q.kind === 'draw') {
      const m = $('#modelAnswer');
      if (q.comp.ctype === 'ionic') new IonicBuilder(m, q.comp, { readOnly: true, preset: IonicBuilder.answerState(q.comp), style: builder.style });
      else new LewisBuilder(m, q.comp, { readOnly: true, preset: LewisBuilder.answerState(q.comp), style: builder ? builder.style : 'lines' });
    }

    const last = !G.practice && G.idx === G.qs.length - 1;
    $('#qActions').innerHTML = (G.practice ? `<button type="button" class="btn ghost" id="endBtn">■ End practice</button>` : '') +
      `<button type="button" class="btn primary" id="nextBtn">${last ? 'See results 🏁' : 'Next question ▶'}</button>`;
    if (G.practice) $('#endBtn').addEventListener('click', showPracticeResults);
    $('#nextBtn').addEventListener('click', nextQuestion);
    setTimeout(() => $('#nextBtn') && $('#nextBtn').focus({ preventScroll: true }), 50);
    renderHUD();
    fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* Replace the current multivalent-metal question with a different one (no points lost) */
  function skipMultivalent() {
    const q = G.qs[G.idx];
    if (!q || q.done) return;
    const avoid = new Set(G.qs.map(x => x.comp.formula));
    const tries = [{ t: q.comp.ctype, k: q.kind }, ...shuffle(combos())];
    let nq = null;
    for (const { t, k } of tries) {
      nq = makeQuestion(q.level, t, k, avoid, true);
      if (nq) break;
    }
    if (!nq) { toast('No other question available here.'); return; }
    G.qs[G.idx] = nq;
    G.skipped = (G.skipped || 0) + 1;
    renderQuestion();
    toast('Skipped — here’s a different question.');
  }

  function nextQuestion() {
    if (G.practice) {
      G.qs.push(nextPracticeQuestion());
      G.idx++;
      renderQuestion();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (G.idx < G.qs.length - 1) { G.idx++; renderQuestion(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else showResults();
  }

  $('#quitBtn').addEventListener('click', () => {
    if (G && G.practice) {
      if (G.qs.some(q => q.done)) showPracticeResults(); else goHome();
      return;
    }
    if (!G || G.qs.every(q => !q.done) || confirm('Quit this level? Your score for this round will be lost.')) goHome();
  });

  /* ---------------- results ---------------- */
  function showResults() {
    const lvl = G.level;
    const nRight = G.qs.filter(q => q.correct).length;
    const stars = nRight >= 5 ? 3 : nRight === 4 ? 2 : nRight === 3 ? 1 : 0;
    const before = rankFor(progress.xp).r;
    const wasUnlocked = lvl < 3 && unlocked(lvl + 1);
    progress.xp += G.score;
    progress.stars[lvl] = Math.max(progress.stars[lvl], stars);
    const newBest = G.score > progress.best[lvl];
    progress.best[lvl] = Math.max(progress.best[lvl], G.score);
    saveProgress();
    const after = rankFor(progress.xp).r;
    updatePlayer();
    const nowUnlocked = lvl < 3 && unlocked(lvl + 1);

    const title = stars === 3 ? 'Perfect round! 🎉' : stars === 2 ? 'Great work!' : stars === 1 ? 'Level passed!' : 'Keep practising!';
    let h = `<div class="res-head">
      <div class="res-level">Level ${lvl} · ${LEVEL_INFO[lvl].name}</div>
      <h1>${title}</h1>
      <div class="big-stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'got' : ''}" style="animation-delay:${i * 0.2}s">★</span>`).join('')}</div>
      <div class="res-stats">
        <div><b>${nRight}/${G.qs.length}</b><span>correct</span></div>
        <div><b>${G.score}</b><span>points${newBest ? ' · new best!' : ''}</span></div>
        <div><b>${G.bestStreak}🔥</b><span>best streak</span></div>
      </div>`;
    if (after !== before) h += `<div class="banner rankup">${after.icon} Rank up! You are now a <b>${after.title}</b>.</div>`;
    if (nowUnlocked && !wasUnlocked) h += `<div class="banner unlock">🔓 Level ${lvl + 1} (${LEVEL_INFO[lvl + 1].name}) unlocked!</div>`;
    if (stars === 0) h += `<div class="banner retry">You need 3 or more correct to earn a star. Use the hints and reference lists — you’ve got this!</div>`;
    h += `</div><div class="review"><h3>Review</h3>`;
    G.qs.forEach((q, i) => {
      h += `<div class="rv ${q.correct ? 'ok' : 'no'}">
        <span class="rv-ic">${q.correct ? '✓' : '✗'}</span>
        <div class="rv-body"><div class="rv-q">${i + 1}. ${KIND_LABEL[q.kind]}: ${q.kind === 'name' ? fmtHTML(q.comp.formula) : cap(q.comp.name)}</div>
        <div class="rv-a">Answer: <b>${answerHTML(q)}</b>${q.given && !q.correct ? ` · you said: <i>${escapeHTML(q.given)}</i>` : ''}</div></div>
        <span class="rv-pts">${q.pts ? '+' + q.pts : '0'}</span></div>`;
    });
    h += `</div><div class="res-actions">
      <button type="button" class="btn" id="againBtn">↻ Play Level ${lvl} again <small>(new questions)</small></button>
      ${lvl < 3 && unlocked(lvl + 1) ? `<button type="button" class="btn primary" id="nextLvlBtn">Level ${lvl + 1} ▶</button>` : ''}
      <button type="button" class="btn ghost" id="homeBtn">⚙ Change focus</button>
    </div>`;
    $('#resultsCard').innerHTML = h;
    show('screen-results');
    closeDrawer();
    $('#againBtn').addEventListener('click', () => startLevel(lvl));
    $('#homeBtn').addEventListener('click', goHome);
    const nb = $('#nextLvlBtn');
    if (nb) nb.addEventListener('click', () => { settings.level = lvl + 1; startLevel(lvl + 1); });
    if (stars >= 1) setTimeout(() => burst(stars === 3 ? 120 : 50), 300);
  }

  function showPracticeResults() {
    const done = G.qs.filter(q => q.done);
    const right = done.filter(q => q.correct).length;
    const acc = done.length ? Math.round(100 * right / done.length) : 0;
    const missed = done.filter(q => !q.correct);
    const byKind = ['name', 'write', 'draw', 'ion', 'props'].map(k => {
      const d = done.filter(q => q.kind === k);
      return d.length ? `<div><b>${d.filter(q => q.correct).length}/${d.length}</b><span>${KIND_LABEL[k]}</span></div>` : '';
    }).join('');
    let h = `<div class="res-head">
      <div class="res-level">Continuous practice</div>
      <h1>${done.length >= 10 && acc >= 80 ? 'Fantastic session! 🎉' : 'Nice practising!'}</h1>
      <div class="res-stats">
        <div><b>${done.length}</b><span>questions answered</span></div>
        <div><b>${acc}%</b><span>accuracy</span></div>
        <div><b>+${progress.xp - G.xpStart}</b><span>XP earned</span></div>
        <div><b>${G.bestStreak}🔥</b><span>best streak</span></div>
      </div>
      <div class="res-stats">${byKind}</div>
    </div>`;
    if (missed.length) {
      h += `<div class="review"><h3>Worth another look</h3>`;
      missed.forEach(q => {
        h += `<div class="rv no"><span class="rv-ic">✗</span>
          <div class="rv-body"><div class="rv-q">${KIND_LABEL[q.kind]} (Level ${q.level}): ${q.kind === 'name' ? fmtHTML(q.comp.formula) : cap(q.comp.name)}</div>
          <div class="rv-a">Answer: <b>${answerHTML(q)}</b>${q.given ? ` · you said: <i>${escapeHTML(q.given)}</i>` : ''}</div></div></div>`;
      });
      h += `</div>`;
    } else if (done.length) {
      h += `<div class="banner unlock">Every question correct — brilliant!</div>`;
    }
    h += `<div class="res-actions">
      <button type="button" class="btn primary" id="againBtn">↻ Keep practising</button>
      <button type="button" class="btn ghost" id="homeBtn">⚙ Change focus</button>
    </div>`;
    $('#resultsCard').innerHTML = h;
    show('screen-results');
    closeDrawer();
    const lvl = G.level;
    $('#againBtn').addEventListener('click', () => startPractice(lvl));
    $('#homeBtn').addEventListener('click', goHome);
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------------- periodic table ---------------- */
  const STAIR_LEFT = ['B', 'Si', 'As', 'Te', 'At', 'Ts'];
  const STAIR_BOTTOM = ['B', 'Si', 'As', 'Te', 'At'];

  function renderPeriodicTable() {
    let h = '';
    for (let g = 1; g <= 18; g++) {
      const ve = g <= 2 ? g : g >= 13 ? g - 10 : null;
      h += `<div class="pt-head" style="grid-column:${g};grid-row:1"><b>${g}</b>${ve !== null ? `<span>${ve}e⁻</span>` : ''}</div>`;
    }
    for (let p = 1; p <= 7; p++) {
      h += `<div class="pt-period" style="grid-column:19;grid-row:${p + 1}">${p}</div>`;
    }
    Object.values(ELEMENTS).forEach(e => {
      const ve = valenceElectrons(e.sym);
      const kind = CATEGORY_INFO[e.cat].kind.replace('-', '');
      const cls = [`cat-${e.cat}`, `k-${kind}`];
      if (STAIR_LEFT.includes(e.sym)) cls.push('stair-l');
      if (STAIR_BOTTOM.includes(e.sym)) cls.push('stair-b');
      h += `<button type="button" class="pt-cell ${cls.join(' ')}" data-sym="${e.sym}" style="grid-column:${e.group};grid-row:${e.period + 1}">
        <span class="z">${e.z}</span>${ve !== null ? `<span class="ve">${ve}</span>` : ''}<b>${e.sym}</b></button>`;
    });
    h += `<div class="pt-cell fblock" style="grid-column:3;grid-row:7">57–71</div>`;
    h += `<div class="pt-cell fblock" style="grid-column:3;grid-row:8">89–103</div>`;
    $('#ptable').innerHTML = h;

    const info = sym => {
      const e = ELEMENTS[sym];
      const ve = valenceElectrons(sym);
      const k = CATEGORY_INFO[e.cat];
      $('#ptInfo').innerHTML = `<b class="pi-sym k-${k.kind.replace('-', '')}">${e.sym}</b>
        <span><b>${e.name}</b> · atomic number ${e.z}</span>
        <span>Group ${e.group} · Period ${e.period}</span>
        <span class="pi-kind">${k.label}</span>
        <span>Valence electrons: <b>${ve !== null ? ve : 'varies'}</b></span>
        <span>Usual ion: <b>${typicalIon(sym)}</b></span>`;
    };
    $('#ptable').addEventListener('mouseover', e => { const c = e.target.closest('.pt-cell[data-sym]'); if (c) info(c.dataset.sym); });
    $('#ptable').addEventListener('click', e => {
      const c = e.target.closest('.pt-cell[data-sym]');
      if (!c) return;
      info(c.dataset.sym);
      $$('.pt-cell.sel').forEach(x => x.classList.remove('sel'));
      c.classList.add('sel');
    });
  }

  /* ---------------- reference drawer ---------------- */
  function drawerContent(tab) {
    if (tab === 'prefixes') {
      const ex = { 1: 'CO – carbon <b>mon</b>oxide', 2: 'CO<sub>2</sub> – carbon <b>di</b>oxide', 3: 'SO<sub>3</sub> – sulfur <b>tri</b>oxide', 4: 'CCl<sub>4</sub> – carbon <b>tetra</b>chloride', 5: 'PCl<sub>5</sub> – phosphorus <b>penta</b>chloride', 6: 'SF<sub>6</sub> – sulfur <b>hexa</b>fluoride', 7: 'IF<sub>7</sub> – iodine <b>hepta</b>fluoride', 8: 'Br<sub>3</sub>O<sub>8</sub> – tribromine <b>oct</b>oxide', 9: '—', 10: 'P<sub>4</sub>O<sub>10</sub> – tetraphosphorus <b>dec</b>oxide' };
      return `<h3>Greek prefixes <small>(molecular compounds only)</small></h3>
        <table class="ref-table"><thead><tr><th>#</th><th>Prefix</th><th>Example</th></tr></thead><tbody>
        ${PREFIXES.slice(1).map((p, i) => `<tr><td>${i + 1}</td><td><b>${p}-</b></td><td>${ex[i + 1]}</td></tr>`).join('')}
        </tbody></table>
        <h4>Rules</h4>
        <ul class="rules">
          <li>Use prefixes only when <b>both</b> elements are non-metals.</li>
          <li><b>Never</b> put <i>mono-</i> on the first element: CO is <i>carbon monoxide</i>, not monocarbon monoxide.</li>
          <li>The second element ends in <b>-ide</b> (oxygen → oxide, chlorine → chloride).</li>
          <li>Drop the <i>a</i> or <i>o</i> at the end of a prefix before “oxide”: mon<b>o</b>xide, pent<b>o</b>xide.</li>
          <li><b>Ionic</b> compounds never use prefixes: MgCl<sub>2</sub> is magnesium chloride.</li>
        </ul>`;
    }
    if (tab === 'poly') {
      const list = [...CATIONS.filter(c => c.poly).map(c => ({ ...c, sign: '+' })), ...ANIONS.filter(a => a.poly).map(a => ({ ...a, sign: '-' }))];
      list.sort((a, b) => (a.sign === b.sign ? 0 : a.sign === '+' ? -1 : 1) || a.c - b.c || a.n.localeCompare(b.n));
      return `<h3>Polyatomic ions</h3>
        <p class="ref-note">A group of atoms with an overall charge. Keep them together — use brackets when you need more than one: Ca(NO<sub>3</sub>)<sub>2</sub>.</p>
        <table class="ref-table"><thead><tr><th>Ion</th><th>Name</th></tr></thead><tbody>
        ${list.map(i => `<tr><td class="ion-f">${ionHTML(i, i.sign)}</td><td>${i.n}${i.alts ? ` <small>(${i.alts.join(', ')})</small>` : ''}</td></tr>`).join('')}
        </tbody></table>`;
    }
    const mono = (arr, sign) => arr.filter(i => !i.poly && !i.ref).map(i => `<tr><td class="ion-f">${ionHTML(i, sign)}</td><td>${i.n}</td></tr>`).join('');
    return `<h3>Common ion charges</h3>
      <table class="ref-table compact"><thead><tr><th>Group</th><th>1</th><th>2</th><th>13</th><th>15</th><th>16</th><th>17</th></tr></thead>
      <tbody><tr><td>Charge</td><td>1+</td><td>2+</td><td>3+</td><td>3−</td><td>2−</td><td>1−</td></tr></tbody></table>
      <h4>Positive ions</h4>
      <table class="ref-table"><tbody>${mono(CATIONS.filter(c => !c.roman), '+')}</tbody></table>
      <h4>Metals with more than one ion <small>(use Roman numerals)</small></h4>
      <table class="ref-table"><tbody>${mono(CATIONS.filter(c => c.roman), '+')}</tbody></table>
      <h4>Negative ions</h4>
      <table class="ref-table"><tbody>${mono(ANIONS, '-')}</tbody></table>`;
  }

  function openDrawer(tab) {
    const d = $('#drawer');
    $('#drawerBody').innerHTML = drawerContent(tab);
    $$('.drawer-tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $$('.ref-btn').forEach(b => b.classList.toggle('on', b.dataset.ref === tab));
    d.classList.add('open');
    d.setAttribute('aria-hidden', 'false');
    document.body.classList.add('drawer-open');
    d.dataset.tab = tab;
  }
  function closeDrawer() {
    const d = $('#drawer');
    d.classList.remove('open');
    d.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('drawer-open');
    $$('.ref-btn').forEach(b => b.classList.remove('on'));
    d.dataset.tab = '';
  }
  $$('.ref-btn').forEach(b => b.addEventListener('click', () => {
    if ($('#drawer').dataset.tab === b.dataset.ref) closeDrawer(); else openDrawer(b.dataset.ref);
  }));
  $$('.drawer-tabs button').forEach(b => b.addEventListener('click', () => openDrawer(b.dataset.tab)));
  $('#drawerClose').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

  /* ---------------- effects ---------------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.innerHTML = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function shake(el) {
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  }
  function floatPoints(text) {
    const s = $('#hudScore').getBoundingClientRect();
    const f = document.createElement('div');
    f.className = 'float-pts';
    f.textContent = text;
    f.style.left = (s.left + s.width / 2) + 'px';
    f.style.top = (s.top + window.scrollY) + 'px';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1300);
  }
  function burst(n) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fx = $('#fx');
    const colors = ['#f59e0b', '#14b8a6', '#6366f1', '#ef4444', '#22c55e', '#ec4899'];
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'confetti';
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = pick(colors);
      p.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px');
      p.style.setProperty('--rot', (Math.random() * 720) + 'deg');
      p.style.animationDelay = (Math.random() * 0.4) + 's';
      p.style.animationDuration = (1.6 + Math.random() * 1.2) + 's';
      fx.appendChild(p);
      setTimeout(() => p.remove(), 3400);
    }
  }

  /* ---------------- init ---------------- */
  renderPeriodicTable();
  updatePlayer();
  renderLevels();
})();
