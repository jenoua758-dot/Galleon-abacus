(function () {
  "use strict";

  /**
   * Pirate Captain's Cabin scene inside the sunken galleon:
   * - Mahogany stern cabin with arched gallery window showing deep-sea moonlight rays
   * - Hanging brass chandelier lantern, velvet curtains, nautical chart, compass medallion
   * - Centerpiece Captain's Treasure Chest sealed by a 4-pin pirate brass lock
   * - Each solved puzzle lights a lock seal; all 4 pop the lock and open the chest lid
   */
  class CabinScene {
    constructor() {
      this.width = 1280;
      this.height = 720;
      this.time = 0;

      this.lockPinsSolved = 0;
      this.totalPins = 4;
      this.lockOpenProgress = 0; // 0..1
      this.chestOpenProgress = 0; // 0..1
      this.targetChestOpen = 0;
      this.lightBurst = 0;
      this.shakeTime = 0;
      this.pinPulse = [0, 0, 0, 0];

      this.bubbles = [];
      this.motes = [];
      this.sparkles = [];
      this._initParticles();
    }

    _initParticles() {
      this.bubbles = [];
      for (let i = 0; i < 20; i++) {
        this.bubbles.push({
          x: 0.2 + Math.random() * 0.6,
          y: Math.random(),
          r: 1.5 + Math.random() * 4,
          speed: 0.02 + Math.random() * 0.045,
          wobbleAmp: 0.003 + Math.random() * 0.007,
          wobbleFreq: 1 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.14 + Math.random() * 0.26
        });
      }

      this.motes = [];
      for (let i = 0; i < 40; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.9 + Math.random() * 1.9,
          vx: (Math.random() - 0.5) * 0.012,
          vy: -0.004 + Math.random() * 0.009,
          alpha: 0.14 + Math.random() * 0.3,
          phase: Math.random() * Math.PI * 2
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
        this.pinPulse[this.lockPinsSolved - 1] = 1;
      }
    }

    triggerErrorShake() {
      this.shakeTime = 0.34;
    }

    triggerUnlockSequence() {
      this.lockPinsSolved = this.totalPins;
      this.targetChestOpen = 1;
      this.lightBurst = 1;
      this.spawnSparkles(this.width * 0.5, this.height * 0.56, 56, "#ffe07d");
    }

    resetDoor() {
      this.lockPinsSolved = 0;
      this.lockOpenProgress = 0;
      this.chestOpenProgress = 0;
      this.targetChestOpen = 0;
      this.lightBurst = 0;
      this.shakeTime = 0;
      this.pinPulse = [0, 0, 0, 0];
    }

    spawnSparkles(cx, cy, count, color) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 50 + Math.random() * 220;
        this.sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 45,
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
        if (this.pinPulse[i] > 0) {
          this.pinPulse[i] = Math.max(0, this.pinPulse[i] - dt * 1.6);
        }
      }

      if (this.targetChestOpen > 0) {
        this.lockOpenProgress = Math.min(1, this.lockOpenProgress + dt * 1.25);
        if (this.lockOpenProgress > 0.35) {
          this.chestOpenProgress = Math.min(1, this.chestOpenProgress + dt * 0.65);
        }
      }

      if (this.lightBurst > 0) {
        this.lightBurst = Math.max(0, this.lightBurst - dt * 0.4);
      }

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }

      for (let i = 0; i < this.bubbles.length; i++) {
        const b = this.bubbles[i];
        b.y -= b.speed * dt;
        if (b.y < -0.05) {
          b.y = 0.72;
          b.x = 0.24 + Math.random() * 0.52;
        }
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
        s.vy += 45 * dt;
        s.life -= dt;
        if (s.life <= 0) {
          this.sparkles.splice(i, 1);
        }
      }
    }

    renderBackground(ctx) {
      const W = this.width;
      const H = this.height;
      const horizonY = H * 0.7;

      ctx.save();
      if (this.shakeTime > 0) {
        const amt = (this.shakeTime / 0.34) * 6;
        ctx.translate(Math.sin(this.time * 55) * amt, Math.cos(this.time * 47) * amt * 0.4);
      }

      // 1. Rich mahogany captain's cabin backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#1c0e09");
      bg.addColorStop(0.35, "#2b160e");
      bg.addColorStop(0.7, "#1e0f0a");
      bg.addColorStop(1, "#0f0705");
      ctx.fillStyle = bg;
      ctx.fillRect(-10, -10, W + 20, H + 20);

      // 2. Curved stern gallery window looking into underwater twilight
      this._drawSternWindow(ctx, W, horizonY);

      // 3. Wood paneling & brass trim
      this._drawCabinPanels(ctx, W, horizonY);

      // 4. Velvet crimson side curtains
      this._drawCurtains(ctx, W, horizonY);

      // 5. Warm hanging cabin lantern
      this._drawCabinLantern(ctx, W, horizonY);

      // 6. Cabin floor planks
      this._drawCabinFloor(ctx, W, H, horizonY);

      // 7. Side props: nautical map table / compass rose
      this._drawCabinProps(ctx, W, horizonY);

      // 8. Centerpiece Captain's Treasure Chest & Pirate Lock
      this._drawCaptainChest(ctx, W, horizonY);

      // 9. Dust motes
      this._drawMotes(ctx, W, H, 0.55);

      ctx.restore();
    }

    renderForeground(ctx) {
      const W = this.width;
      const H = this.height;

      this._drawMotes(ctx, W, H, 0.2);

      if (this.lightBurst > 0) {
        const g = ctx.createRadialGradient(
          W * 0.5,
          H * 0.55,
          12,
          W * 0.5,
          H * 0.55,
          Math.max(W, H) * 0.58
        );
        g.addColorStop(0, "rgba(255, 224, 128, " + (this.lightBurst * 0.4).toFixed(3) + ")");
        g.addColorStop(0.45, "rgba(244, 174, 58, " + (this.lightBurst * 0.16).toFixed(3) + ")");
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

      const vig = ctx.createRadialGradient(
        W * 0.5,
        H * 0.46,
        Math.min(W, H) * 0.28,
        W * 0.5,
        H * 0.5,
        Math.max(W, H) * 0.72
      );
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(10, 4, 3, 0.55)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    _drawSternWindow(ctx, W, horizonY) {
      const winW = Math.min(540, W * 0.52);
      const winH = Math.min(310, horizonY * 0.62);
      const wx = (W - winW) / 2;
      const wy = Math.max(46, horizonY * 0.14);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(wx, wy + winH);
      ctx.lineTo(wx, wy + 70);
      ctx.quadraticCurveTo(W / 2, wy - 36, wx + winW, wy + 70);
      ctx.lineTo(wx + winW, wy + winH);
      ctx.closePath();

      ctx.save();
      ctx.clip();

      // Deep ocean view outside the stern window
      const sea = ctx.createLinearGradient(0, wy, 0, wy + winH);
      sea.addColorStop(0, "#0b3b52");
      sea.addColorStop(0.55, "#072536");
      sea.addColorStop(1, "#04131c");
      ctx.fillStyle = sea;
      ctx.fillRect(wx, wy - 40, winW, winH + 40);

      // Soft underwater moonlight rays
      const rayX = W / 2 + Math.sin(this.time * 0.25) * 35;
      const rayGrad = ctx.createLinearGradient(rayX, wy, rayX + 40, wy + winH);
      rayGrad.addColorStop(0, "rgba(130, 220, 235, 0.18)");
      rayGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rayX - 65, wy);
      ctx.lineTo(rayX + 65, wy);
      ctx.lineTo(rayX + 135, wy + winH);
      ctx.lineTo(rayX - 95, wy + winH);
      ctx.closePath();
      ctx.fill();

      // Rising bubbles outside window
      for (let i = 0; i < this.bubbles.length; i++) {
        const b = this.bubbles[i];
        const bx = (b.x + Math.sin(this.time * b.wobbleFreq + b.phase) * b.wobbleAmp) * W;
        const by = b.y * H;
        ctx.strokeStyle = "rgba(182, 236, 248, " + b.alpha.toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Mullion lattice bars across window
      ctx.strokeStyle = "#2b160c";
      ctx.lineWidth = 6;
      [0.25, 0.5, 0.75].forEach((f) => {
        ctx.beginPath();
        ctx.moveTo(wx + winW * f, wy - 20);
        ctx.lineTo(wx + winW * f, wy + winH);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(wx, wy + winH * 0.5);
      ctx.lineTo(wx + winW, wy + winH * 0.5);
      ctx.stroke();

      ctx.restore();

      // Ornate brass-rimmed window frame
      ctx.strokeStyle = "#7a4e1e";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = "rgba(244, 200, 100, 0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    _drawCabinPanels(ctx, W, horizonY) {
      ctx.save();
      ctx.strokeStyle = "rgba(244, 200, 100, 0.14)";
      ctx.lineWidth = 1.5;
      // Waist molding bar
      ctx.fillStyle = "#3a1e12";
      ctx.fillRect(0, horizonY - 12, W, 12);
      ctx.beginPath();
      ctx.moveTo(0, horizonY - 12);
      ctx.lineTo(W, horizonY - 12);
      ctx.stroke();
      ctx.restore();
    }

    _drawCurtains(ctx, W, horizonY) {
      if (W < 640) return;
      const cw = Math.min(115, W * 0.1);
      [0, W - cw].forEach((cx, idx) => {
        const sway = Math.sin(this.time * 0.9 + idx * 1.5) * 4;
        const cg = ctx.createLinearGradient(cx, 0, cx + cw, 0);
        if (idx === 0) {
          cg.addColorStop(0, "#3b0c12");
          cg.addColorStop(0.65, "#6b1922");
          cg.addColorStop(1, "#2a080c");
        } else {
          cg.addColorStop(0, "#2a080c");
          cg.addColorStop(0.35, "#6b1922");
          cg.addColorStop(1, "#3b0c12");
        }
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx + cw, 0);
        ctx.quadraticCurveTo(cx + cw * (idx === 0 ? 0.65 : 0.35) + sway, horizonY * 0.55, cx + cw * (idx === 0 ? 0.8 : 0.2), horizonY);
        ctx.lineTo(cx, horizonY);
        ctx.closePath();
        ctx.fill();

        // Gold rope tie-back
        ctx.strokeStyle = "#d9a24b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, horizonY * 0.52);
        ctx.lineTo(cx + cw * (idx === 0 ? 0.72 : 0.28) + sway * 0.7, horizonY * 0.54);
        ctx.stroke();
      });
    }

    _drawCabinLantern(ctx, W, horizonY) {
      const lx = W * 0.5;
      const ly = Math.max(58, horizonY * 0.16);
      const sway = Math.sin(this.time * 1.1) * 3;
      const flicker = 0.92 + Math.sin(this.time * 6.2) * 0.06;

      const halo = ctx.createRadialGradient(lx + sway, ly + 10, 8, lx + sway, ly + 10, 220 * flicker);
      halo.addColorStop(0, "rgba(255, 206, 108, " + (0.28 * flicker).toFixed(3) + ")");
      halo.addColorStop(0.5, "rgba(218, 128, 36, " + (0.09 * flicker).toFixed(3) + ")");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx + sway, ly + 10, 220 * flicker, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawCabinFloor(ctx, W, H, horizonY) {
      const fg = ctx.createLinearGradient(0, horizonY, 0, H);
      fg.addColorStop(0, "#2c170d");
      fg.addColorStop(0.45, "#3a1e11");
      fg.addColorStop(1, "#180b06");
      ctx.fillStyle = fg;
      ctx.fillRect(0, horizonY, W, H - horizonY);

      ctx.strokeStyle = "rgba(10, 4, 2, 0.55)";
      ctx.lineWidth = 2;
      for (let i = -7; i <= 7; i++) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + i * (W / 18), horizonY);
        ctx.lineTo(W / 2 + i * (W / 9), H);
        ctx.stroke();
      }
    }

    _drawCabinProps(ctx, W, horizonY) {
      if (W < 760) return;

      // Left subtle compass rose medallion on floor
      const rx = W * 0.19;
      const ry = horizonY + 52;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.scale(1, 0.35);
      ctx.strokeStyle = "rgba(244, 200, 100, 0.2)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -42);
      ctx.lineTo(0, 42);
      ctx.moveTo(-42, 0);
      ctx.lineTo(42, 0);
      ctx.stroke();
      ctx.restore();

      // Right captain's rolled map table silhouette
      const tx = W * 0.82;
      const ty = horizonY + 8;
      ctx.save();
      ctx.fillStyle = "#3a2011";
      ctx.fillRect(tx - 58, ty - 28, 116, 14);
      ctx.fillRect(tx - 48, ty - 14, 10, 48);
      ctx.fillRect(tx + 38, ty - 14, 10, 48);
      // Rolled parchment map on table
      ctx.fillStyle = "#d9c293";
      ctx.fillRect(tx - 32, ty - 38, 64, 10);
      ctx.fillStyle = "#a38754";
      ctx.fillRect(tx - 32, ty - 38, 64, 2);
      ctx.restore();
    }

    _drawCaptainChest(ctx, W, horizonY) {
      const cx = W / 2;
      const baseY = horizonY + 40;
      const w = Math.min(250, Math.max(170, W * 0.2));
      const h = 104;
      const x = cx - w / 2;
      const y = baseY - h;
      const openEase = this._easeInOutCubic(this.chestOpenProgress);

      ctx.save();

      // Treasure light rising from inside when opened
      if (openEase > 0.02) {
        const g = ctx.createRadialGradient(cx, y + 26, 8, cx, y + 26, 170 * openEase);
        g.addColorStop(0, "rgba(255, 228, 128, " + (0.75 * openEase).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(244, 180, 56, " + (0.28 * openEase).toFixed(3) + ")");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, y + 26, 170 * openEase, 0, Math.PI * 2);
        ctx.fill();
      }

      // Chest body
      const bodyGrad = ctx.createLinearGradient(x, y + 32, x, baseY);
      bodyGrad.addColorStop(0, "#5e3317");
      bodyGrad.addColorStop(1, "#2b1408");
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(x, y + 32, w, h - 32);
      ctx.strokeStyle = "#1c0d05";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y + 32, w, h - 32);

      // Gold coins pile visible as lid lifts
      if (openEase > 0.05) {
        ctx.fillStyle = "#f7cd59";
        ctx.fillRect(x + 12, y + 24 - openEase * 8, w - 24, 16 + openEase * 8);
      }

      // Hinged arched lid
      ctx.save();
      ctx.translate(cx, y + 32);
      ctx.scale(1, Math.max(0.28, 1 - openEase * 0.72));
      ctx.translate(-cx, -(y + 32));
      const lidOffset = -openEase * 32;
      ctx.fillStyle = "#6e3c1b";
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 32 + lidOffset);
      ctx.quadraticCurveTo(cx, y - 16 + lidOffset, x + w + 4, y + 32 + lidOffset);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1c0d05";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Brass straps
      ctx.fillStyle = "#c89132";
      ctx.fillRect(x + 28, y + 32, 14, h - 32);
      ctx.fillRect(x + w - 42, y + 32, 14, h - 32);

      // Center Pirate Lockplate with 4 seal gems
      const lockY = y + 48 - this.lockOpenProgress * 8;
      ctx.fillStyle = "#d9a24b";
      ctx.fillRect(cx - 28, lockY - 16, 56, 36);
      ctx.strokeStyle = "#3a2209";
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 28, lockY - 16, 56, 36);

      // 4 Seal gems around lockplate
      const gemPos = [
        [cx - 16, lockY - 6],
        [cx + 16, lockY - 6],
        [cx - 16, lockY + 10],
        [cx + 16, lockY + 10]
      ];
      for (let i = 0; i < 4; i++) {
        const lit = i < this.lockPinsSolved;
        ctx.beginPath();
        ctx.arc(gemPos[i][0], gemPos[i][1], lit ? 5 : 4, 0, Math.PI * 2);
        ctx.fillStyle = lit ? "#3be8a0" : "#1c1208";
        if (lit) {
          ctx.shadowColor = "#3be8a0";
          ctx.shadowBlur = 10 + this.pinPulse[i] * 10;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Keyhole
      ctx.fillStyle = this.lockOpenProgress > 0.2 ? "#fff0b0" : "#1a0d06";
      ctx.beginPath();
      ctx.arc(cx, lockY + 1, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawMotes(ctx, W, H, alphaScale) {
      ctx.save();
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const tw = 0.6 + Math.sin(this.time * 1.9 + m.phase) * 0.4;
        ctx.fillStyle = "rgba(255, 224, 166, " + (m.alpha * tw * alphaScale).toFixed(3) + ")";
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
  window.GalleonAbacus.CabinScene = CabinScene;
})();
