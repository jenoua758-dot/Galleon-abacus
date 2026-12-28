(function () {
  "use strict";

  /**
   * Pirate-engineering workshop room inside the sunken galleon:
   * - Riveted brass & oak bulkheads with blueprint chart and warm hanging lamps
   * - Wooden workbench counters with tools, scattered cogs, and broken counter dial
   * - 4-gear mechanical train around the vault door (each solved puzzle repairs & spins a gear!)
   * - Heavy iron-banded vault door that unlocks and swings open when all 4 gears engage
   */
  class EngineeringScene {
    constructor() {
      this.width = 1280;
      this.height = 720;
      this.time = 0;

      // 0..4 gears engaged
      this.lockPinsSolved = 0;
      this.totalPins = 4;
      this.gearAngles = [0, 0, 0, 0];
      this.gearEngagePulse = [0, 0, 0, 0];

      this.lockUnlockProgress = 0;
      this.doorOpenProgress = 0;
      this.targetDoorOpen = 0;
      this.lightBurst = 0;
      this.shakeTime = 0;

      this.bubbles = [];
      this.motes = [];
      this.sparkles = [];
      this._initParticles();
    }

    _initParticles() {
      this.bubbles = [];
      for (let i = 0; i < 24; i++) {
        this.bubbles.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.8 + Math.random() * 4.5,
          speed: 0.022 + Math.random() * 0.05,
          wobbleAmp: 0.003 + Math.random() * 0.008,
          wobbleFreq: 1.1 + Math.random() * 2,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.14 + Math.random() * 0.28
        });
      }

      this.motes = [];
      for (let i = 0; i < 42; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.8 + Math.random() * 1.8,
          vx: (Math.random() - 0.5) * 0.015,
          vy: -0.005 + Math.random() * 0.01,
          alpha: 0.12 + Math.random() * 0.28,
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
        const idx = this.lockPinsSolved - 1;
        this.gearEngagePulse[idx] = 1;
      }
    }

    triggerErrorShake() {
      this.shakeTime = 0.34;
    }

    triggerUnlockSequence() {
      this.lockPinsSolved = this.totalPins;
      this.targetDoorOpen = 1;
      this.lightBurst = 1;
      this.spawnSparkles(this.width * 0.5, this.height * 0.44, 52, "#ffd970");
    }

    resetDoor() {
      this.lockPinsSolved = 0;
      this.gearEngagePulse = [0, 0, 0, 0];
      this.lockUnlockProgress = 0;
      this.doorOpenProgress = 0;
      this.targetDoorOpen = 0;
      this.lightBurst = 0;
      this.shakeTime = 0;
    }

    spawnSparkles(cx, cy, count, color) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 55 + Math.random() * 210;
        this.sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          life: 0.7 + Math.random() * 0.8,
          maxLife: 1.5,
          size: 2 + Math.random() * 4,
          color: color || "#ffd970"
        });
      }
    }

    update(dt) {
      this.time += dt;

      // Spin engaged mechanical gears (alternating directions like a real gear train)
      const baseSpeed = this.targetDoorOpen > 0 ? 1.85 : 0.95;
      for (let i = 0; i < 4; i++) {
        if (i < this.lockPinsSolved) {
          const dir = i % 2 === 0 ? 1 : -1;
          this.gearAngles[i] += dir * (baseSpeed + this.gearEngagePulse[i] * 2.2) * dt;
        }
        if (this.gearEngagePulse[i] > 0) {
          this.gearEngagePulse[i] = Math.max(0, this.gearEngagePulse[i] - dt * 1.4);
        }
      }

      if (this.targetDoorOpen > 0) {
        this.lockUnlockProgress = Math.min(1, this.lockUnlockProgress + dt * 1.1);
        if (this.lockUnlockProgress > 0.32) {
          this.doorOpenProgress = Math.min(1, this.doorOpenProgress + dt * 0.58);
        }
      }

      if (this.lightBurst > 0) {
        this.lightBurst = Math.max(0, this.lightBurst - dt * 0.42);
      }

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }

      for (let i = 0; i < this.bubbles.length; i++) {
        const b = this.bubbles[i];
        b.y -= b.speed * dt;
        if (b.y < -0.05) {
          b.y = 1.04;
          b.x = Math.random();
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
        const amt = (this.shakeTime / 0.34) * 6;
        ctx.translate(Math.sin(this.time * 55) * amt, Math.cos(this.time * 47) * amt * 0.4);
      }

      // 1. Warm brass/umber underwater workshop background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#10242f");
      bg.addColorStop(0.36, "#171f26");
      bg.addColorStop(0.7, "#131214");
      bg.addColorStop(1, "#0b0908");
      ctx.fillStyle = bg;
      ctx.fillRect(-10, -10, W + 20, H + 20);

      // 2. Riveted iron & timber workshop walls
      this._drawWorkshopWall(ctx, W, horizonY);

      // 3. Hanging copper pipes & swaying workshop lamps
      this._drawPipesAndLamps(ctx, W, horizonY);

      // 4. Mechanical 4-gear train behind and around the door
      this._drawMechanicalGears(ctx, W, horizonY);

      // 5. Vault Door
      this._drawVaultDoor(ctx, W, horizonY);

      // 6. Wooden floor & workbenches ("wooden counters")
      this._drawWorkshopFloor(ctx, W, H, horizonY);
      this._drawWoodenCounters(ctx, W, H, horizonY);

      // 7. Ambient bubbles & dust motes
      this._drawParticles(ctx, W, H, 0.55);

      ctx.restore();
    }

    renderForeground(ctx) {
      const W = this.width;
      const H = this.height;

      this._drawParticles(ctx, W, H, 0.25);

      if (this.lightBurst > 0) {
        const g = ctx.createRadialGradient(
          W * 0.5,
          H * 0.44,
          10,
          W * 0.5,
          H * 0.44,
          Math.max(W, H) * 0.58
        );
        g.addColorStop(0, "rgba(255, 212, 112, " + (this.lightBurst * 0.36).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(72, 224, 178, " + (this.lightBurst * 0.14).toFixed(3) + ")");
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
        Math.min(W, H) * 0.3,
        W * 0.5,
        H * 0.5,
        Math.max(W, H) * 0.72
      );
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(5, 8, 12, 0.54)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    _drawWorkshopWall(ctx, W, horizonY) {
      const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
      grad.addColorStop(0, "rgba(24, 34, 40, 0.7)");
      grad.addColorStop(1, "rgba(28, 22, 16, 0.92)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, horizonY);

      // Vertical timber beams
      ctx.strokeStyle = "rgba(8, 10, 12, 0.55)";
      ctx.lineWidth = 2;
      const spacing = Math.max(54, W / 20);
      for (let x = 0; x < W; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, horizonY);
        ctx.stroke();
      }

      // Riveted brass waist rail
      const railY = horizonY * 0.78;
      ctx.fillStyle = "#2b2119";
      ctx.fillRect(0, railY, W, 14);
      ctx.fillStyle = "rgba(244, 200, 100, 0.22)";
      ctx.fillRect(0, railY, W, 2);

      // Blueprint schematic pinned on left wall (desktop only)
      if (W >= 820) {
        const bx = W * 0.1;
        const by = horizonY * 0.28;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-0.04);
        ctx.fillStyle = "rgba(24, 62, 86, 0.65)";
        ctx.fillRect(0, 0, 120, 88);
        ctx.strokeStyle = "rgba(182, 228, 250, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(0, 0, 120, 88);
        // Simple gear schematic circles
        ctx.beginPath();
        ctx.arc(38, 44, 20, 0, Math.PI * 2);
        ctx.arc(78, 44, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawPipesAndLamps(ctx, W, horizonY) {
      // Overhead copper steam pipe
      ctx.save();
      const pipeY = Math.max(56, horizonY * 0.16);
      const pg = ctx.createLinearGradient(0, pipeY - 9, 0, pipeY + 9);
      pg.addColorStop(0, "#4a2c16");
      pg.addColorStop(0.45, "#b8793e");
      pg.addColorStop(1, "#381f0e");
      ctx.fillStyle = pg;
      ctx.fillRect(0, pipeY - 8, W, 16);

      // Pipe joints
      ctx.fillStyle = "#5c3b1e";
      [0.14, 0.36, 0.64, 0.86].forEach((fx) => {
        ctx.fillRect(W * fx - 8, pipeY - 12, 16, 24);
      });

      // Two warm brass pendant lamps
      [0.22, 0.78].forEach((fx, idx) => {
        const lx = W * fx;
        const sway = Math.sin(this.time * 1.3 + idx * 2.1) * 3;
        const ly = pipeY + 86;

        ctx.strokeStyle = "#3a3530";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lx, pipeY + 8);
        ctx.lineTo(lx + sway, ly);
        ctx.stroke();

        // Warm amber light cone
        const flicker = 0.92 + Math.sin(this.time * 5.8 + idx) * 0.06;
        const halo = ctx.createRadialGradient(lx + sway, ly + 8, 6, lx + sway, ly + 8, 175 * flicker);
        halo.addColorStop(0, "rgba(255, 198, 96, " + (0.34 * flicker).toFixed(3) + ")");
        halo.addColorStop(0.5, "rgba(218, 130, 38, " + (0.11 * flicker).toFixed(3) + ")");
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lx + sway, ly + 8, 175 * flicker, 0, Math.PI * 2);
        ctx.fill();

        // Shade
        ctx.fillStyle = "#4d351b";
        ctx.beginPath();
        ctx.moveTo(lx + sway - 22, ly + 6);
        ctx.lineTo(lx + sway - 8, ly - 10);
        ctx.lineTo(lx + sway + 8, ly - 10);
        ctx.lineTo(lx + sway + 22, ly + 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#d9a24b";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Glowing bulb
        ctx.fillStyle = "#ffe596";
        ctx.beginPath();
        ctx.arc(lx + sway, ly + 7, 7, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    _drawMechanicalGears(ctx, W, horizonY) {
      const doorHalfW = Math.min(185, Math.max(120, W * 0.16));
      const specs = [
        { x: W / 2 - doorHalfW - 72, y: horizonY * 0.36, r: 54, teeth: 12 },
        { x: W / 2 - doorHalfW - 14, y: horizonY * 0.56, r: 42, teeth: 10 },
        { x: W / 2 + doorHalfW + 14, y: horizonY * 0.56, r: 42, teeth: 10 },
        { x: W / 2 + doorHalfW + 72, y: horizonY * 0.36, r: 54, teeth: 12 }
      ];

      for (let i = 0; i < specs.length; i++) {
        const g = specs[i];
        const engaged = i < this.lockPinsSolved;
        const pulse = this.gearEngagePulse[i];
        this._drawGear(ctx, g.x, g.y, g.r, g.teeth, this.gearAngles[i], engaged, pulse);
      }

      // A cracked/broken spare gear resting on the floor left side
      if (W >= 700) {
        this._drawGear(ctx, W * 0.28, horizonY + 52, 28, 8, 0.4, false, 0, true);
      }
    }

    _drawGear(ctx, cx, cy, radius, teeth, angle, engaged, pulse, isBroken) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      if (engaged) {
        const glow = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, radius * 1.45);
        glow.addColorStop(0, "rgba(255, 212, 102, " + (0.28 + pulse * 0.35).toFixed(3) + ")");
        glow.addColorStop(0.55, "rgba(59, 232, 160, " + (0.14 + pulse * 0.22).toFixed(3) + ")");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
        ctx.fill();
      }

      const outerR = radius + 9;
      const toothStep = (Math.PI * 2) / teeth;

      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        if (isBroken && (i === 2 || i === 3)) continue; // Missing broken teeth
        const a0 = i * toothStep;
        const a1 = a0 + toothStep * 0.22;
        const a2 = a0 + toothStep * 0.56;
        const a3 = a0 + toothStep * 0.78;
        if (i === 0) {
          ctx.moveTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
        } else {
          ctx.lineTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
        }
        ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
        ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
        ctx.lineTo(Math.cos(a3) * radius, Math.sin(a3) * radius);
      }
      ctx.closePath();

      const grad = ctx.createRadialGradient(-radius * 0.2, -radius * 0.2, 4, 0, 0, outerR);
      if (engaged) {
        grad.addColorStop(0, "#ffe89f");
        grad.addColorStop(0.55, "#c99234");
        grad.addColorStop(1, "#6b4413");
      } else {
        grad.addColorStop(0, "#5c544b");
        grad.addColorStop(0.6, "#3a3530");
        grad.addColorStop(1, "#211e1b");
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = engaged ? "#fff0be" : "rgba(0,0,0,0.6)";
      ctx.lineWidth = engaged ? 1.8 : 1.5;
      ctx.stroke();

      // Inner hub cutout
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
      ctx.fillStyle = "#16191c";
      ctx.fill();
      ctx.strokeStyle = engaged ? "#d9a24b" : "rgba(255,255,255,0.12)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Spokes
      ctx.strokeStyle = engaged ? "#d9a24b" : "#443d36";
      ctx.lineWidth = 7;
      for (let s = 0; s < 3; s++) {
        const sa = (Math.PI * s) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(sa) * -radius * 0.52, Math.sin(sa) * -radius * 0.52);
        ctx.lineTo(Math.cos(sa) * radius * 0.52, Math.sin(sa) * radius * 0.52);
        ctx.stroke();
      }

      // Center axle gem
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = engaged ? "#3be8a0" : "#262320";
      ctx.fill();

      ctx.restore();
    }

    _drawVaultDoor(ctx, W, horizonY) {
      const doorW = Math.min(370, Math.max(240, W * 0.3));
      const doorH = Math.min(410, horizonY * 0.78);
      const dx = (W - doorW) / 2;
      const dy = horizonY - doorH;
      const openEase = this._easeInOutCubic(this.doorOpenProgress);

      ctx.save();
      ctx.fillStyle = "#1c1713";
      ctx.fillRect(dx - 14, dy - 14, doorW + 28, doorH + 14);
      ctx.strokeStyle = "rgba(200, 145, 50, 0.32)";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(dx - 14, dy - 14, doorW + 28, doorH + 14);

      ctx.save();
      ctx.beginPath();
      ctx.rect(dx, dy, doorW, doorH);
      ctx.clip();

      // Interior glow when door opens
      const interior = ctx.createRadialGradient(
        W / 2,
        dy + doorH * 0.45,
        12,
        W / 2,
        dy + doorH * 0.5,
        doorH * 0.75
      );
      interior.addColorStop(0, "rgba(255, 224, 130, " + (0.38 + openEase * 0.62).toFixed(3) + ")");
      interior.addColorStop(0.38, "rgba(66, 214, 178, " + (0.22 + openEase * 0.5).toFixed(3) + ")");
      interior.addColorStop(1, "rgba(8, 22, 30, 1)");
      ctx.fillStyle = interior;
      ctx.fillRect(dx, dy, doorW, doorH);

      // Sliding heavy doors
      const halfW = doorW / 2;
      const leafW = halfW * (1 - openEase * 0.88);
      [
        { x: dx, w: leafW },
        { x: dx + doorW - leafW, w: leafW }
      ].forEach((leaf) => {
        if (leaf.w <= 2) return;
        const lg = ctx.createLinearGradient(leaf.x, 0, leaf.x + leaf.w, 0);
        lg.addColorStop(0, "#241912");
        lg.addColorStop(0.5, "#3e2b1d");
        lg.addColorStop(1, "#1e150f");
        ctx.fillStyle = lg;
        ctx.fillRect(leaf.x, dy, leaf.w, doorH);

        ctx.fillStyle = "rgba(44, 48, 54, 0.9)";
        [0.24, 0.56, 0.84].forEach((frac) => {
          ctx.fillRect(leaf.x, dy + doorH * frac - 8, leaf.w, 16);
        });
      });

      ctx.restore();

      // Top 4-pip indicator bar mounted above the vault door
      const barW = 136;
      const barX = W / 2 - barW / 2;
      const barY = dy - 30;
      ctx.fillStyle = "#181d22";
      ctx.fillRect(barX, barY, barW, 20);
      ctx.strokeStyle = "#c89132";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(barX, barY, barW, 20);
      for (let i = 0; i < 4; i++) {
        const px = barX + 20 + i * 32;
        const lit = i < this.lockPinsSolved;
        ctx.beginPath();
        ctx.arc(px, barY + 10, lit ? 5.5 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = lit ? "#3be8a0" : "rgba(255, 224, 150, 0.18)";
        ctx.fill();
      }

      ctx.restore();
    }

    _drawWorkshopFloor(ctx, W, H, horizonY) {
      const floorGrad = ctx.createLinearGradient(0, horizonY, 0, H);
      floorGrad.addColorStop(0, "#241810");
      floorGrad.addColorStop(0.4, "#2f1e12");
      floorGrad.addColorStop(1, "#140c07");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, horizonY, W, H - horizonY);

      ctx.strokeStyle = "rgba(8, 5, 3, 0.55)";
      ctx.lineWidth = 2;
      for (let i = -7; i <= 7; i++) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + i * (W / 18), horizonY);
        ctx.lineTo(W / 2 + i * (W / 9), H);
        ctx.stroke();
      }
    }

    _drawWoodenCounters(ctx, W, H, horizonY) {
      if (W < 640) return;

      // Left wooden counter workbench
      const lw = Math.min(200, W * 0.18);
      const lx = 24;
      const ly = horizonY - 22;
      this._drawCounter(ctx, lx, ly, lw, 68, "left");

      // Right wooden counter workbench
      const rw = Math.min(200, W * 0.18);
      const rx = W - rw - 24;
      const ry = horizonY - 22;
      this._drawCounter(ctx, rx, ry, rw, 68, "right");
    }

    _drawCounter(ctx, x, y, w, h, side) {
      ctx.save();
      // Legs
      ctx.fillStyle = "#26150a";
      ctx.fillRect(x + 12, y + 14, 12, h - 14);
      ctx.fillRect(x + w - 24, y + 14, 12, h - 14);

      // Lower shelf
      ctx.fillStyle = "#3a2211";
      ctx.fillRect(x + 8, y + h * 0.62, w - 16, 8);

      // Countertop slab
      const tg = ctx.createLinearGradient(x, y, x, y + 16);
      tg.addColorStop(0, "#754624");
      tg.addColorStop(1, "#42240f");
      ctx.fillStyle = tg;
      ctx.fillRect(x, y, w, 16);
      ctx.strokeStyle = "rgba(244, 200, 100, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, 16);

      // Props on counter
      if (side === "left") {
        // Broken brass gauge
        ctx.fillStyle = "#c89132";
        ctx.beginPath();
        ctx.arc(x + 48, y - 10, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#182228";
        ctx.beginPath();
        ctx.arc(x + 48, y - 10, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#f4c864";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 48, y - 10);
        ctx.lineTo(x + 54, y - 15);
        ctx.stroke();
      } else {
        // Stacked wooden crates / tools
        ctx.fillStyle = "#5c351a";
        ctx.fillRect(x + w - 62, y - 22, 42, 22);
        ctx.strokeStyle = "#26150a";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + w - 62, y - 22, 42, 22);
      }
      ctx.restore();
    }

    _drawParticles(ctx, W, H, alphaScale) {
      ctx.save();
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const tw = 0.6 + Math.sin(this.time * 1.8 + m.phase) * 0.4;
        ctx.fillStyle = "rgba(255, 228, 178, " + (m.alpha * tw * alphaScale).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < this.bubbles.length; i++) {
        const b = this.bubbles[i];
        const x = (b.x + Math.sin(this.time * b.wobbleFreq + b.phase) * b.wobbleAmp) * W;
        const y = b.y * H;
        ctx.strokeStyle = "rgba(182, 232, 244, " + (b.alpha * alphaScale).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }
  }

  window.GalleonAbacus = window.GalleonAbacus || {};
  window.GalleonAbacus.EngineeringScene = EngineeringScene;
})();
