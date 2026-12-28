(function () {
  "use strict";

  const Phase4 = {
    number: 4,
    id: "phase-4",
    title: "PHASE 4: THE HIDDEN COMBINATION",
    subtitle: "The Pirate Treasure Room",
    scene: "treasure",
    metricLabel: "COMBINATION",
    pipLabel: "SYMBOLS",
    requireSubmit: true,
    columns: [
      { key: "hundreds", label: "HUNDREDS", shortLabel: "100s", placeValue: 100, maxBeads: 9, accent: "#d49bff" },
      { key: "tens", label: "TENS", shortLabel: "10s", placeValue: 10, maxBeads: 9, accent: "#e8a54b" },
      { key: "units", label: "UNITS", shortLabel: "1s", placeValue: 1, maxBeads: 9, accent: "#56cfe1" }
    ],
    puzzles: [
      {
        id: "p4-39",
        badge: "SYMBOL 1 OF 4 · ANCHOR",
        startValue: 0,
        equation: "25 + 14 = ?",
        target: 39,
        instruction:
          "Welcome to the <strong>3-column abacus</strong> (Hundreds, Tens, Units)! Solve the first carved clue: <strong>25 + 14</strong>.",
        hints: [
          "Add tens (<strong>20 + 10 = 30</strong>) and units (<strong>5 + 4 = 9</strong>).",
          "<strong>25 + 14 = 39</strong>. Set <strong>0 Hundreds</strong>, <strong>3 Tens</strong>, and <strong>9 Units</strong>."
        ],
        solvedMessage: "Anchor Symbol Revealed! (25 + 14 = 39)"
      },
      {
        id: "p4-32",
        badge: "SYMBOL 2 OF 4 · COMPASS",
        startValue: 48,
        equation: "48 − 16 = ?",
        target: 32,
        instruction:
          "Starting from <strong>48</strong>, subtract <strong>16</strong> to uncover the second hidden treasure symbol.",
        hints: [
          "Subtract <strong>1 ten</strong> (4 − 1 = 3) and <strong>6 units</strong> (8 − 6 = 2).",
          "<strong>48 − 16 = 32</strong>. Leave <strong>3 Tens</strong> and <strong>2 Units</strong>."
        ],
        solvedMessage: "Compass Symbol Revealed! (48 − 16 = 32)"
      },
      {
        id: "p4-92",
        badge: "SYMBOL 3 OF 4 · TRIDENT",
        startValue: 0,
        equation: "67 + 25 = ?",
        target: 92,
        instruction:
          "Solve the third clue on the vault wall: <strong>67 + 25</strong>. Watch the units carry into the <strong>TENS</strong> column!",
        hints: [
          "60 + 20 = 80, and 7 + 5 = <strong>12</strong>. Combine <strong>80 + 12</strong>.",
          "<strong>67 + 25 = 92</strong>. Set <strong>0 Hundreds</strong>, <strong>9 Tens</strong>, and <strong>2 Units</strong>."
        ],
        solvedMessage: "Trident Symbol Revealed! (67 + 25 = 92)"
      },
      {
        id: "p4-82",
        badge: "SYMBOL 4 OF 4 · CROWN",
        startValue: 125,
        equation: "125 − 43 = ?",
        target: 82,
        instruction:
          "Final combination! Start at <strong>125</strong> (with <strong>1 Hundred</strong>!) and subtract <strong>43</strong> to open the main treasure chest.",
        hints: [
          "Borrow <strong>1 Hundred</strong> into <strong>10 Tens</strong> (so 12 tens − 4 tens = <strong>8 tens</strong>), then 5 − 3 = <strong>2 units</strong>.",
          "<strong>125 − 43 = 82</strong>. Set <strong>0 Hundreds</strong>, <strong>8 Tens</strong>, and <strong>2 Units</strong>."
        ],
        solvedMessage: "Crown Symbol Revealed! Opening the Main Treasure Chest…"
      }
    ],
    calculateStars(stats) {
      if (stats.hintsUsed === 0 && (stats.wrongAttempts || 0) <= 1) return 3;
      if (stats.hintsUsed <= 2) return 2;
      return 1;
    }
  };

  window.GalleonAbacus.PhaseRegistry.register(Phase4);
})();
