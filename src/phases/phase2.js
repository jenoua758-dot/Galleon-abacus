(function () {
  "use strict";

  const Phase2 = {
    number: 2,
    id: "phase-2",
    title: "PHASE 2: THE BROKEN COUNTER",
    subtitle: "Pirate-Engineering Room",
    scene: "engineering",
    metricLabel: "EQUATION",
    pipLabel: "GEARS",
    requireSubmit: true,
    columns: [
      { key: "tens", label: "TENS", shortLabel: "10s", placeValue: 10, maxBeads: 9, accent: "#e8a54b" },
      { key: "units", label: "UNITS", shortLabel: "1s", placeValue: 1, maxBeads: 9, accent: "#56cfe1" }
    ],
    puzzles: [
      {
        id: "p2-7",
        badge: "GEAR 1 OF 4",
        equation: "4 + 3 = ?",
        target: 7,
        instruction:
          "Use the beads to add <strong>4 + 3</strong>. Slide up your answer, then click <strong>Check</strong> (or press <strong>Enter</strong>).",
        hints: [
          "Start with <strong>4</strong> beads on the UNITS rod, then slide <strong>3 more</strong> UP.",
          "<strong>4 + 3 = 7</strong>. Move <strong>7 beads UP</strong> on the UNITS rod (0 tens + 7 units)."
        ],
        solvedMessage: "Gear 1 Repaired! (4 + 3 = 7)"
      },
      {
        id: "p2-13",
        badge: "GEAR 2 OF 4",
        equation: "8 + 5 = ?",
        target: 13,
        instruction:
          "The second gear needs <strong>8 + 5</strong>. Remember: ten units trade up to <strong>1 bead on TENS</strong>!",
        hints: [
          "8 + 2 makes 10 (1 ten), leaving <strong>3</strong> units left over.",
          "<strong>8 + 5 = 13</strong>. Set <strong>1 bead on TENS</strong> and <strong>3 beads on UNITS</strong>."
        ],
        solvedMessage: "Gear 2 Repaired! (8 + 5 = 13)"
      },
      {
        id: "p2-21",
        badge: "GEAR 3 OF 4",
        equation: "12 + 9 = ?",
        target: 21,
        instruction:
          "Set <strong>12 + 9</strong> on the wooden counter to engage the third mechanical gear.",
        hints: [
          "Add 9 by adding 10 and taking away 1: <strong>12 + 10 = 22</strong>, minus 1.",
          "<strong>12 + 9 = 21</strong>. Set <strong>2 beads on TENS</strong> and <strong>1 bead on UNITS</strong>."
        ],
        solvedMessage: "Gear 3 Repaired! (12 + 9 = 21)"
      },
      {
        id: "p2-33",
        badge: "GEAR 4 OF 4",
        equation: "16 + 17 = ?",
        target: 33,
        instruction:
          "Final gear! Combine the tens and units to solve <strong>16 + 17</strong> and unlock the vault door.",
        hints: [
          "Add tens first (<strong>10 + 10 = 20</strong>), then units (<strong>6 + 7 = 13</strong>), then combine.",
          "<strong>16 + 17 = 33</strong>. Set <strong>3 beads on TENS</strong> and <strong>3 beads on UNITS</strong>."
        ],
        solvedMessage: "All 4 Gears Engaged! Opening the vault door…"
      }
    ],
    calculateStars(stats) {
      if (stats.hintsUsed === 0 && (stats.wrongAttempts || 0) <= 1) return 3;
      if (stats.hintsUsed <= 2) return 2;
      return 1;
    }
  };

  window.GalleonAbacus.PhaseRegistry.register(Phase2);
})();
