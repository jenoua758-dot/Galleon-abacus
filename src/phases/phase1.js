(function () {
  "use strict";

  const Phase1 = {
    number: 1,
    id: "phase-1",
    title: "PHASE 1: FIRST CONTACT",
    subtitle: "Entrance of the Sunken Galleon",
    columns: [
      { key: "tens", label: "TENS", shortLabel: "10s", placeValue: 10, maxBeads: 9, accent: "#e8a54b" },
      { key: "units", label: "UNITS", shortLabel: "1s", placeValue: 1, maxBeads: 9, accent: "#56cfe1" }
    ],
    puzzles: [
      {
        id: "p1-5",
        badge: "CHALLENGE 1 OF 3",
        target: 5,
        instruction:
          "Welcome aboard! Drag <strong>5 beads UP</strong> on the <strong>UNITS</strong> (right) rod to match <strong>5</strong>.",
        hints: [
          "Each bead on the right <strong>UNITS</strong> rod is worth <strong>1</strong>. Leave the TENS rod at 0.",
          "Slide the top <strong>5 beads</strong> upward into the glowing zone on the UNITS rod (0 tens + 5 units = 5)."
        ],
        solvedMessage: "First Lock Pin Engaged! (5)"
      },
      {
        id: "p1-12",
        badge: "CHALLENGE 2 OF 3",
        target: 12,
        instruction:
          "Now meet the <strong>TENS</strong> (left) rod — each bead equals <strong>10</strong>. Form <strong>12</strong> to engage the second pin.",
        hints: [
          "Break <strong>12</strong> into tens and units: <strong>10 + 2</strong>.",
          "Slide <strong>1 bead UP</strong> on <strong>TENS</strong> (10) and <strong>2 beads UP</strong> on <strong>UNITS</strong> (2)."
        ],
        solvedMessage: "Second Lock Pin Engaged! (12)"
      },
      {
        id: "p1-18",
        badge: "CHALLENGE 3 OF 3",
        target: 18,
        instruction:
          "One last seal! Combine <strong>TENS</strong> and <strong>UNITS</strong> to match <strong>18</strong> and open the first wooden door.",
        hints: [
          "Break <strong>18</strong> into tens and units: <strong>10 + 8</strong>.",
          "Slide <strong>1 bead UP</strong> on <strong>TENS</strong> (10) and <strong>8 beads UP</strong> on <strong>UNITS</strong> (8)."
        ],
        solvedMessage: "Final Lock Pin Engaged! Opening the door…"
      }
    ],
    calculateStars(stats) {
      if (stats.hintsUsed === 0) return 3;
      if (stats.hintsUsed <= 2) return 2;
      return 1;
    }
  };

  window.GalleonAbacus.PhaseRegistry.register(Phase1);
})();
