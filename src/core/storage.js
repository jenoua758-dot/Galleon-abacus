(function () {
  "use strict";

  const STORAGE_KEY = "galleon_abacus_g1076_save_v1";
  const TOTAL_PHASES = 24;

  function createDefaultSave() {
    return {
      version: 1,
      unlockedPhase: 1,
      completedPhases: {},
      muted: false,
      updatedAt: new Date().toISOString()
    };
  }

  function safeParse(raw) {
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return createDefaultSave();
      return {
        version: 1,
        unlockedPhase: Math.min(
          TOTAL_PHASES,
          Math.max(1, Number(parsed.unlockedPhase) || 1)
        ),
        completedPhases:
          parsed.completedPhases && typeof parsed.completedPhases === "object"
            ? parsed.completedPhases
            : {},
        muted: Boolean(parsed.muted),
        updatedAt: parsed.updatedAt || new Date().toISOString()
      };
    } catch (_err) {
      return createDefaultSave();
    }
  }

  const Storage = {
    TOTAL_PHASES,

    load() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        return raw ? safeParse(raw) : createDefaultSave();
      } catch (_err) {
        return createDefaultSave();
      }
    },

    save(data) {
      try {
        const next = {
          ...data,
          updatedAt: new Date().toISOString()
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        return next;
      } catch (_err) {
        return data;
      }
    },

    completePhase(phaseNumber, stats) {
      const data = this.load();
      const key = String(phaseNumber);
      const prev = data.completedPhases[key] || {
        stars: 0,
        bestTimeSec: null,
        hintsUsed: null,
        completions: 0
      };

      const stars = Math.max(1, Math.min(3, Number(stats.stars) || 1));
      const timeSec = Math.max(0, Math.round(Number(stats.timeSec) || 0));
      const hintsUsed = Math.max(0, Math.round(Number(stats.hintsUsed) || 0));

      data.completedPhases[key] = {
        stars: Math.max(prev.stars, stars),
        bestTimeSec:
          prev.bestTimeSec === null ? timeSec : Math.min(prev.bestTimeSec, timeSec),
        hintsUsed:
          prev.hintsUsed === null ? hintsUsed : Math.min(prev.hintsUsed, hintsUsed),
        completions: (prev.completions || 0) + 1,
        lastCompletedAt: new Date().toISOString()
      };

      if (phaseNumber < TOTAL_PHASES) {
        data.unlockedPhase = Math.max(data.unlockedPhase, phaseNumber + 1);
      }

      return this.save(data);
    },

    setMuted(muted) {
      const data = this.load();
      data.muted = Boolean(muted);
      return this.save(data);
    },

    getPhaseStatus(phaseNumber, saveData) {
      const data = saveData || this.load();
      const record = data.completedPhases[String(phaseNumber)] || null;
      return {
        unlocked: phaseNumber <= data.unlockedPhase,
        completed: Boolean(record),
        stars: record ? record.stars : 0,
        bestTimeSec: record ? record.bestTimeSec : null,
        completions: record ? record.completions : 0
      };
    },

    resetAll() {
      return this.save(createDefaultSave());
    }
  };

  window.GalleonAbacus = window.GalleonAbacus || {};
  window.GalleonAbacus.Storage = Storage;
})();
