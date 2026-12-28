(function () {
  "use strict";

  const Phase5 = {
    number: 5,
    id: "phase-5",
    title: "PHASE 5: ROTATING MIRRORS",
    subtitle: "The Prism Hall",
    mode: "mirrors",
    scene: "mirrors",
    metricLabel: "MIRRORS",
    pipLabel: "PRISMS",
    puzzles: [
      {
        id: "p5-1",
        badge: "PRISM 1 OF 3",
        display: "1 Mirror",
        instruction:
          "Drag the <strong>brass mirror</strong> (or use <strong>↑ / ↓</strong> arrows) to reflect the beam into the <strong>crystal receptor</strong>.",
        hints: [
          "Angle the mirror to bounce the horizontal light beam straight down toward the crystal.",
          "Align the mirror with the dashed <strong>emerald guide line</strong> (around 45°)."
        ],
        solvedMessage: "First Prism Crystal Charged!",
        emitter: { nx: 0.1, ny: 0.28, dirAngle: 0 },
        target: { nx: 0.56, ny: 0.8, nr: 0.055 },
        walls: [
          { nx1: 0.72, ny1: 0.06, nx2: 0.72, ny2: 0.54, thickness: 18 }
        ],
        mirrors: [
          { nx: 0.56, ny: 0.28, nLen: 0.2, initialDeg: 15, solutionDeg: 45 }
        ]
      },
      {
        id: "p5-2",
        badge: "PRISM 2 OF 3",
        display: "2 Mirrors",
        instruction:
          "Use <strong>two rotating mirrors</strong> to bend the beam around the stone pillar into the glowing crystal. Click a mirror (or press <strong>← / →</strong>) to switch.",
        hints: [
          "Bounce the beam from the <strong>first mirror</strong> straight down to the <strong>second mirror</strong>.",
          "Set Mirror 1 near <strong>45°</strong> and Mirror 2 near <strong>45°</strong> to send the beam right to the crystal."
        ],
        solvedMessage: "Second Prism Crystal Charged!",
        emitter: { nx: 0.08, ny: 0.22, dirAngle: 0 },
        target: { nx: 0.9, ny: 0.74, nr: 0.055 },
        walls: [
          { nx1: 0.52, ny1: 0.04, nx2: 0.52, ny2: 0.52, thickness: 18 }
        ],
        mirrors: [
          { nx: 0.34, ny: 0.22, nLen: 0.19, initialDeg: 10, solutionDeg: 45 },
          { nx: 0.34, ny: 0.74, nLen: 0.19, initialDeg: 115, solutionDeg: 45 }
        ]
      },
      {
        id: "p5-3",
        badge: "PRISM 3 OF 3",
        display: "3 Mirrors",
        instruction:
          "Final optics trial! Route the beam across all <strong>three rotating mirrors</strong> to dodge both pillars and charge the vault crystal.",
        hints: [
          "Guide the beam: <strong>Down</strong> (Mirror 1) → <strong>Right</strong> (Mirror 2) → <strong>Up</strong> (Mirror 3) → Crystal.",
          "Mirror 1 near <strong>45°</strong>, Mirror 2 near <strong>45°</strong>, and Mirror 3 near <strong>135°</strong>."
        ],
        solvedMessage: "All Prism Crystals Charged! Phase 5 Complete!",
        emitter: { nx: 0.08, ny: 0.22, dirAngle: 0 },
        target: { nx: 0.78, ny: 0.2, nr: 0.055 },
        walls: [
          { nx1: 0.44, ny1: 0.04, nx2: 0.44, ny2: 0.54, thickness: 18 },
          { nx1: 0.62, ny1: 0.08, nx2: 0.62, ny2: 0.62, thickness: 18 }
        ],
        mirrors: [
          { nx: 0.26, ny: 0.22, nLen: 0.18, initialDeg: 14, solutionDeg: 45 },
          { nx: 0.26, ny: 0.78, nLen: 0.18, initialDeg: 95, solutionDeg: 45 },
          { nx: 0.78, ny: 0.78, nLen: 0.18, initialDeg: 75, solutionDeg: 135 }
        ]
      }
    ],
    calculateStars(stats) {
      if (stats.hintsUsed === 0) return 3;
      if (stats.hintsUsed <= 2) return 2;
      return 1;
    }
  };

  window.GalleonAbacus.PhaseRegistry.register(Phase5);
})();
