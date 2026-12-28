(function () {
  "use strict";

  const PHASE_REGISTRY = [
    { number: 1, id: "phase-1", title: "First Contact", zone: "Outer Deck", playable: true, columns: 2, summary: "Master the Units and Tens columns to unlock the first wooden door." },
    { number: 2, id: "phase-2", title: "The Broken Counter", zone: "Engineering Room", playable: true, columns: 2, summary: "Repair four mechanical gears by solving addition equations on the abacus." },
    { number: 3, id: "phase-3", title: "Pirate's Calculation", zone: "Captain's Cabin", playable: true, columns: 2, summary: "Master subtraction and borrowing to unlock the Captain's treasure chest." },
    { number: 4, id: "phase-4", title: "The Hidden Combination", zone: "Treasure Room", playable: true, columns: 3, summary: "Unlock the three-column abacus (Hundreds, Tens, Units) and open the main treasure chest." },
    { number: 5, id: "phase-5", title: "Rotating Mirrors", zone: "Prism Hall", playable: true, columns: 2, summary: "Rotate brass mirrors to reflect light beams around obstacles and charge the crystals." },
    { number: 6, id: "phase-6", title: "Anchor Chamber", zone: "Forecastle", playable: false, columns: 2, summary: "Weighted subtraction locks." },
    { number: 7, id: "phase-7", title: "Powder Hold", zone: "Cargo Deck", playable: false, columns: 3, summary: "Unlock the Hundreds column." },
    { number: 8, id: "phase-8", title: "Spiced Crates", zone: "Cargo Deck", playable: false, columns: 3, summary: "Multi-column sums for manifest seals." },
    { number: 9, id: "phase-9", title: "Bilge Sluice", zone: "Cargo Deck", playable: false, columns: 3, summary: "Subtracting water levels before the valve locks." },
    { number: 10, id: "phase-10", title: "Tally Master", zone: "Midships", playable: false, columns: 3, summary: "Speed counting for the Quartermaster." },
    { number: 11, id: "phase-11", title: "Coral Arch", zone: "Midships", playable: false, columns: 3, summary: "Symmetry puzzles across three brass rods." },
    { number: 12, id: "phase-12", title: "Bell Foundry", zone: "Midships", playable: false, columns: 3, summary: "Resonant multiples and skip-counting." },
    { number: 13, id: "phase-13", title: "Astrolabe Room", zone: "Navigation", playable: false, columns: 3, summary: "Degree angles and compass bearings." },
    { number: 14, id: "phase-14", title: "Star Chart", zone: "Navigation", playable: false, columns: 3, summary: "Matching celestial coordinates." },
    { number: 15, id: "phase-15", title: "Sextant Seal", zone: "Navigation", playable: false, columns: 4, summary: "Unlock the Thousands column." },
    { number: 16, id: "phase-16", title: "Galleon Ledger", zone: "Captain's Deck", playable: false, columns: 4, summary: "Reconcile four-column cargo tallies." },
    { number: 17, id: "phase-17", title: "Clockwork Rudder", zone: "Stern", playable: false, columns: 4, summary: "Gear ratios on the brass frame." },
    { number: 18, id: "phase-18", title: "Doubloon Mint", zone: "Treasury", playable: false, columns: 4, summary: "Exact gold weight conversions." },
    { number: 19, id: "phase-19", title: "Sunken Safe", zone: "Treasury", playable: false, columns: 4, summary: "Layered multi-pin abacus locks." },
    { number: 20, id: "phase-20", title: "Pearl Sanctum", zone: "Inner Vault", playable: false, columns: 4, summary: "Chained carry arithmetic." },
    { number: 21, id: "phase-21", title: "Kraken Gate", zone: "Inner Vault", playable: false, columns: 4, summary: "High-pressure sequence matching." },
    { number: 22, id: "phase-22", title: "Navigator's Trial", zone: "Sanctum", playable: false, columns: 4, summary: "Combined addition and subtraction seals." },
    { number: 23, id: "phase-23", title: "Crown Lock", zone: "Sanctum", playable: false, columns: 5, summary: "Five-column ancient galleon cipher." },
    { number: 24, id: "phase-24", title: "Heart of the Galleon", zone: "Final Vault", playable: false, columns: 5, summary: "Grand finale unlocking the Captain's Hoard." }
  ];

  const loadedPhases = {};

  function registerPhase(phaseDef) {
    loadedPhases[phaseDef.number] = phaseDef;
  }

  function getPhaseDefinition(phaseNumber) {
    return loadedPhases[phaseNumber] || null;
  }

  function getRegistry() {
    return PHASE_REGISTRY.slice();
  }

  window.GalleonAbacus = window.GalleonAbacus || {};
  window.GalleonAbacus.PhaseRegistry = {
    list: getRegistry,
    register: registerPhase,
    get: getPhaseDefinition
  };
})();
