(function () {
  "use strict";

  const {
    Storage,
    SoundEngine,
    Abacus,
    PhaseRegistry,
    GalleonScene,
    EngineeringScene,
    CabinScene,
    TreasureRoomScene,
    MirrorScene
  } = window.GalleonAbacus;

  function formatDuration(totalSec) {
    const s = Math.max(0, Math.round(totalSec));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return mins + ":" + (secs < 10 ? "0" : "") + secs;
  }

  class GameEngine {
    constructor() {
      this.canvas = document.getElementById("gameCanvas");
      this.ctx = this.canvas.getContext("2d");

      this.saveData = Storage.load();
      this.sound = new SoundEngine(this.saveData.muted);
      this.scenes = {
        galleon: new GalleonScene(),
        engineering: EngineeringScene ? new EngineeringScene() : new GalleonScene(),
        cabin: CabinScene ? new CabinScene() : new GalleonScene(),
        treasure: TreasureRoomScene ? new TreasureRoomScene() : new GalleonScene(),
        mirrors: MirrorScene ? new MirrorScene() : new GalleonScene()
      };
      this.scene = this.scenes.galleon;

      // Hook MirrorScene callbacks
      if (this.scenes.mirrors && typeof this.scenes.mirrors.loadPuzzle === "function") {
        this.scenes.mirrors.onRotateSound = () => this.sound.playColumnSelect();
        this.scenes.mirrors.onBeamStateChange = (lit) => {
          if (this._isMirrorMode() && !this.isTransitioning && !this.phaseCompleted) {
            this.el.currentValue.textContent = lit ? "HIT!" : "AIM";
            this.el.currentCard.classList.toggle("is-match", lit);
          }
        };
        this.scenes.mirrors.onSolve = () => {
          if (this._isMirrorMode() && !this.isTransitioning && !this.phaseCompleted) {
            const puzzle = this.currentPhase.puzzles[this.puzzleIndex];
            this._onPuzzleSolved(puzzle);
          }
        };
      }
      this.abacus = new Abacus({
        onChange: (val) => this._handleAbacusChange(val),
        onBeadMove: (_col, _count, pitch) => this.sound.playBeadClack(pitch)
      });

      // DOM elements
      this.el = {
        phaseTitle: document.getElementById("phaseTitle"),
        phaseMapBtn: document.getElementById("phaseMapBtn"),
        phaseMapLabel: document.getElementById("phaseMapLabel"),
        targetLabel: document.getElementById("targetLabel"),
        targetValue: document.getElementById("targetValue"),
        currentLabel: document.getElementById("currentLabel"),
        currentValue: document.getElementById("currentValue"),
        currentCard: document.getElementById("currentCard"),
        pipLabel: document.getElementById("pipLabel"),
        progressPips: document.getElementById("progressPips"),
        progressText: document.getElementById("progressText"),
        instructionBanner: document.getElementById("instructionBanner"),
        puzzleBadge: document.getElementById("puzzleBadge"),
        instructionText: document.getElementById("instructionText"),
        hintText: document.getElementById("hintText"),
        matchToast: document.getElementById("matchToast"),
        matchToastText: document.getElementById("matchToastText"),
        enterHintKey: document.getElementById("enterHintKey"),
        enterHintLabel: document.getElementById("enterHintLabel"),
        checkBtn: document.getElementById("checkBtn"),
        hintBtn: document.getElementById("hintBtn"),
        resetBtn: document.getElementById("resetBtn"),
        restartBtn: document.getElementById("restartBtn"),
        muteBtn: document.getElementById("muteBtn"),
        iconSoundOn: document.getElementById("iconSoundOn"),
        iconSoundOff: document.getElementById("iconSoundOff"),
        victoryModal: document.getElementById("victoryModal"),
        victoryRibbon: document.getElementById("victoryRibbon"),
        victoryTitle: document.getElementById("victoryTitle"),
        victorySubtitle: document.getElementById("victorySubtitle"),
        victoryStars: document.getElementById("victoryStars"),
        unlockTitle: document.getElementById("unlockTitle"),
        statSolved: document.getElementById("statSolved"),
        statHints: document.getElementById("statHints"),
        statTime: document.getElementById("statTime"),
        replayPhaseBtn: document.getElementById("replayPhaseBtn"),
        nextPhaseBtn: document.getElementById("nextPhaseBtn"),
        openMapFromVictoryBtn: document.getElementById("openMapFromVictoryBtn"),
        phaseMapModal: document.getElementById("phaseMapModal"),
        closeMapBtn: document.getElementById("closeMapBtn"),
        phaseSummaryBar: document.getElementById("phaseSummaryBar"),
        phaseGrid: document.getElementById("phaseGrid"),
        phaseDetailBox: document.getElementById("phaseDetailBox"),
        srAnnouncer: document.getElementById("srAnnouncer")
      };

      // Active state
      this.currentPhase = null;
      this.puzzleIndex = 0;
      this.hintLevel = 0;
      this.hintsUsed = 0;
      this.wrongAttempts = 0;
      this.resetsUsed = 0;
      this.phaseStartMs = 0;
      this.isTransitioning = false;
      this.phaseCompleted = false;
      this.abacusOpacity = 1;
      this.abacusTargetOpacity = 1;
      this.errorToastTimer = null;

      this.viewportW = window.innerWidth;
      this.viewportH = window.innerHeight;
      this.lastFrameTime = performance.now();
      this.matchTimer = null;
      this.transitionTimer = null;
      this.victoryTimer = null;

      this._bindEvents();
      this._updateMuteIcons();
      this.resize();
      this.loadPhase(1);
      this._loop(this.lastFrameTime);
    }

    _isMirrorMode() {
      return Boolean(this.currentPhase && this.currentPhase.mode === "mirrors");
    }

    _announce(message) {
      if (this.el.srAnnouncer) {
        this.el.srAnnouncer.textContent = message;
      }
    }

    _bindEvents() {
      window.addEventListener("resize", () => this.resize());

      // Pointer events (unified mouse + touch)
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.isTransitioning || this.phaseCompleted) return;
        this.sound.ensureContext();
        const pos = this._getCanvasPoint(e);
        const handled = this._isMirrorMode()
          ? this.scenes.mirrors.handlePointerDown(pos.x, pos.y)
          : this.abacus.handlePointerDown(pos.x, pos.y);
        if (handled) {
          this.canvas.setPointerCapture(e.pointerId);
          this.canvas.style.cursor = "grabbing";
        }
      });

      this.canvas.addEventListener("pointermove", (e) => {
        const pos = this._getCanvasPoint(e);
        if (this._isMirrorMode()) {
          if (this.scenes.mirrors.dragMirror !== -1) {
            this.scenes.mirrors.handlePointerMove(pos.x, pos.y);
            return;
          }
          const hit = !this.scenes.mirrors.locked && this.scenes.mirrors.hitTestMirror(pos.x, pos.y) !== -1;
          this.canvas.style.cursor = hit ? "grab" : "default";
          return;
        }
        if (this.abacus.drag) {
          this.abacus.handlePointerMove(pos.x, pos.y);
          return;
        }
        const hit = !this.abacus.locked && this.abacus.hitTestBead(pos.x, pos.y);
        this.canvas.style.cursor = hit ? "grab" : "default";
      });

      const endPointer = () => {
        if (this._isMirrorMode()) {
          if (this.scenes.mirrors.dragMirror !== -1) {
            this.scenes.mirrors.handlePointerUp();
            this.canvas.style.cursor = "grab";
          }
          return;
        }
        if (this.abacus.drag) {
          this.abacus.handlePointerUp();
          this.canvas.style.cursor = "grab";
        }
      };
      this.canvas.addEventListener("pointerup", endPointer);
      this.canvas.addEventListener("pointercancel", endPointer);

      // Keyboard controls
      window.addEventListener("keydown", (e) => {
        // Escape closes open modals
        if (e.key === "Escape") {
          if (!this.el.phaseMapModal.classList.contains("hidden")) {
            this.closePhaseMap();
          }
          return;
        }

        const modalOpen =
          !this.el.victoryModal.classList.contains("hidden") ||
          !this.el.phaseMapModal.classList.contains("hidden");
        if (modalOpen) return;

        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
          e.preventDefault();
          this.sound.ensureContext();
          if (this.isTransitioning || this.phaseCompleted) return;

          if (this._isMirrorMode()) {
            if (e.key === "ArrowLeft") {
              if (this.scenes.mirrors.selectNextMirror(-1)) {
                this.sound.playColumnSelect();
              }
            } else if (e.key === "ArrowRight") {
              if (this.scenes.mirrors.selectNextMirror(1)) {
                this.sound.playColumnSelect();
              }
            } else if (e.key === "ArrowUp") {
              this.scenes.mirrors.rotateSelectedMirror(e.shiftKey ? 1 : 3);
            } else if (e.key === "ArrowDown") {
              this.scenes.mirrors.rotateSelectedMirror(e.shiftKey ? -1 : -3);
            }
          } else if (e.key === "ArrowLeft") {
            if (this.abacus.moveSelection(-1)) {
              this.sound.playColumnSelect();
              this._announce("Selected " + this.abacus.columns[this.abacus.selectedColumn].label + " column");
            }
          } else if (e.key === "ArrowRight") {
            if (this.abacus.moveSelection(1)) {
              this.sound.playColumnSelect();
              this._announce("Selected " + this.abacus.columns[this.abacus.selectedColumn].label + " column");
            }
          } else if (e.key === "ArrowUp") {
            this.abacus.stepSelectedColumn(1);
          } else if (e.key === "ArrowDown") {
            this.abacus.stepSelectedColumn(-1);
          }
        } else if (e.key === "Enter" && this.currentPhase && this.currentPhase.requireSubmit) {
          e.preventDefault();
          this.checkAnswer();
        } else if (e.key === "h" || e.key === "H") {
          this.triggerHint();
        } else if (e.key === "r" || e.key === "R") {
          this.resetCurrentPuzzle();
        }
      });

      // UI buttons
      this.el.checkBtn.addEventListener("click", () => this.checkAnswer());
      this.el.hintBtn.addEventListener("click", () => this.triggerHint());
      this.el.resetBtn.addEventListener("click", () => this.resetCurrentPuzzle());
      this.el.restartBtn.addEventListener("click", () => this.restartPhase());
      this.el.muteBtn.addEventListener("click", () => this.toggleMute());
      this.el.phaseMapBtn.addEventListener("click", () => this.openPhaseMap());
      this.el.closeMapBtn.addEventListener("click", () => this.closePhaseMap());
      this.el.replayPhaseBtn.addEventListener("click", () => {
        this.el.victoryModal.classList.add("hidden");
        this.restartPhase();
      });
      this.el.nextPhaseBtn.addEventListener("click", () => {
        const nextNum = this.currentPhase.number + 1;
        this.el.victoryModal.classList.add("hidden");
        if (PhaseRegistry.get(nextNum)) {
          this.loadPhase(nextNum);
        } else {
          this.openPhaseMap();
        }
      });
      this.el.openMapFromVictoryBtn.addEventListener("click", () => {
        this.el.victoryModal.classList.add("hidden");
        this.openPhaseMap();
      });

      // Clicking outside modal card closes Phase Map
      this.el.phaseMapModal.addEventListener("click", (e) => {
        if (e.target === this.el.phaseMapModal) {
          this.closePhaseMap();
        }
      });
    }

    _getCanvasPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.viewportW = window.innerWidth;
      this.viewportH = window.innerHeight;

      this.canvas.width = Math.floor(this.viewportW * dpr);
      this.canvas.height = Math.floor(this.viewportH * dpr);
      this.canvas.style.width = this.viewportW + "px";
      this.canvas.style.height = this.viewportH + "px";
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      this.scenes.galleon.resize(this.viewportW, this.viewportH);
      this.scenes.engineering.resize(this.viewportW, this.viewportH);
      this.scenes.cabin.resize(this.viewportW, this.viewportH);
      this.scenes.treasure.resize(this.viewportW, this.viewportH);
      this.scenes.mirrors.resize(this.viewportW, this.viewportH);

      // Compute safe padding around top HUD, instruction banner, and bottom bar
      const isNarrow = this.viewportW <= 820;
      const topSafe = isNarrow ? 210 : 165;
      const bottomSafe = isNarrow ? 72 : 68;
      this.abacus.computeLayout(this.viewportW, this.viewportH, topSafe, bottomSafe);
    }

    loadPhase(phaseNumber) {
      const phase = PhaseRegistry.get(phaseNumber);
      if (!phase) return;

      this._clearTimers();
      this.currentPhase = phase;
      this.scene = this.scenes[phase.scene || "galleon"] || this.scenes.galleon;
      this.puzzleIndex = 0;
      this.hintLevel = 0;
      this.hintsUsed = 0;
      this.wrongAttempts = 0;
      this.resetsUsed = 0;
      this.phaseStartMs = performance.now();
      this.isTransitioning = false;
      this.phaseCompleted = false;
      this.abacusTargetOpacity = 1;
      this.abacusOpacity = 1;

      this.abacus.configureColumns(phase.columns);
      this.abacus.locked = false;
      this.scene.resetDoor();

      this.el.phaseTitle.textContent = phase.title;
      this.el.targetLabel.textContent = phase.metricLabel || "TARGET";
      if (this.el.currentLabel) {
        this.el.currentLabel.textContent = phase.mode === "mirrors" ? "BEAM" : "ABACUS";
      }
      this.el.pipLabel.textContent = phase.pipLabel || "LOCK PINS";
      const showSubmit = Boolean(phase.requireSubmit);
      this.el.checkBtn.classList.toggle("hidden", !showSubmit);
      this.el.enterHintKey.classList.toggle("hidden", !showSubmit);
      this.el.enterHintLabel.classList.toggle("hidden", !showSubmit);

      // Rebuild progress pips to match puzzle count (3 for Phase 1, 4 for Phase 2, etc.)
      this.el.progressPips.innerHTML = "";
      phase.puzzles.forEach((p, i) => {
        const pip = document.createElement("span");
        pip.className = "pip" + (i === 0 ? " active" : "");
        pip.dataset.index = String(i);
        pip.title = p.equation ? p.equation.replace("?", p.target) : "Match " + p.target;
        this.el.progressPips.appendChild(pip);
      });

      this.el.instructionBanner.classList.remove("is-fade");
      this.el.matchToast.classList.add("hidden");
      this.el.matchToast.classList.remove("is-error");
      this.el.victoryModal.classList.add("hidden");

      this.resize();
      this._renderProgressBadge();
      this._loadPuzzle(0);
    }

    _loadPuzzle(index) {
      const puzzle = this.currentPhase.puzzles[index];
      if (!puzzle) return;

      this.puzzleIndex = index;
      this.hintLevel = 0;
      this.isTransitioning = false;
      this.abacus.locked = false;
      if (this._isMirrorMode()) {
        this.scenes.mirrors.loadPuzzle(puzzle);
        this.el.targetValue.textContent = puzzle.display || "Mirrors";
        this.el.currentValue.textContent = "AIM";
        this.el.currentCard.classList.remove("is-match", "is-over", "is-wrong");
        this.el.puzzleBadge.textContent = puzzle.badge;
        this.el.instructionText.innerHTML = puzzle.instruction;
        this.el.hintText.classList.add("hidden");
        this.el.hintText.innerHTML = "";
        this.el.progressText.textContent =
          "Puzzle " + (index + 1) + " of " + this.currentPhase.puzzles.length;
        this.el.hintBtn.disabled = false;
        this.el.resetBtn.disabled = false;
        this._updatePips();
        this._announce("Prism puzzle " + (index + 1));
        return;
      }

      this.abacus.setHintTarget(puzzle.target, false);
      const startVal = Number(puzzle.startValue) || 0;
      this.abacus.setValue(startVal, false);
      // Select Units column on puzzle 1, let players freely switch on others
      if (index === 0) {
        this.abacus.selectedColumn = this.abacus.columns.length - 1;
      }

      this.el.targetValue.textContent = puzzle.equation || String(puzzle.target);
      this.el.currentValue.textContent = String(startVal);
      this.el.currentCard.classList.remove("is-match", "is-over", "is-wrong");
      this.el.puzzleBadge.textContent = puzzle.badge;
      this.el.instructionText.innerHTML = puzzle.instruction;
      this.el.hintText.classList.add("hidden");
      this.el.hintText.innerHTML = "";
      this.el.progressText.textContent =
        "Puzzle " + (index + 1) + " of " + this.currentPhase.puzzles.length;
      this.el.checkBtn.disabled = false;
      this.el.hintBtn.disabled = false;
      this.el.resetBtn.disabled = false;

      this._updatePips();
      this._announce("Challenge " + (index + 1) + ": " + (puzzle.equation || "match " + puzzle.target));
    }

    _handleAbacusChange(val) {
      const puzzle = this.currentPhase.puzzles[this.puzzleIndex];
      if (!puzzle || this.isTransitioning || this.phaseCompleted) return;

      this.el.currentValue.textContent = String(val);
      this.el.currentCard.classList.remove("is-wrong");

      // In submit mode (Phase 2 addition), don't reveal match/over before Check is pressed
      if (this.currentPhase.requireSubmit) {
        this.el.currentCard.classList.remove("is-match", "is-over");
        return;
      }

      this.el.currentCard.classList.toggle("is-match", val === puzzle.target);
      this.el.currentCard.classList.toggle("is-over", val > puzzle.target);

      if (this.matchTimer) {
        clearTimeout(this.matchTimer);
        this.matchTimer = null;
      }

      // Brief settle confirmation (240ms) so dragging straight past 5 to 6 doesn't falsely trigger
      if (val === puzzle.target) {
        this.matchTimer = setTimeout(() => {
          if (
            !this.isTransitioning &&
            !this.phaseCompleted &&
            this.abacus.getValue() === puzzle.target
          ) {
            this._onPuzzleSolved(puzzle);
          }
        }, 240);
      }
    }

    checkAnswer() {
      if (!this.currentPhase || !this.currentPhase.requireSubmit) return;
      if (this.isTransitioning || this.phaseCompleted) return;
      const puzzle = this.currentPhase.puzzles[this.puzzleIndex];
      if (!puzzle) return;

      this.sound.ensureContext();
      const val = this.abacus.getValue();

      if (val === puzzle.target) {
        this.el.currentCard.classList.remove("is-wrong");
        this.el.currentCard.classList.add("is-match");
        this._onPuzzleSolved(puzzle);
        return;
      }

      // Incorrect answer feedback
      this.wrongAttempts += 1;
      this.sound.playErrorClunk();
      if (typeof this.scene.triggerErrorShake === "function") {
        this.scene.triggerErrorShake();
      }
      this.el.currentCard.classList.remove("is-wrong");
      // Force reflow so repeat shakes animate reliably
      void this.el.currentCard.offsetWidth;
      this.el.currentCard.classList.add("is-wrong");

      const hintDir =
        val < puzzle.target
          ? "Not quite! " + val + " is too low — add more beads."
          : "Not quite! " + val + " is too high — slide some beads down.";
      this._showToast(hintDir, true);
      this._announce(hintDir);

      if (this.errorToastTimer) clearTimeout(this.errorToastTimer);
      this.errorToastTimer = setTimeout(() => {
        if (!this.isTransitioning && !this.phaseCompleted) {
          this.el.matchToast.classList.add("hidden");
          this.el.matchToast.classList.remove("is-error");
        }
      }, 1700);
    }

    _onPuzzleSolved(puzzle) {
      this.isTransitioning = true;
      this.abacus.locked = true;
      if (this._isMirrorMode()) {
        this.scenes.mirrors.loadPuzzle(puzzle);
        this.el.targetValue.textContent = puzzle.display || "Mirrors";
        this.el.currentValue.textContent = "AIM";
        this.el.currentCard.classList.remove("is-match", "is-over", "is-wrong");
        this.el.puzzleBadge.textContent = puzzle.badge;
        this.el.instructionText.innerHTML = puzzle.instruction;
        this.el.hintText.classList.add("hidden");
        this.el.hintText.innerHTML = "";
        this.el.progressText.textContent =
          "Puzzle " + (index + 1) + " of " + this.currentPhase.puzzles.length;
        this.el.hintBtn.disabled = false;
        this.el.resetBtn.disabled = false;
        this._updatePips();
        this._announce("Prism puzzle " + (index + 1));
        return;
      }

      this.abacus.setHintTarget(puzzle.target, false);
      this.abacus.triggerMatchGlow();
      this.el.checkBtn.disabled = true;
      this.el.hintBtn.disabled = true;
      this.el.resetBtn.disabled = true;

      const solvedCount = this.puzzleIndex + 1;
      this.scene.setLockPinsSolved(solvedCount);
      this.sound.playLockPinEngage(this.puzzleIndex);

      // Spawn celebratory sparkle burst centered on the abacus
      const L = this.abacus.layout;
      this.scene.spawnSparkles(L.x + L.width / 2, L.y + L.height / 2, 26, "#58f5b8");

      this._updatePips(solvedCount);
      this._showToast(puzzle.solvedMessage);
      this._announce(puzzle.solvedMessage);

      const isFinalPuzzle = this.puzzleIndex >= this.currentPhase.puzzles.length - 1;
      if (isFinalPuzzle) {
        this.transitionTimer = setTimeout(() => {
          this.el.matchToast.classList.add("hidden");
          this._completePhase();
        }, 1250);
      } else {
        this.transitionTimer = setTimeout(() => {
          this.el.matchToast.classList.add("hidden");
          this._loadPuzzle(this.puzzleIndex + 1);
        }, 1450);
      }
    }

    _completePhase() {
      this.phaseCompleted = true;
      this.abacusTargetOpacity = 0.08;
      this.el.instructionBanner.classList.add("is-fade");

      this.scene.triggerUnlockSequence();
      this.sound.playDoorOpen();

      const elapsedSec = (performance.now() - this.phaseStartMs) / 1000;
      const stars = this.currentPhase.calculateStars({
        hintsUsed: this.hintsUsed,
        wrongAttempts: this.wrongAttempts,
        resetsUsed: this.resetsUsed,
        timeSec: elapsedSec
      });

      this.saveData = Storage.completePhase(this.currentPhase.number, {
        stars,
        timeSec: elapsedSec,
        hintsUsed: this.hintsUsed
      });
      this._renderProgressBadge();

      // Show victory modal after the heavy wooden doors visibly swing open
      this.victoryTimer = setTimeout(() => {
        this._showVictoryModal(stars, elapsedSec);
      }, 2200);
    }

    _showVictoryModal(stars, elapsedSec) {
      const pNum = this.currentPhase.number;
      const nextNum = pNum + 1;
      const hasNextPlayable = Boolean(PhaseRegistry.get(nextNum));

      const ribbonText =
        pNum === 5
          ? "PRISM HALL ILLUMINATED"
          : pNum === 4
            ? "TREASURE SYMBOLS UNLOCKED"
            : pNum === 3
              ? "CAPTAIN'S TREASURE UNLOCKED"
              : pNum === 2
                ? "MECHANICAL GEARS RESTORED"
                : "TREASURE LOCK OPENED";
      const subtitleText =
        pNum === 5
          ? "Every mirror aligns cleanly and the reflected light ignites the vault seal."
          : pNum === 4
            ? "All four hidden symbols glow and the main treasure chest opens wide."
            : pNum === 3
              ? "The pirate lock falls open and the captain's treasure chest gleams inside."
              : pNum === 2
                ? "All four gears turn in harmony and the engineering door swings open."
                : "The first wooden door swings wide into the sunken galleon.";

      this.el.victoryRibbon.textContent = ribbonText;
      this.el.victoryTitle.textContent = "PHASE " + pNum + " COMPLETED";
      this.el.victorySubtitle.textContent = subtitleText;
      this.el.unlockTitle.textContent = "PHASE " + nextNum + " UNLOCKED";
      this.el.replayPhaseBtn.textContent = "Replay Phase " + pNum;
      this.el.nextPhaseBtn.textContent = "Play Phase " + nextNum;
      this.el.nextPhaseBtn.classList.toggle("hidden", !hasNextPlayable);

      this.el.statSolved.textContent =
        this.currentPhase.puzzles.length + " / " + this.currentPhase.puzzles.length;
      this.el.statHints.textContent = String(this.hintsUsed);
      this.el.statTime.textContent = formatDuration(elapsedSec);

      const starEls = this.el.victoryStars.querySelectorAll(".star");
      starEls.forEach((s) => s.classList.remove("earned"));

      this.el.victoryModal.classList.remove("hidden");

      // Stagger star animations
      starEls.forEach((starEl, i) => {
        if (i < stars) {
          setTimeout(() => {
            starEl.classList.add("earned");
          }, 180 + i * 240);
        }
      });
      this._announce(
        "Phase " + pNum + " completed! " + stars + " out of 3 stars earned. Phase " + nextNum + " unlocked."
      );
    }

    _showToast(message, isError) {
      if (this.errorToastTimer) {
        clearTimeout(this.errorToastTimer);
        this.errorToastTimer = null;
      }
      this.el.matchToastText.textContent = message;
      this.el.matchToast.classList.toggle("is-error", Boolean(isError));
      this.el.matchToast.querySelector(".match-toast-icon").textContent = isError ? "!" : "✦";
      this.el.matchToast.classList.remove("hidden");
    }

    _updatePips(overrideSolvedCount) {
      const solvedCount =
        typeof overrideSolvedCount === "number" ? overrideSolvedCount : this.puzzleIndex;
      const pips = this.el.progressPips.querySelectorAll(".pip");
      pips.forEach((pip, i) => {
        pip.classList.toggle("solved", i < solvedCount);
        pip.classList.toggle("active", i === this.puzzleIndex && i >= solvedCount);
      });
    }

    _renderProgressBadge() {
      const completedCount = Object.keys(this.saveData.completedPhases || {}).length;
      this.el.phaseMapLabel.textContent = Math.max(1, completedCount) + " / " + Storage.TOTAL_PHASES;
    }

    triggerHint() {
      if (this.isTransitioning || this.phaseCompleted) return;
      const puzzle = this.currentPhase.puzzles[this.puzzleIndex];
      if (!puzzle) return;

      this.sound.ensureContext();
      this.sound.playHintChime();

      if (this.hintLevel < puzzle.hints.length) {
        this.hintsUsed += 1;
        this.el.hintText.innerHTML = "💡 " + puzzle.hints[this.hintLevel];
        this.el.hintText.classList.remove("hidden");
        this.hintLevel += 1;
      } else {
        // Re-emphasize visual target zone if player presses Hint again
        this.el.hintText.innerHTML = "💡 " + puzzle.hints[puzzle.hints.length - 1];
        this.el.hintText.classList.remove("hidden");
      }

      // Highlight exact target beads & zone on the canvas abacus, or guide lines on mirrors
      if (this._isMirrorMode()) {
        if (this.hintLevel >= Math.min(2, puzzle.hints.length)) {
          this.scenes.mirrors.setHintVisible(true);
        }
      } else if (this.hintLevel >= Math.min(2, puzzle.hints.length)) {
        this.abacus.setHintTarget(puzzle.target, true);
      }
      this._announce(this.el.hintText.textContent);
    }

    resetCurrentPuzzle() {
      if (this.isTransitioning || this.phaseCompleted) return;
      this.sound.ensureContext();
      if (this._isMirrorMode()) {
        this.scenes.mirrors.resetMirrors();
        this.resetsUsed += 1;
        this.sound.playResetSweep();
        return;
      }
      const puzzle = this.currentPhase && this.currentPhase.puzzles[this.puzzleIndex];
      const startVal = puzzle ? Number(puzzle.startValue) || 0 : 0;
      if (this.abacus.setValue(startVal, true)) {
        this.resetsUsed += 1;
        this.sound.playResetSweep();
      } else {
        this.sound.playColumnSelect();
      }
    }

    restartPhase() {
      this.sound.ensureContext();
      this.sound.playResetSweep();
      this.loadPhase(this.currentPhase ? this.currentPhase.number : 1);
    }

    toggleMute() {
      const nextMuted = !this.sound.muted;
      this.sound.setMuted(nextMuted);
      this.saveData = Storage.setMuted(nextMuted);
      this._updateMuteIcons();
    }

    _updateMuteIcons() {
      this.el.iconSoundOn.classList.toggle("hidden", this.sound.muted);
      this.el.iconSoundOff.classList.toggle("hidden", !this.sound.muted);
    }

    openPhaseMap() {
      this.saveData = Storage.load();
      const phases = PhaseRegistry.list();
      const completedKeys = Object.keys(this.saveData.completedPhases || {});
      const totalStars = completedKeys.reduce((acc, k) => {
        return acc + (this.saveData.completedPhases[k].stars || 0);
      }, 0);

      this.el.phaseSummaryBar.innerHTML =
        "<span>Unlocked: <strong>" +
        this.saveData.unlockedPhase +
        " / " +
        Storage.TOTAL_PHASES +
        "</strong></span>" +
        "<span>Completed: <strong>" +
        completedKeys.length +
        "</strong></span>" +
        "<span>Stars: <strong>" +
        totalStars +
        " / " +
        Storage.TOTAL_PHASES * 3 +
        "</strong></span>";

      this.el.phaseGrid.innerHTML = "";
      this.el.phaseDetailBox.classList.add("hidden");

      phases.forEach((p) => {
        const status = Storage.getPhaseStatus(p.number, this.saveData);
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = "phase-tile";
        if (status.completed) tile.classList.add("is-completed");
        else if (status.unlocked) tile.classList.add("is-unlocked");
        if (this.currentPhase && p.number === this.currentPhase.number) {
          tile.classList.add("is-current");
        }

        const starsMarkup = status.completed
          ? "★".repeat(status.stars) + "☆".repeat(3 - status.stars)
          : status.unlocked
            ? "UNLOCKED"
            : "🔒";

        tile.innerHTML =
          '<span class="phase-tile-num">' +
          p.number +
          "</span>" +
          '<span class="phase-tile-name">' +
          p.title +
          "</span>" +
          '<span class="' +
          (status.completed ? "phase-tile-stars" : "phase-tile-lock") +
          '">' +
          starsMarkup +
          "</span>";

        tile.addEventListener("click", () => this._selectPhaseTile(p, status));
        this.el.phaseGrid.appendChild(tile);
      });

      this.el.phaseMapModal.classList.remove("hidden");
    }

    _selectPhaseTile(phaseMeta, status) {
      this.el.phaseDetailBox.classList.remove("hidden");
      let actionHtml = "";
      if (phaseMeta.playable && status.unlocked) {
        actionHtml =
          '<button id="playSelectedPhaseBtn" class="btn btn-gold" type="button">Play</button>';
      } else if (status.unlocked && !phaseMeta.playable) {
        actionHtml = '<span class="btn-chip">Unlocked · Ready for Build</span>';
      } else {
        actionHtml = '<span class="phase-tile-lock">Locked</span>';
      }

      this.el.phaseDetailBox.innerHTML =
        "<div><strong>Phase " +
        phaseMeta.number +
        " — " +
        phaseMeta.title +
        "</strong><br>" +
        phaseMeta.summary +
        " <span style='opacity:0.75'>(" +
        phaseMeta.columns +
        " columns · " +
        phaseMeta.zone +
        ")</span></div>" +
        actionHtml;

      const playBtn = document.getElementById("playSelectedPhaseBtn");
      if (playBtn) {
        playBtn.addEventListener("click", () => {
          this.closePhaseMap();
          this.loadPhase(phaseMeta.number);
        });
      }
    }

    closePhaseMap() {
      this.el.phaseMapModal.classList.add("hidden");
    }

    _clearTimers() {
      if (this.matchTimer) clearTimeout(this.matchTimer);
      if (this.transitionTimer) clearTimeout(this.transitionTimer);
      if (this.victoryTimer) clearTimeout(this.victoryTimer);
      if (this.errorToastTimer) clearTimeout(this.errorToastTimer);
      this.matchTimer = null;
      this.transitionTimer = null;
      this.victoryTimer = null;
      this.errorToastTimer = null;
    }

    _loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      this.scene.update(dt);
      this.abacus.update(dt);

      // Smooth fade of abacus when door opens
      this.abacusOpacity += (this.abacusTargetOpacity - this.abacusOpacity) * (1 - Math.exp(-5 * dt));

      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.viewportW, this.viewportH);

      // Background scene (or full Mirror Hall in mirror mode)
      this.scene.renderBackground(ctx);

      // Interactive wooden abacus (only in abacus phases)
      if (!this._isMirrorMode()) {
        ctx.save();
        ctx.globalAlpha = this.abacusOpacity;
        this.abacus.render(ctx, this.scene.time);
        ctx.restore();
      }

      // Foreground glow, sparkles, vignette
      this.scene.renderForeground(ctx);

      requestAnimationFrame((t) => this._loop(t));
    }
  }

  window.addEventListener("DOMContentLoaded", function () {
    window.GalleonAbacus.instance = new GameEngine();
  });
})();
