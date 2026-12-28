(function () {
  "use strict";

  const DEFAULT_COLUMNS = [
    { key: "tens", label: "TENS", shortLabel: "10s", placeValue: 10, maxBeads: 9, accent: "#e8a54b" },
    { key: "units", label: "UNITS", shortLabel: "1s", placeValue: 1, maxBeads: 9, accent: "#56cfe1" }
  ];

  /**
   * Reusable multi-column wooden abacus engine.
   * Supports any number of columns (2 for Phase 1, 3+ for future phases)
   * with vertical bead dragging, touch support, click-to-toggle, and keyboard navigation.
   */
  class Abacus {
    constructor(options) {
      const opts = options || {};
      this.columns = (opts.columns || DEFAULT_COLUMNS).map(function (col) {
        return {
          ...col,
          count: 0,
          targetCount: null, // Optional visual hint highlight
          beadPositions: Array(col.maxBeads).fill(0) // Animated Y positions in [0..1]
        };
      });

      this.selectedColumn = this.columns.length - 1; // Default to Units
      this.hintActive = false;
      this.locked = false;
      this.matchGlow = 0; // 0..1 celebratory glow when solved
      this.pulsePhase = 0;

      // Drag state
      this.drag = null; // { colIndex, beadIndex, startY, startCount, currentDeltaY, moved }

      // Computed layout metrics (updated in computeLayout)
      this.layout = {
        x: 0,
        y: 0,
        width: 300,
        height: 420,
        innerX: 0,
        innerY: 0,
        innerW: 0,
        innerH: 0,
        beadW: 66,
        beadH: 26,
        beadGap: 3,
        rodTop: 0,
        rodBottom: 0,
        travel: 120,
        colX: []
      };

      this.onChange = typeof opts.onChange === "function" ? opts.onChange : function () {};
      this.onBeadMove = typeof opts.onBeadMove === "function" ? opts.onBeadMove : function () {};
    }

    configureColumns(columnDefs) {
      this.columns = columnDefs.map(function (col) {
        return {
          ...col,
          count: 0,
          targetCount: null,
          beadPositions: Array(col.maxBeads).fill(0)
        };
      });
      this.selectedColumn = this.columns.length - 1;
      this.drag = null;
      this.hintActive = false;
    }

    getValue() {
      let total = 0;
      for (let i = 0; i < this.columns.length; i++) {
        total += this.columns[i].count * this.columns[i].placeValue;
      }
      return total;
    }

    getColumnCounts() {
      return this.columns.map(function (c) {
        return c.count;
      });
    }

    setHintTarget(targetNumber, active) {
      this.hintActive = Boolean(active);
      let remaining = Math.max(0, Math.round(targetNumber));
      for (let i = 0; i < this.columns.length; i++) {
        const col = this.columns[i];
        const digit = Math.min(col.maxBeads, Math.floor(remaining / col.placeValue));
        col.targetCount = this.hintActive ? digit : null;
        remaining -= digit * col.placeValue;
      }
    }

    reset(emitEvent) {
      let changed = false;
      for (let i = 0; i < this.columns.length; i++) {
        if (this.columns[i].count !== 0) {
          this.columns[i].count = 0;
          changed = true;
        }
      }
      this.drag = null;
      if (emitEvent !== false && changed) {
        this.onChange(this.getValue(), this.getColumnCounts());
      }
      return changed;
    }

    setValue(value, emitEvent) {
      let remaining = Math.max(0, Math.round(Number(value) || 0));
      let changed = false;
      for (let i = 0; i < this.columns.length; i++) {
        const col = this.columns[i];
        const digit = Math.min(col.maxBeads, Math.floor(remaining / col.placeValue));
        if (col.count !== digit) {
          col.count = digit;
          changed = true;
        }
        remaining -= digit * col.placeValue;
      }
      this.drag = null;
      if (emitEvent !== false && changed) {
        this.onChange(this.getValue(), this.getColumnCounts());
      }
      return changed;
    }

    setColumnCount(colIndex, newCount, silent) {
      if (this.locked) return false;
      const col = this.columns[colIndex];
      if (!col) return false;
      const clamped = Math.max(0, Math.min(col.maxBeads, Math.round(newCount)));
      if (clamped === col.count) return false;
      col.count = clamped;
      if (!silent) {
        const pitch = 0.88 + (this.columns.length - 1 - colIndex) * -0.16 + clamped * 0.025;
        this.onBeadMove(colIndex, clamped, pitch);
        this.onChange(this.getValue(), this.getColumnCounts());
      }
      return true;
    }

    stepSelectedColumn(delta) {
      if (this.locked) return false;
      const col = this.columns[this.selectedColumn];
      if (!col) return false;
      return this.setColumnCount(this.selectedColumn, col.count + delta);
    }

    moveSelection(delta) {
      const next = Math.max(0, Math.min(this.columns.length - 1, this.selectedColumn + delta));
      if (next !== this.selectedColumn) {
        this.selectedColumn = next;
        return true;
      }
      return false;
    }

    computeLayout(viewportW, viewportH, topSafe, bottomSafe) {
      const availW = Math.max(240, viewportW - 44);
      const availH = Math.max(260, viewportH - topSafe - bottomSafe);

      const numCols = this.columns.length;
      const maxWidth = numCols >= 3 ? 620 : 520;
      const idealWidth = Math.min(availW * 0.92, 175 * numCols + 70, maxWidth);
      const height = Math.min(availH * 0.94, 470, Math.max(300, availH - 12));
      const width = Math.max(Math.min(250, availW), idealWidth);

      const x = (viewportW - width) / 2;
      const y = topSafe + (availH - height) / 2;

      const framePadX = Math.max(20, width * 0.075);
      const headerZone = 54;
      const footerZone = 48;

      const innerX = x + framePadX;
      const innerY = y + headerZone;
      const innerW = width - framePadX * 2;
      const innerH = height - headerZone - footerZone;

      const maxBeads = 9;
      // Total height inside inner area = 9 beads + 8 gaps + travel space between active & resting groups
      const travelRatio = 0.27;
      const travel = Math.max(54, innerH * travelRatio);
      const stackSpace = innerH - travel;
      const beadGap = Math.max(2, Math.min(4, stackSpace * 0.014));
      const beadH = Math.max(15, Math.min(28, (stackSpace - beadGap * (maxBeads - 1)) / maxBeads));
      const colSpan = innerW / numCols;
      const beadW = Math.max(50, Math.min(92, colSpan * 0.62));

      const rodTop = innerY + 4;
      const rodBottom = innerY + innerH - 4;

      const colX = [];
      for (let i = 0; i < numCols; i++) {
        colX.push(innerX + colSpan * (i + 0.5));
      }

      this.layout = {
        x,
        y,
        width,
        height,
        innerX,
        innerY,
        innerW,
        innerH,
        framePadX,
        headerZone,
        footerZone,
        beadW,
        beadH,
        beadGap,
        rodTop,
        rodBottom,
        travel,
        colSpan,
        colX
      };
    }

    /**
     * Returns the Y center of bead `beadIndex` (0 = topmost bead, maxBeads-1 = bottommost).
     * Active beads (index < count) sit stacked against the top bar.
     * Resting beads (index >= count) sit stacked against the bottom bar.
     */
    getRestBeadY(beadIndex, activeCount) {
      const L = this.layout;
      const pitch = L.beadH + L.beadGap;
      if (beadIndex < activeCount) {
        return L.innerY + L.beadH / 2 + 6 + beadIndex * pitch;
      }
      const fromBottom = 8 - beadIndex; // maxBeads is 9
      return L.innerY + L.innerH - L.beadH / 2 - 6 - fromBottom * pitch;
    }

    getCountDividerY() {
      const L = this.layout;
      // Subtle brass zone divider just inside the top header area
      return L.innerY + 2;
    }

    hitTestBead(px, py) {
      const L = this.layout;
      const padX = 18;
      const padY = 5;
      for (let c = 0; c < this.columns.length; c++) {
        const cx = L.colX[c];
        const col = this.columns[c];
        for (let b = 0; b < col.maxBeads; b++) {
          const by = col.beadPositions[b];
          if (
            Math.abs(px - cx) <= L.beadW / 2 + padX &&
            Math.abs(py - by) <= L.beadH / 2 + padY
          ) {
            return { colIndex: c, beadIndex: b };
          }
        }
      }
      return null;
    }

    hitTestColumn(px, py) {
      const L = this.layout;
      if (py < L.y || py > L.y + L.height) return -1;
      for (let c = 0; c < this.columns.length; c++) {
        if (Math.abs(px - L.colX[c]) <= L.colSpan / 2) {
          return c;
        }
      }
      return -1;
    }

    handlePointerDown(px, py) {
      if (this.locked) return false;
      const hit = this.hitTestBead(px, py);
      if (hit) {
        this.selectedColumn = hit.colIndex;
        const col = this.columns[hit.colIndex];
        this.drag = {
          colIndex: hit.colIndex,
          beadIndex: hit.beadIndex,
          startY: py,
          lastY: py,
          startCount: col.count,
          moved: false,
          deltaY: 0,
          isActiveAtStart: hit.beadIndex < col.count
        };
        return true;
      }

      const colHit = this.hitTestColumn(px, py);
      if (colHit !== -1) {
        this.selectedColumn = colHit;
        return true;
      }
      return false;
    }

    handlePointerMove(px, py) {
      if (!this.drag || this.locked) return false;
      const d = this.drag;
      d.deltaY = py - d.startY;
      d.lastY = py;
      if (Math.abs(d.deltaY) > 6) {
        d.moved = true;
      }

      const col = this.columns[d.colIndex];
      const L = this.layout;
      const threshold = L.travel * 0.42;

      if (!d.isActiveAtStart && d.deltaY < -threshold) {
        // Dragging a resting bead UP activates this bead and every bead above it
        const desiredCount = d.beadIndex + 1;
        if (desiredCount > col.count) {
          this.setColumnCount(d.colIndex, desiredCount);
          d.startCount = col.count;
          d.isActiveAtStart = true;
          d.startY = py;
          d.deltaY = 0;
        }
      } else if (d.isActiveAtStart && d.deltaY > threshold) {
        // Dragging an active bead DOWN deactivates this bead and every bead below it
        const desiredCount = d.beadIndex;
        if (desiredCount < col.count) {
          this.setColumnCount(d.colIndex, desiredCount);
          d.startCount = col.count;
          d.isActiveAtStart = false;
          d.startY = py;
          d.deltaY = 0;
        }
      }
      return true;
    }

    handlePointerUp() {
      if (!this.drag) return false;
      const d = this.drag;
      const col = this.columns[d.colIndex];

      // Tap / click fallback: clicking a resting bead moves it (and beads above) UP;
      // clicking an active bead moves it (and beads below) DOWN.
      if (!d.moved && !this.locked) {
        if (d.beadIndex >= col.count) {
          this.setColumnCount(d.colIndex, d.beadIndex + 1);
        } else {
          this.setColumnCount(d.colIndex, d.beadIndex);
        }
      }

      this.drag = null;
      return true;
    }

    update(dt) {
      this.pulsePhase += dt * 3.1;
      const lerpFactor = 1 - Math.exp(-18 * dt);

      for (let c = 0; c < this.columns.length; c++) {
        const col = this.columns[c];
        for (let b = 0; b < col.maxBeads; b++) {
          let targetY = this.getRestBeadY(b, col.count);

          // Live drag offset for physical feedback while dragging
          if (this.drag && this.drag.colIndex === c) {
            const d = this.drag;
            const maxDrag = this.layout.travel * 0.62;
            const clampedDelta = Math.max(-maxDrag, Math.min(maxDrag, d.deltaY));
            if (!d.isActiveAtStart && clampedDelta < 0 && b >= col.count && b <= d.beadIndex) {
              targetY += clampedDelta;
            } else if (d.isActiveAtStart && clampedDelta > 0 && b < col.count && b >= d.beadIndex) {
              targetY += clampedDelta;
            }
          }

          if (col.beadPositions[b] === 0) {
            col.beadPositions[b] = targetY;
          } else {
            col.beadPositions[b] += (targetY - col.beadPositions[b]) * lerpFactor;
          }
        }
      }

      if (this.matchGlow > 0) {
        this.matchGlow = Math.max(0, this.matchGlow - dt * 0.9);
      }
    }

    triggerMatchGlow() {
      this.matchGlow = 1;
    }

    render(ctx, timeSec) {
      const L = this.layout;
      ctx.save();

      // Drop shadow behind frame
      ctx.shadowColor = "rgba(0, 0, 0, 0.62)";
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 16;

      // Outer wooden frame body
      const frameGrad = ctx.createLinearGradient(L.x, L.y, L.x + L.width, L.y + L.height);
      frameGrad.addColorStop(0, "#5c361a");
      frameGrad.addColorStop(0.5, "#3e2210");
      frameGrad.addColorStop(1, "#2a160a");
      this._roundRect(ctx, L.x, L.y, L.width, L.height, 20);
      ctx.fillStyle = frameGrad;
      ctx.fill();

      // Reset shadow for inner details
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Match celebration glow border
      if (this.matchGlow > 0) {
        this._roundRect(ctx, L.x - 3, L.y - 3, L.width + 6, L.height + 6, 22);
        ctx.strokeStyle = "rgba(59, 232, 160, " + (0.35 + this.matchGlow * 0.65).toFixed(3) + ")";
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // Inner recessed backing panel (translucent dark oak + sea glass tint)
      const recessGrad = ctx.createLinearGradient(0, L.innerY, 0, L.innerY + L.innerH);
      recessGrad.addColorStop(0, "rgba(10, 26, 36, 0.92)");
      recessGrad.addColorStop(0.5, "rgba(14, 34, 44, 0.88)");
      recessGrad.addColorStop(1, "rgba(8, 20, 28, 0.94)");
      this._roundRect(ctx, L.innerX, L.innerY, L.innerW, L.innerH, 12);
      ctx.fillStyle = recessGrad;
      ctx.fill();
      ctx.strokeStyle = "rgba(244, 200, 100, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Brass corner brackets
      this._drawCornerBrackets(ctx, L);

      // Column top labels, active-zone highlights, brass rods, beads, and bottom counts
      for (let c = 0; c < this.columns.length; c++) {
        const col = this.columns[c];
        const cx = L.colX[c];
        const isSelected = c === this.selectedColumn && !this.locked;

        // Column focus halo
        if (isSelected) {
          const haloGrad = ctx.createLinearGradient(0, L.innerY, 0, L.innerY + L.innerH);
          haloGrad.addColorStop(0, "rgba(244, 200, 100, 0.08)");
          haloGrad.addColorStop(0.5, "rgba(244, 200, 100, 0.03)");
          haloGrad.addColorStop(1, "rgba(244, 200, 100, 0.07)");
          this._roundRect(
            ctx,
            cx - L.colSpan * 0.44,
            L.innerY + 2,
            L.colSpan * 0.88,
            L.innerH - 4,
            10
          );
          ctx.fillStyle = haloGrad;
          ctx.fill();
          ctx.strokeStyle = "rgba(244, 200, 100, 0.24)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Column header plaque (TENS / UNITS)
        const plaqueW = Math.min(L.colSpan * 0.78, 122);
        const plaqueH = 34;
        const plaqueY = L.y + 12;
        this._roundRect(ctx, cx - plaqueW / 2, plaqueY, plaqueW, plaqueH, 8);
        ctx.fillStyle = isSelected ? "rgba(86, 56, 20, 0.95)" : "rgba(28, 19, 12, 0.88)";
        ctx.fill();
        ctx.strokeStyle = isSelected ? "#f4c864" : "rgba(244, 200, 100, 0.36)";
        ctx.lineWidth = isSelected ? 1.8 : 1;
        ctx.stroke();

        ctx.font = "700 13px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = isSelected ? "#ffe7a0" : "#f0d8a8";
        ctx.fillText(col.label, cx, plaqueY + 12);

        ctx.font = "600 9.5px 'Segoe UI', system-ui, sans-serif";
        ctx.fillStyle = col.accent;
        ctx.fillText("× " + col.placeValue, cx, plaqueY + 25);

        // Subtle "COUNT UP" band at top of column
        const countBandH = col.count > 0 ? Math.max(0, col.count * (L.beadH + L.beadGap) + 10) : 0;
        if (countBandH > 0) {
          this._roundRect(
            ctx,
            cx - L.beadW * 0.62,
            L.innerY + 3,
            L.beadW * 1.24,
            Math.min(countBandH, L.innerH - 8),
            8
          );
          ctx.fillStyle = "rgba(59, 232, 160, 0.08)";
          ctx.fill();
        }

        // Hint zone outline if hint is active
        if (this.hintActive && col.targetCount !== null) {
          const pulse = 0.55 + Math.sin(timeSec * 4.5) * 0.35;
          if (col.targetCount > 0) {
            const targetH = col.targetCount * (L.beadH + L.beadGap) + 8;
            ctx.save();
            ctx.setLineDash([6, 4]);
            this._roundRect(
              ctx,
              cx - L.beadW * 0.62,
              L.innerY + 4,
              L.beadW * 1.24,
              targetH,
              9
            );
            ctx.strokeStyle = "rgba(255, 224, 120, " + pulse.toFixed(3) + ")";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
          }
          // Hint target number pill
          ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
          ctx.fillStyle = "rgba(255, 226, 125, " + (0.75 + Math.sin(timeSec * 4) * 0.25).toFixed(3) + ")";
          ctx.textAlign = "center";
          ctx.fillText("Aim: " + col.targetCount, cx, L.innerY + L.innerH - 12);
        }

        // Vertical brass rod
        const rodW = 9;
        const rodGrad = ctx.createLinearGradient(cx - rodW / 2, 0, cx + rodW / 2, 0);
        rodGrad.addColorStop(0, "#664616");
        rodGrad.addColorStop(0.35, "#f0c869");
        rodGrad.addColorStop(0.65, "#ffe69e");
        rodGrad.addColorStop(1, "#5c3d12");
        ctx.fillStyle = rodGrad;
        ctx.fillRect(cx - rodW / 2, L.rodTop, rodW, L.rodBottom - L.rodTop);

        // Rod caps
        ctx.fillStyle = "#c89132";
        ctx.fillRect(cx - 10, L.innerY - 2, 20, 5);
        ctx.fillRect(cx - 10, L.innerY + L.innerH - 3, 20, 5);

        // Beads
        for (let b = 0; b < col.maxBeads; b++) {
          const isActive = b < col.count;
          const by = col.beadPositions[b];
          const isDragging =
            this.drag &&
            this.drag.colIndex === c &&
            ((!this.drag.isActiveAtStart && b >= col.count && b <= this.drag.beadIndex) ||
              (this.drag.isActiveAtStart && b < col.count && b >= this.drag.beadIndex));
          const isHintBead =
            this.hintActive &&
            col.targetCount !== null &&
            col.count < col.targetCount &&
            b >= col.count &&
            b < col.targetCount;

          this._drawBead(ctx, cx, by, L.beadW, L.beadH, isActive, isDragging, isHintBead, col.accent, timeSec);
        }

        // Subtle "UP" arrow cue when column is empty and unselected hint not yet solved
        if (col.count === 0 && !this.locked && this.hintActive && col.targetCount > 0) {
          const bob = Math.sin(timeSec * 4) * 4;
          ctx.save();
          ctx.strokeStyle = "rgba(255, 224, 125, 0.85)";
          ctx.lineWidth = 2.5;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          const ay = L.innerY + 56 + bob;
          ctx.beginPath();
          ctx.moveTo(cx - 9, ay + 6);
          ctx.lineTo(cx, ay - 4);
          ctx.lineTo(cx + 9, ay + 6);
          ctx.stroke();
          ctx.restore();
        }

        // Footer value badge for this column
        const footerY = L.innerY + L.innerH + 24;
        const val = col.count * col.placeValue;
        ctx.font = "700 16px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = col.count > 0 ? "#f7e09c" : "rgba(210, 194, 160, 0.55)";
        ctx.fillText(col.count + "  →  " + val, cx, footerY);
      }

      // Outer brass frame trim
      this._roundRect(ctx, L.x + 1.5, L.y + 1.5, L.width - 3, L.height - 3, 19);
      ctx.strokeStyle = "rgba(244, 200, 100, 0.42)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    }

    _drawBead(ctx, cx, cy, w, h, isActive, isDragging, isHintBead, accent, timeSec) {
      const r = h * 0.48;
      ctx.save();

      // Bead shadow
      ctx.shadowColor = isActive ? "rgba(0, 0, 0, 0.48)" : "rgba(0, 0, 0, 0.36)";
      ctx.shadowBlur = isDragging ? 14 : 6;
      ctx.shadowOffsetY = isDragging ? 6 : 3;

      // Turned wooden bead body gradient
      const grad = ctx.createLinearGradient(cx, cy - h / 2, cx, cy + h / 2);
      if (isActive) {
        grad.addColorStop(0, "#ffe49e");
        grad.addColorStop(0.28, "#d6943c");
        grad.addColorStop(0.75, "#9c5b1b");
        grad.addColorStop(1, "#5c3009");
      } else {
        grad.addColorStop(0, "#a87043");
        grad.addColorStop(0.32, "#784926");
        grad.addColorStop(0.78, "#4c2b14");
        grad.addColorStop(1, "#2f190a");
      }

      // Capsule / abacus barrel bead shape
      this._roundRect(ctx, cx - w / 2, cy - h / 2, w, h, r);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Specular highlight along top ridge
      const specGrad = ctx.createLinearGradient(cx - w * 0.35, cy - h * 0.35, cx + w * 0.35, cy - h * 0.35);
      specGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
      specGrad.addColorStop(0.5, isActive ? "rgba(255, 250, 224, 0.58)" : "rgba(255, 232, 196, 0.25)");
      specGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = specGrad;
      this._roundRect(ctx, cx - w * 0.36, cy - h * 0.36, w * 0.72, h * 0.22, r * 0.5);
      ctx.fill();

      // Center brass band around bead
      ctx.fillStyle = isActive ? "rgba(255, 238, 178, 0.55)" : "rgba(244, 200, 100, 0.16)";
      ctx.fillRect(cx - w * 0.42, cy - 1, w * 0.84, 2);

      // Edge rim / hint highlight
      this._roundRect(ctx, cx - w / 2, cy - h / 2, w, h, r);
      if (isDragging) {
        ctx.strokeStyle = "#fff2c2";
        ctx.lineWidth = 2;
      } else if (isHintBead) {
        const glow = 0.55 + Math.sin(timeSec * 5) * 0.4;
        ctx.strokeStyle = "rgba(255, 224, 120, " + glow.toFixed(3) + ")";
        ctx.lineWidth = 2.2;
      } else if (isActive) {
        ctx.strokeStyle = accent || "#f4c864";
        ctx.lineWidth = 1.4;
      } else {
        ctx.strokeStyle = "rgba(24, 12, 4, 0.75)";
        ctx.lineWidth = 1;
      }
      ctx.stroke();

      ctx.restore();
    }

    _drawCornerBrackets(ctx, L) {
      const s = 16;
      const corners = [
        [L.x + 8, L.y + 8],
        [L.x + L.width - 8, L.y + 8],
        [L.x + 8, L.y + L.height - 8],
        [L.x + L.width - 8, L.y + L.height - 8]
      ];
      ctx.save();
      for (let i = 0; i < corners.length; i++) {
        const cx = corners[i][0];
        const cy = corners[i][1];
        const grad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 6);
        grad.addColorStop(0, "#ffe8a3");
        grad.addColorStop(1, "#7a5116");
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.5)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      // Subtle top & bottom brass rails
      ctx.fillStyle = "rgba(200, 145, 50, 0.25)";
      ctx.fillRect(L.x + s, L.y + 5, L.width - s * 2, 2);
      ctx.fillRect(L.x + s, L.y + L.height - 7, L.width - s * 2, 2);
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }
  }

  window.GalleonAbacus = window.GalleonAbacus || {};
  window.GalleonAbacus.Abacus = Abacus;
})();
