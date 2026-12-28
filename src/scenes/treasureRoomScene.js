(function () {
  "use strict";

  /**
   * Mysterious Pirate Treasure Room inside the sunken galleon:
   * - Stone & timber vault with glowing emerald/gold atmosphere and side locked chests
   * - Four carved numerical clue plaques hidden around the room walls
   * - Four treasure symbols (Anchor, Compass, Trident, Crown) revealed on each solved puzzle
   * - Grand centerpiece treasure chest that opens when all four symbols glow
   */
  class TreasureRoomScene {
    constructor() {
      this.width = 1280;
      this.height = 720;
      this.time = 0;

      this.lockPinsSolved = 0;
      this.totalPins = 4;
      this.chestOpenProgress = 0;
      this.targetChestOpen = 0;
      this.lightBurst = 0;
      this.shakeTime = 0;
      this.symbolPulse = [0, 0, 0, 0];

      this.clues = ["25 + 14", "48 − 16", "67 + 25", "125 − 43"];
      this.motes = [];
      this.sparkles = [];
      this._initParticles();
    }

    _initParticles() {
      this.motes = [];
      for (let i = 0; i < 48; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.9 + Math.random() * 2,
          vx: (Math.random() - 0.5) * 0.012,
          vy: -0.008 + Math.random() * 0.01,
          alpha: 0.14 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
          gold: i % 3 === 0
        });
      }
    }

    resize(w, h) {
      this.width = w;
      this.height = h;
    }

    setLockPinsSolved(count) {
      const prev = this.lockPinsSolved;
      this.lockPinsSolved = Math.max(0, Math.min(this.totalPins, count));
      if (this.lockPinsSolved > prev) {
        this.symbolPulse[this.lockPinsSolved - 1] = 1;
      }
    }

    triggerErrorShake() {
      this.shakeTime = 0.36;
    }

    triggerUnlockSequence() {
      this.lockPinsSolved = this.totalPins;
      this.targetChestOpen = 1;
      this.lightBurst = 1;
      this.spawnSparkles(this.width * 0.5, this.height * 0.56, 60, "#ffe07d");
    }

    resetDoor() {
      this.lockPinsSolved = 0;
      this.chestOpenProgress = 0;
      this.targetChestOpen = 0;
      this.lightBurst = 0;
      this.shakeTime = 0;
      this.symbolPulse = [0, 0, 0, 0];
    }

    spawnSparkles(cx, cy, count, color) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 55 + Math.random() * 230;
        this.sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          life: 0.75 + Math.random() * 0.85,
          maxLife: 1.6,
          size: 2 + Math.random() * 4.2,
          color: color || "#ffe388"
        });
      }
    }

    update(dt) {
      this.time += dt;

      for (let i = 0; i < 4; i++) {
        if (this.symbolPulse[i] > 0) {
          this.symbolPulse[i] = Math.max(0, this.symbolPulse[i] - dt * 1.4);
        }
      }

      if (this.targetChestOpen > 0) {
        this.chestOpenProgress = Math.min(1, this.chestOpenProgress + dt * 0.58);
      }

      if (this.lightBurst > 0) {
        this.lightBurst = Math.max(0, this.lightBurst - dt * 0.38);
      }

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }

      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < -0.02) m.x = 1.02;
        if (m.x > 1.02) m.x = -0.02;
        if (m.y < -0.02) m.y = 1.02;
        if (m.y > 1.02) m.y = -0.02;
      }

      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= Math.exp(-2 * dt);
        s.vy += 42 * dt;
        s.life -= dt;
        if (s.life <= 0) {
          this.sparkles.splice(i, 1);
        }
      }
    }

    renderBackground(ctx) {
      const W = this.width;
      const H = this.height;
      const horizonY = H * 0.72;

      ctx.save();
      if (this.shakeTime > 0) {
        const amt = (this.shakeTime / 0.36) * 7;
        ctx.translate(Math.sin(this.time * 58) * amt, Math.cos(this.time * 49) * amt * 0.45);
      }

      // 1. Deep mysterious emerald-gold vault backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#0b1a22");
      bg.addColorStop(0.38, "#122126");
      bg.addColorStop(0.72, "#191512");
      bg.addColorStop(1, "#0b0806");
      ctx.fillStyle = bg;
      ctx.fillRect(-10, -10, W + 20, H + 20);

      // 2. Vaulted stone archway & masonry texture
      this._drawVaultArches(ctx, W, horizonY);

      // 3. Four hidden numerical clue carvings on the vault walls
      this._drawHiddenClues(ctx, W, horizonY);

      // 4. Four glowing Treasure Symbol medallions above the main chest
      this._drawSymbolMedallions(ctx, W, horizonY);

      // 5. Stone & gold-dusted floor
      this._drawVaultFloor(ctx, W, H, horizonY);

      // 6. Side locked treasure chests & gold coin mounds
      this._drawSideChests(ctx, W, horizonY);

      // 7. Centerpiece Main Treasure Chest
      this._drawMainChest(ctx, W, horizonY);

      // 8. Drifting mystical motes
      this._drawMotes(ctx, W, H, 0.65);

      ctx.restore();
    }

    renderForeground(ctx) {
      const W = this.width;
      const H = this.height;

      this._drawMotes(ctx, W, H, 0.22);

      if (this.lightBurst > 0) {
        const g = ctx.createRadialGradient(
          W * 0.5,
          H * 0.54,
          14,
          W * 0.5,
          H * 0.54,
          Math.max(W, H) * 0.62
        );
        g.addColorStop(0, "rgba(255, 224, 128, " + (this.lightBurst * 0.44).toFixed(3) + ")");
        g.addColorStop(0.45, "rgba(59, 232, 160, " + (this.lightBurst * 0.16).toFixed(3) + ")");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      for (let i = 0; i < this.sparkles.length; i++) {
        const s = this.sparkles[i];
        const alpha = Math.max(0, Math.min(1, s.life / s.maxLife));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Vignette (subtly tinted red if shaking on wrong answer)
      const vig = ctx.createRadialGradient(
        W * 0.5,
        H * 0.46,
        Math.min(W, H) * 0.28,
        W * 0.5,
        H * 0.5,
        Math.max(W, H) * 0.72
      );
      vig.addColorStop(0, "rgba(0,0,0,0)");
      if (this.shakeTime > 0) {
        vig.addColorStop(1, "rgba(120, 24, 18, 0.52)");
      } else {
        vig.addColorStop(1, "rgba(4, 10, 12, 0.56)");
      }
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    _drawVaultArches(ctx, W, horizonY) {
      ctx.save();
      // Subtle vertical stone pillars
      const positions = [0.08, 0.24, 0.76, 0.92];
      positions.forEach((fx) => {
        const px = W * fx;
        const pw = Math.min(34, W * 0.03);
        const pg = ctx.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0);
        pg.addColorStop(0, "#10181c");
        pg.addColorStop(0.5, "#2a3538");
        pg.addColorStop(1, "#0d1418");
        ctx.fillStyle = pg;
        ctx.fillRect(px - pw / 2, 0, pw, horizonY);
      });

      // Central atmospheric golden halo behind the vault
      const halo = ctx.createRadialGradient(
        W * 0.5,
        horizonY * 0.52,
        24,
        W * 0.5,
        horizonY * 0.52,
        Math.min(W, horizonY) * 0.72
      );
      halo.addColorStop(0, "rgba(244, 198, 92, 0.14)");
      halo.addColorStop(0.5, "rgba(59, 232, 160, 0.06)");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, horizonY);
      ctx.restore();
    }

    _drawHiddenClues(ctx, W, horizonY) {
      if (W < 780) return;

      const spots = [
        { x: W * 0.14, y: horizonY * 0.34, rot: -0.05 },
        { x: W * 0.14, y: horizonY * 0.58, rot: 0.04 },
        { x: W * 0.86, y: horizonY * 0.34, rot: 0.05 },
        { x: W * 0.86, y: horizonY * 0.58, rot: -0.04 }
      ];

      ctx.save();
      for (let i = 0; i < 4; i++) {
        const s = spots[i];
        const solved = i < this.lockPinsSolved;
        const active = i === this.lockPinsSolved;
        const shimmer = active ? 0.55 + Math.sin(this.time * 3) * 0.25 : solved ? 0.85 : 0.22;

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);

        // Carved stone plaque
        ctx.fillStyle = "rgba(18, 28, 32, 0.72)";
        ctx.fillRect(-48, -18, 96, 36);
        ctx.strokeStyle = solved
          ? "rgba(59, 232, 160, 0.7)"
          : active
            ? "rgba(244, 200, 100, " + shimmer.toFixed(3) + ")"
            : "rgba(244, 200, 100, 0.16)";
        ctx.lineWidth = active || solved ? 1.8 : 1;
        ctx.strokeRect(-48, -18, 96, 36);

        ctx.font = "700 13px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = solved
          ? "#5ff2b8"
          : "rgba(244, 212, 134, " + shimmer.toFixed(3) + ")";
        ctx.fillText(this.clues[i], 0, 0);
        ctx.restore();
      }
      ctx.restore();
    }

    _drawSymbolMedallions(ctx, W, horizonY) {
      const symbols = ["⚓", "✦", "♆", "♛"];
      const cy = Math.max(92, horizonY * 0.26);
      const spacing = Math.min(82, W * 0.11);
      const startX = W / 2 - spacing * 1.5;

      ctx.save();
      for (let i = 0; i < 4; i++) {
        const cx = startX + i * spacing;
        const lit = i < this.lockPinsSolved;
        const pulse = this.symbolPulse[i];

        ctx.beginPath();
        ctx.arc(cx, cy, 20 + pulse * 5, 0, Math.PI * 2);
        ctx.fillStyle = lit ? "rgba(38, 86, 70, 0.85)" : "rgba(18, 28, 34, 0.72)";
        ctx.fill();
        ctx.strokeStyle = lit ? "#5ff2b8" : "rgba(244, 200, 100, 0.25)";
        ctx.lineWidth = lit ? 2.2 : 1.2;
        if (lit) {
          ctx.shadowColor = "#3be8a0";
          ctx.shadowBlur = 14 + pulse * 10;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.font = "700 18px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = lit ? "#ffe596" : "rgba(244, 200, 100, 0.25)";
        ctx.fillText(symbols[i], cx, cy + 1);
      }
      ctx.restore();
    }

    _drawVaultFloor(ctx, W, H, horizonY) {
      const fg = ctx.createLinearGradient(0, horizonY, 0, H);
      fg.addColorStop(0, "#1c2020");
      fg.addColorStop(0.45, "#23201b");
      fg.addColorStop(1, "#0e0c0a");
      ctx.fillStyle = fg;
      ctx.fillRect(0, horizonY, W, H - horizonY);

      ctx.strokeStyle = "rgba(244, 200, 100, 0.1)";
      ctx.lineWidth = 1.5;
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + i * (W / 16), horizonY);
        ctx.lineTo(W / 2 + i * (W / 8), H);
        ctx.stroke();
      }
    }

    _drawSideChests(ctx, W, horizonY) {
      if (W < 680) return;
      this._drawSmallChest(ctx, W * 0.16, horizonY + 24, 92, 54);
      this._drawSmallChest(ctx, W * 0.84, horizonY + 24, 92, 54);
    }

    _drawSmallChest(ctx, cx, bottomY, w, h) {
      const x = cx - w / 2;
      const y = bottomY - h;
      ctx.save();
      ctx.fillStyle = "#3f2412";
      ctx.fillRect(x, y + 18, w, h - 18);
      ctx.strokeStyle = "#180d06";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y + 18, w, h - 18);

      ctx.fillStyle = "#523018";
      ctx.beginPath();
      ctx.moveTo(x - 2, y + 18);
      ctx.quadraticCurveTo(cx, y - 4, x + w + 2, y + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#a67628";
      ctx.fillRect(x + 14, y + 18, 8, h - 18);
      ctx.fillRect(x + w - 22, y + 18, 8, h - 18);
      ctx.fillRect(cx - 7, y + 18, 14, 14);
      ctx.restore();
    }

    _drawMainChest(ctx, W, horizonY) {
      const cx = W / 2;
      const baseY = horizonY + 42;
      const w = Math.min(280, Math.max(190, W * 0.22));
      const h = 112;
      const x = cx - w / 2;
      const y = baseY - h;
      const openEase = this._easeInOutCubic(this.chestOpenProgress);

      ctx.save();

      if (openEase > 0.02) {
        const g = ctx.createRadialGradient(cx, y + 26, 8, cx, y + 26, 185 * openEase);
        g.addColorStop(0, "rgba(255, 228, 130, " + (0.78 * openEase).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(59, 232, 160, " + (0.24 * openEase).toFixed(3) + ")");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, y + 26, 185 * openEase, 0, Math.PI * 2);
        ctx.fill();
      }

      // Chest body
      const bodyGrad = ctx.createLinearGradient(x, y + 36, x, baseY);
      bodyGrad.addColorStop(0, "#633818");
      bodyGrad.addColorStop(1, "#2a1508");
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(x, y + 36, w, h - 36);
      ctx.strokeStyle = "#190c04";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y + 36, w, h - 36);

      if (openEase > 0.05) {
        ctx.fillStyle = "#ffe06b";
        ctx.fillRect(x + 14, y + 26 - openEase * 8, w - 28, 18 + openEase * 8);
      }

      // Lid
      ctx.save();
      ctx.translate(cx, y + 36);
      ctx.scale(1, Math.max(0.28, 1 - openEase * 0.72));
      ctx.translate(-cx, -(y + 36));
      const lidOff = -openEase * 32;
      ctx.fillStyle = "#76421d";
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 36 + lidOff);
      ctx.quadraticCurveTo(cx, y - 18 + lidOff, x + w + 4, y + 36 + lidOff);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#190c04";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Ornate gold bands & center lock
      ctx.fillStyle = "#d9a24b";
      ctx.fillRect(x + 30, y + 36, 16, h - 36);
      ctx.fillRect(x + w - 46, y + 36, 16, h - 36);
      ctx.fillRect(cx - 22, y + 36, 44, 30);
      ctx.strokeStyle = "#3a2209";
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 22, y + 36, 44, 30);

      ctx.fillStyle = openEase > 0.1 ? "#fff2b5" : "#180d06";
      ctx.beginPath();
      ctx.arc(cx, y + 51, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawMotes(ctx, W, H, alphaScale) {
      ctx.save();
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const tw = 0.6 + Math.sin(this.time * 1.9 + m.phase) * 0.4;
        ctx.fillStyle = m.gold
          ? "rgba(255, 224, 132, " + (m.alpha * tw * alphaScale).toFixed(3) + ")"
          : "rgba(148, 240, 212, " + (m.alpha * tw * alphaScale).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }
  }

  window.GalleonAbacus = window.GalleonAbacus || {};
  window.GalleonAbacus.TreasureRoomScene = TreasureRoomScene;
})();
