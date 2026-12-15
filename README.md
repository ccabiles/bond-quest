# Bond Quest ⚛️

A gamified practice site for **ionic and molecular (covalent) compounds**.

Students can:

- **Name** compounds from their formula
- **Write formulas** from a chemical name
- **Draw** dot-and-cross diagrams of ionic compounds, and Lewis / dot-and-cross diagrams of molecules

## Features

- **Two modes:**
  - **Challenge:** 5 questions per level. Earn stars to unlock the next level.
  - **Continuous practice:** endless questions at any level, which you can switch mid-session. When you stop, a summary shows your accuracy and the questions worth another look.
- **Choose a focus:** ionic, molecular or both, combined with drawing only, naming only, writing only, ion drawing, or all skills.
- **3 levels, 5 questions each.** The questions are randomly drawn every round.
  - **Level 1 – Spark:** multiple choice, common ions, simple molecules (single bonds).
  - **Level 2 – Reaction:** typed answers, more ions, Greek prefixes, simple polyatomic ions, more complex molecules.
  - **Level 3 – Catalyst:** transition metals with Roman numerals, polyatomic ions in brackets, double and triple bonds.
- **Ion drawing:** students are given an element and draw the ion it forms, with every shell of electrons, brackets and the charge.
  - **Level 1:** blank, with a reminder of how many electrons the neutral atom has.
  - **Level 2:** blank shells.
  - **Level 3:** 4 blank shells and no electron counts.
- **Skip multivalent metals:** questions with a metal that can form more than one ion (e.g. iron(II)/iron(III), named with a Roman numeral) show a **Skip** button. It swaps the question for a different one, with no points lost.
- **Properties:** multiple-choice questions on the properties of ionic, simple molecular and giant covalent substances (salt, diamond, graphite and more): melting and boiling points, state at room temperature, electrical and heat conductivity, solubility, hardness and brittleness, lattices, bond type and strength. Questions use:
  - structure diagrams (NaCl lattice, diamond, graphite layers, iodine molecules, electron transfer and sharing)
  - experimental data tables and bar charts of melting/boiling points
  - heating curves
  - a conductivity-tester simulation (solid / molten / dissolved, with a particle view)
  - a "hit it with a hammer" model comparing a brittle ionic crystal with graphite layers sliding
  - Ionic / Molecular / All filters the questions.
- **Shell or Lewis dot style:** ion drawing and ionic compound drawing both have a style switch.
  - **Shell:** dot-and-cross with the electron shells drawn.
  - **Lewis dot:** valence electrons around the symbol only, with no shells or core electrons.
  - Students can answer in either style, and the site remembers the choice.
- **Criss-cross working:** every ionic solution shows how the charges cross over to become subscripts, how to simplify them, and when brackets are needed.
- **Molecule drawing:** students tap between atoms to add bonds, and place each non-bonding electron individually in spots around the atom. Electrons must end up in lone pairs to be marked correct.
- **Gamified:** points, streak bonuses, hints (at half points), a second try (at half points), stars, unlockable levels, XP ranks and confetti. Progress is saved in the browser with `localStorage`.
- **Smart feedback:** common mistakes get targeted hints, e.g. "don't use mono- on the first element", "ionic compounds don't use prefixes", "put brackets around the polyatomic ion" or "check the Roman numeral".
- **Always-visible periodic table** coloured by metal / metalloid / non-metal. It shows the staircase line, the valence electron count on each element and in each group header, and the usual ion when you tap an element.
- **Reference drawer** (open whenever needed): Greek prefixes and naming rules, a polyatomic ion list, and common ion charges.

## Running it

It's a static site with no build step. Open `index.html` in a browser, or host it with **GitHub Pages**:
Settings → Pages → Deploy from branch → `main` / root.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page layout |
| `css/style.css` | Styles |
| `js/data.js` | Elements, ions, prefixes, molecule structures, ranks |
| `js/chem.js` | Compound generation, naming rules, answer checking, distractors, explanations |
| `js/diagrams.js` | Interactive ionic dot-and-cross builder and Lewis structure builder |
| `js/properties.js` | Properties mode: substance data, figures, charts, simulations and question bank |
| `js/app.js` | Game flow, scoring, periodic table, reference drawer |

To add or remove compounds, edit the lists in `js/data.js`. Substance data and property questions are in `PROP_SUBS` and `PROP_FACTS` in `js/properties.js`.
