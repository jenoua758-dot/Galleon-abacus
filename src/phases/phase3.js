(function () {
  "use strict";

  const Phase3 = {
    number: 3,
    id: "phase-3",
    title: "PHASE 3: PIRATE'S CALCULATION",
    subtitle: "The Captain's Cabin",
    scene: "cabin",
    metricLabel: "SUBTRACT",
    pipLabel: "LOCK SEALS",
    requireSubmit: true,
    columns: [
      { key: "tens", label: "TENS", shortLabel: "10s", placeValue: 10, maxBeads: 9, accent: "#e8a54b" },
      { key: "units", label: "UNITS", shortLabel: "1s", placeValue: 1, maxBeads: 9, accent: "#56cfe1" }
    ],
    puzzles: [
      {
        id: "p3-11",
        badge: "SEAL 1 OF 4",
        startValue: 15,
        subtractValue: 4,
        equation: "15 − 4 = ?",
        target: 11,
        instruction:
          "Start at <strong>15</strong> and subtract <strong>4</strong> by sliding 4 beads DOWN on the <strong>UNITS</strong> rod. Press <strong>Check</strong>.",
        hints: [
          "You already have <strong>1 ten</strong> and <strong>5 units</strong> (15). Slide <strong>4 units</strong> down.",
          "<strong>15 − 4 = 11</strong>. Leave <strong>1 bead on TENS</strong> and <strong>1 bead on UNITS</strong>."
        ],
        solvedMessage: "First Pirate Seal Unlocked! (15 − 4 = 11)"
      },
      {
        id: "p3-15a",
        badge: "SEAL 2 OF 4",
        startValue: 23,
        subtractValue: 8,
        equation: "23 − 8 = ?",
        target: 15,
        instruction:
          "Start at <strong>23</strong> and subtract <strong>8</strong>. Not enough units? <strong>Borrow 1 ten</strong> (trade 1 ten down for 10 units)!",
        hints: [
          "Take away 3 units to reach 20, then borrow <strong>1 ten</strong> to subtract the remaining <strong>5</strong>.",
          "<strong>23 − 8 = 15</strong>. Set <strong>1 bead on TENS</strong> and <strong>5 beads on UNITS</strong>."
        ],
        solvedMessage: "Second Pirate Seal Unlocked! (23 − 8 = 15)"
      },
      {
        id: "p3-15b",
        badge: "SEAL 3 OF 4",
        startValue: 32,
        subtractValue: 17,
        equation: "32 − 17 = ?",
        target: 15,
        instruction:
          "Start at <strong>32</strong> and subtract <strong>17</strong> (1 ten and 7 units). Borrow from <strong>TENS</strong> when needed!",
        hints: [
          "Subtract 1 ten first (32 − 10 = <strong>22</strong>), then borrow 1 ten to subtract <strong>7</strong>.",
          "<strong>32 − 17 = 15</strong>. Set <strong>1 bead on TENS</strong> and <strong>5 beads on UNITS</strong>."
        ],
        solvedMessage: "Third Pirate Seal Unlocked! (32 − 17 = 15)"
      },
      {
        id: "p3-26",
        badge: "SEAL 4 OF 4",
        startValue: 45,
        subtractValue: 19,
        equation: "45 − 19 = ?",
        target: 26,
        instruction:
          "Final seal! Start at <strong>45</strong> and subtract <strong>19</strong> to pop open the Captain's treasure chest.",
        hints: [
          "Subtract <strong>20</strong> first (45 − 20 = <strong>25</strong>), then add <strong>1</strong> back!",
          "<strong>45 − 19 = 26</strong>. Set <strong>2 beads on TENS</strong> and <strong>6 beads on UNITS</strong>."
        ],
        solvedMessage: "Pirate Lock Opened! Unlocking the Captain's Chest…"
      }
    ],
    calculateStars(stats) {
      if (stats.hintsUsed === 0 && (stats.wrongAttempts || 0) <= 1) return 3;
      if (stats.hintsUsed <= 2) return 2;
      return 1;
    }
  };

  window.GalleonAbacus.PhaseRegistry.register(Phase3);
})();
