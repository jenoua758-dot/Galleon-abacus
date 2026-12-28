(function () {
  "use strict";

  /**
   * Atmospheric HTML5 Canvas 2D renderer for the sunken galleon entrance:
   * - Deep ocean gradient + swaying volumetric god-rays
   * - Heavy arched wooden entrance door with brass Treasure Lock (3 lock pins, spinning gear)
   * - Underwater wooden deck planks with caustic light shimmer
   * - Barrels, coiled ropes, glowing lanterns, treasure chest, scattered doubloons, swaying kelp
   * - Rising bubbles, drifting marine snow, and golden sparkle bursts on puzzle solve
   */
  class GalleonScene {
    constructor() {
      this.width = 1280;
      this.height = 720;
      this.time = 0;

      // Door & lock animation state (0 = closed, 1 = open)
      this.lockPinsSolved = 0;
      this.lockSpin = 0;
      this.lockSpinSpeed = 0;
      this.lockUnlockProgress = 0; // 0..1
      this.doorOpenProgress = 0; // 0..1
      this.targetDoorOpen = 0;
      this.lightBurst = 0;

      this.bubbles = [];
      this.motes = [];
      this.sparkles = [];
      this.kelp = [];

      this._initParticles();
    }

    _initParticles() {
      this.bubbles = [];
      for (let i = 0; i < 38; i++) {
        this.bubbles.push({
          x: Math.random(),
          y: Math.random(),
          r: 2 + Math.random() * 5.5,
          speed: 0.025 + Math.random() * 0.055,
          wobbleAmp: 0.004 + Math.random() * 0.01,
          wobbleFreq: 1 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.16 + Math.random() * 0.34
        });
      }

      this.motes = [];
      for (let i = 0; i < 55; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.8 + Math.random() * 1.9,
          vx: (Math.random() - 0.5) * 0.012,
          vy: -0.004 + Math.random() * 0.01,
          alpha: 0.12 + Math.random() * 0.35,
          phase: Math.random() * Math.PI * 2
        });
      }

      this.kelp = [
        { x: 0.04, h: 0.34, blades: 5, hue: 158 },
        { x: 0.09, h: 0.25, blades: 4, hue: 148 },
        { x: 0.91, h: 0.28, blades: 4, hue: 152 },
        { x: 0.96, h: 0.38, blades: 5, hue: 162 }
      ];
    }

    resize(w, h) {
      this.width = w;
      this.height = h;
    }

    setLockPinsSolved(count) {
      this.lockPinsSolved = Math.max(0, Math.min(3, count));
      if (count > 0) {
        this.lockSpinSpeed = Math.max(this.lockSpinSpeed, 3.6);
      }
    }

    triggerUnlockSequence() {
      this.lockSpinSpeed = 8.5;
      this.targetDoorOpen = 1;
      this.lightBurst = 1;
      this.spawnSparkles(this.width * 0.5, this.height * 0.42, 46, "#ffd970");
    }

    resetDoor() {
      this.lockPinsSolved = 0;
      this.lockSpinSpeed = 0;
      this.lockUnlockProgress = 0;
      this.doorOpenProgress = 0;
      this.targetDoorOpen = 0;
      this.lightBurst = 0;
    }

    spawnSparkles(cx, cy, count, color) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 55 + Math.random() * 210;
        this.sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          life: 0.75 + Math.random() * 0.75,
          maxLife: 1.4,
          size: 2 + Math.random() * 4.2,
          color: color || "#ffe388"
        });
      }
    }

    update(dt) {
      this.time += dt;

      // Rotate treasure lock gear
      this.lockSpin += this.lockSpinSpeed * dt;
      this.lockSpinSpeed *= Math.exp(-1.5 * dt);

      // Animate unlock + door swinging open
      if (this.targetDoorOpen > 0) {
        this.lockUnlockProgress = Math.min(1, this.lockUnlockProgress + dt * 1.15);
        if (this.lockUnlockProgress > 0.35) {
          this.doorOpenProgress = Math.min(1, this.doorOpenProgress + dt * 0.58);
        }
      }

      if (this.lightBurst > 0) {
        this.lightBurst = Math.max(0, this.lightBurst - dt * 0.42);
      }

      // Update rising bubbles
      for (let i = 0; i < this.bubbles.length; i++) {
        const b = this.bubbles[i];
        b.y -= b.speed * dt;
        if (b.y < -0.05) {
          b.y = 1.04;
          b.x = Math.random();
        }
      }

      // Update marine snow motes
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < -0.02) m.x = 1.02;
        if (m.x > 1.02) m.x = -0.02;
        if (m.y < -0.02) m.y = 1.02;
        if (m.y > 1.02) m.y = -0.02;
      }

      // Update sparkles
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= Math.exp(-2.1 * dt);
        s.vy += 45 * dt; // Gentle underwater drift/settle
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

      // 1. Deep ocean background gradient
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#092c3e");
      bg.addColorStop(0.32, "#072130");
      bg.addColorStop(0.7, "#051722");
      bg.addColorStop(1, "#030c12");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 2. Volumetric god-rays from surface above
      this._drawGodRays(ctx, W, H);

      // 3. Distant hull ribs & bulkhead wall
      this._drawBulkheadWall(ctx, W, horizonY);

      // 4. First Wooden Door & Brass Treasure Lock
      this._drawGalleonDoor(ctx, W, horizonY);

      // 5. Underwater wooden deck floor
      this._drawWoodenDeck(ctx, W, H, horizonY);

      // 6. Caustic ripples on deck
      this._drawCaustics(ctx, W, H, horizonY);

      // 7. Side timber pillars, coiled ropes & hanging lanterns
      this._drawPillarsAndLanterns(ctx, W, H, horizonY);

      // 8. Barrels, treasure chest & scattered doubloons
      this._drawProps(ctx, W, H, horizonY);

      // 9. Swaying kelp silhouettes
      this._drawKelp(ctx, W, H);

      // 10. Subtle underwater marine snow & background bubbles
      this._drawMotesAndBubbles(ctx, W, H, 0.55);
    }

    renderForeground(ctx) {
      const W = this.width;
      const H = this.height;

      // Extra subtle foreground bubbles & golden sparkles
      this._drawMotesAndBubbles(ctx, W, H, 0.25);

      // Golden burst when unlocking
      if (this.lightBurst > 0) {
        const g = ctx.createRadialGradient(
          W * 0.5,
          H * 0.44,
          10,
          W * 0.5,
          H * 0.44,
          Math.max(W, H) * 0.6
        );
        g.addColorStop(0, "rgba(255, 224, 130, " + (this.lightBurst * 0.36).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(59, 232, 160, " + (this.lightBurst * 0.14).toFixed(3) + ")");
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      // Sparkles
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

      // Soft cinematic vignette
      const vig = ctx.createRadialGradient(
        W * 0.5,
        H * 0.48,
        Math.min(W, H) * 0.28,
        W * 0.5,
        H * 0.5,
        Math.max(W, H) * 0.72
      );
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(1, 8, 14, 0.52)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    _drawGodRays(ctx, W, H) {
      ctx.save();
      const rays = [
        { x: 0.2, w: 0.14, speed: 0.26, amp: 0.04, a: 0.06 },
        { x: 0.46, w: 0.22, speed: 0.2, amp: 0.05, a: 0.085 },
        { x: 0.72, w: 0.16, speed: 0.31, amp: 0.035, a: 0.055 }
      ];
      for (let i = 0; i < rays.length; i++) {
        const r = rays[i];
        const topX = W * (r.x + Math.sin(this.time * r.speed + i * 2) * r.amp);
        const rayW = W * r.w;
        const grad = ctx.createLinearGradient(topX, 0, topX + rayW * 0.4, H * 0.85);
        grad.addColorStop(0, "rgba(116, 214, 224, " + r.a + ")");
        grad.addColorStop(0.55, "rgba(70, 175, 196, " + (r.a * 0.42).toFixed(3) + ")");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(topX - rayW * 0.35, 0);
        ctx.lineTo(topX + rayW * 0.35, 0);
        ctx.lineTo(topX + rayW * 1.15, H * 0.85);
        ctx.lineTo(topX - rayW * 0.65, H * 0.85);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawBulkheadWall(ctx, W, horizonY) {
      const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      wallGrad.addColorStop(0, "rgba(16, 36, 42, 0.35)");
      wallGrad.addColorStop(0.45, "rgba(28, 22, 16, 0.52)");
      wallGrad.addColorStop(1, "rgba(22, 16, 12, 0.85)");
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, horizonY * 0.16, W, horizonY * 0.84);

      // Vertical timber planks on the bulkhead
      ctx.save();
      ctx.strokeStyle = "rgba(8, 14, 18, 0.5)";
      ctx.lineWidth = 2;
      const plankW = Math.max(46, W / 24);
      for (let x = 0; x < W; x += plankW) {
        ctx.beginPath();
        ctx.moveTo(x, horizonY * 0.16);
        ctx.lineTo(x, horizonY);
        ctx.stroke();
      }

      // Upper horizontal timber beam
      ctx.fillStyle = "#1c120a";
      ctx.fillRect(0, horizonY * 0.14, W, 18);
      ctx.strokeStyle = "rgba(244, 200, 100, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, horizonY * 0.14 + 18);
      ctx.lineTo(W, horizonY * 0.14 + 18);
      ctx.stroke();
      ctx.restore();
    }

    _drawGalleonDoor(ctx, W, horizonY) {
      const doorW = Math.min(390, Math.max(250, W * 0.32));
      const doorH = Math.min(430, horizonY * 0.8);
      const dx = (W - doorW) / 2;
      const dy = horizonY - doorH;
      const archR = doorW * 0.42;

      ctx.save();

      // Doorway stone/timber recess clip path
      const traceArch = function (inset) {
        const x0 = dx + inset;
        const y0 = dy + inset;
        const w = doorW - inset * 2;
        const h = doorH - inset;
        const r = Math.max(10, archR - inset);
        ctx.beginPath();
        ctx.moveTo(x0, y0 + h);
        ctx.lineTo(x0, y0 + r);
        ctx.quadraticCurveTo(x0, y0, x0 + w / 2, y0);
        ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
        ctx.lineTo(x0 + w, y0 + h);
        ctx.closePath();
      };

      // Outer heavy arch frame
      traceArch(-16);
      ctx.fillStyle = "#24160c";
      ctx.fill();
      ctx.strokeStyle = "rgba(200, 145, 50, 0.25)";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Interior corridor revealed when door opens
      ctx.save();
      traceArch(0);
      ctx.clip();

      const openEase = this._easeInOutCubic(this.doorOpenProgress);
      const interior = ctx.createRadialGradient(
        W / 2,
        dy + doorH * 0.48,
        12,
        W / 2,
        dy + doorH * 0.5,
        doorH * 0.72
      );
      interior.addColorStop(0, "rgba(255, 224, 140, " + (0.4 + openEase * 0.6).toFixed(3) + ")");
      interior.addColorStop(0.32, "rgba(74, 212, 180, " + (0.25 + openEase * 0.5).toFixed(3) + ")");
      interior.addColorStop(0.75, "rgba(10, 40, 48, 0.95)");
      interior.addColorStop(1, "rgba(4, 14, 20, 1)");
      ctx.fillStyle = interior;
      ctx.fillRect(dx, dy, doorW, doorH);

      // Perspective corridor planks inside open door
      if (openEase > 0.05) {
        ctx.strokeStyle = "rgba(255, 232, 165, " + (openEase * 0.24).toFixed(3) + ")";
        ctx.lineWidth = 2;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(W / 2 + i * 16, dy + doorH * 0.46);
          ctx.lineTo(W / 2 + i * 75, dy + doorH);
          ctx.stroke();
        }
      }

      // Left and right wooden door leaves (swing outward by sliding/foreshortening)
      const halfW = doorW / 2;
      const leafW = halfW * (1 - openEase * 0.86);

      // Left leaf
      this._drawDoorLeaf(ctx, dx, dy, leafW, doorH, "left");
      // Right leaf
      this._drawDoorLeaf(ctx, dx + doorW - leafW, dy, leafW, doorH, "right");

      // Center seam glow when partially solved or opening
      if (this.lockPinsSolved > 0 || openEase > 0) {
        const seamA = Math.min(0.85, this.lockPinsSolved * 0.14 + openEase * 0.6);
        const seamGrad = ctx.createLinearGradient(W / 2 - 12, 0, W / 2 + 12, 0);
        seamGrad.addColorStop(0, "rgba(59, 232, 160, 0)");
        seamGrad.addColorStop(0.5, "rgba(255, 224, 130, " + seamA.toFixed(3) + ")");
        seamGrad.addColorStop(1, "rgba(59, 232, 160, 0)");
        ctx.fillStyle = seamGrad;
        ctx.fillRect(W / 2 - 12, dy, 24, doorH);
      }

      ctx.restore();

      // Brass Treasure Lock medallion mounted on top of the arch
      const lockCx = W / 2;
      const lockCy = dy + 34;
      const lockOffsetY = -openEase * 12;
      this._drawTreasureLock(ctx, lockCx, lockCy + lockOffsetY, 38);

      ctx.restore();
    }

    _drawDoorLeaf(ctx, x, y, w, h, side) {
      if (w <= 2) return;
      const grad = ctx.createLinearGradient(x, y, x + w, y);
      if (side === "left") {
        grad.addColorStop(0, "#241308");
        grad.addColorStop(0.7, "#472914");
        grad.addColorStop(1, "#331c0d");
      } else {
        grad.addColorStop(0, "#331c0d");
        grad.addColorStop(0.3, "#472914");
        grad.addColorStop(1, "#241308");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Horizontal iron straps
      const strapPositions = [0.22, 0.54, 0.84];
      for (let i = 0; i < strapPositions.length; i++) {
        const sy = y + h * strapPositions[i];
        ctx.fillStyle = "rgba(38, 42, 46, 0.88)";
        ctx.fillRect(x, sy - 9, w, 18);
        ctx.fillStyle = "rgba(180, 145, 92, 0.25)";
        ctx.fillRect(x, sy - 9, w, 2);

        // Rivets
        const rivets = 3;
        for (let r = 0; r < rivets; r++) {
          const rx = x + w * (0.2 + r * 0.3);
          ctx.beginPath();
          ctx.arc(rx, sy, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = "#9c8056";
          ctx.fill();
        }
      }
    }

    _drawTreasureLock(ctx, cx, cy, radius) {
      ctx.save();
      ctx.translate(cx, cy);

      // Glow when pins engaged
      if (this.lockPinsSolved > 0) {
        const pulse = 0.45 + Math.sin(this.time * 4) * 0.25;
        const glowR = radius + 12 + this.lockPinsSolved * 6;
        const glow = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, glowR);
        glow.addColorStop(0, "rgba(59, 232, 160, " + (0.3 * pulse + this.lockPinsSolved * 0.14).toFixed(3) + ")");
        glow.addColorStop(1, "rgba(59, 232, 160, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rotating outer brass gear
      ctx.save();
      ctx.rotate(this.lockSpin);
      ctx.fillStyle = "#8a5c1d";
      const teeth = 10;
      for (let i = 0; i < teeth; i++) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * i) / teeth);
        ctx.fillRect(-5, -radius - 6, 10, 10);
        ctx.restore();
      }
      ctx.restore();

      // Main lock disc
      const discGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, radius);
      discGrad.addColorStop(0, "#ffe494");
      discGrad.addColorStop(0.55, "#c28b2c");
      discGrad.addColorStop(1, "#5c3b10");
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = discGrad;
      ctx.fill();
      ctx.strokeStyle = "#2b1905";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner dark bezel
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = "#142129";
      ctx.fill();

      // Three glowing lock pin gems (one for each puzzle!)
      const gemAngles = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];
      for (let i = 0; i < 3; i++) {
        const a = gemAngles[i] + this.lockUnlockProgress * Math.PI * 0.5;
        const gx = Math.cos(a) * (radius * 0.48);
        const gy = Math.sin(a) * (radius * 0.48);
        const lit = i < this.lockPinsSolved;
        ctx.beginPath();
        ctx.arc(gx, gy, lit ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fillStyle = lit ? "#3be8a0" : "rgba(255, 224, 150, 0.2)";
        if (lit) {
          ctx.shadowColor = "#3be8a0";
          ctx.shadowBlur = 12;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = lit ? "#d2ffed" : "rgba(244, 200, 100, 0.4)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Center keyhole
      ctx.fillStyle = this.lockUnlockProgress > 0.2 ? "#ffe89e" : "#070c10";
      ctx.beginPath();
      ctx.arc(0, -2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-3, 0, 6, 10);

      ctx.restore();
    }

    _drawWoodenDeck(ctx, W, H, horizonY) {
      const deckGrad = ctx.createLinearGradient(0, horizonY, 0, H);
      deckGrad.addColorStop(0, "#241911");
      deckGrad.addColorStop(0.35, "#362214");
      deckGrad.addColorStop(1, "#160d07");
      ctx.fillStyle = deckGrad;
      ctx.fillRect(0, horizonY, W, H - horizonY);

      // Perspective deck planks
      ctx.save();
      ctx.strokeStyle = "rgba(8, 5, 3, 0.58)";
      ctx.lineWidth = 2;
      const numPlanks = 14;
      for (let i = -numPlanks / 2; i <= numPlanks / 2; i++) {
        const topX = W / 2 + i * (W / (numPlanks * 1.45));
        const botX = W / 2 + i * (W / (numPlanks * 0.72));
        ctx.beginPath();
        ctx.moveTo(topX, horizonY);
        ctx.lineTo(botX, H);
        ctx.stroke();
      }

      // Deck horizon trim
      ctx.strokeStyle = "rgba(244, 200, 100, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(W, horizonY);
      ctx.stroke();
      ctx.restore();
    }

    _drawCaustics(ctx, W, H, horizonY) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 6; i++) {
        const phase = this.time * (0.65 + i * 0.08) + i * 1.7;
        const cx = W * (0.12 + i * 0.15 + Math.sin(phase) * 0.04);
        const cy = horizonY + (H - horizonY) * (0.28 + Math.cos(phase * 0.7) * 0.12);
        const rx = 55 + Math.sin(phase * 1.3) * 18;
        const ry = 14 + Math.cos(phase) * 4;
        ctx.fillStyle = "rgba(70, 200, 210, 0.055)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPillarsAndLanterns(ctx, W, H, horizonY) {
      const leftX = Math.max(26, W * 0.08);
      const rightX = W - leftX;
      const pillarW = Math.min(44, Math.max(26, W * 0.036));

      [leftX, rightX].forEach((px, idx) => {
        // Timber pillar
        const pg = ctx.createLinearGradient(px - pillarW / 2, 0, px + pillarW / 2, 0);
        pg.addColorStop(0, "#1c1008");
        pg.addColorStop(0.45, "#422714");
        pg.addColorStop(1, "#180d06");
        ctx.fillStyle = pg;
        ctx.fillRect(px - pillarW / 2, 0, pillarW, horizonY + 18);

        // Coiled rope wrapping
        ctx.strokeStyle = "#8a6d43";
        ctx.lineWidth = 4;
        for (let r = 0; r < 3; r++) {
          const ry = horizonY * 0.62 + r * 8;
          ctx.beginPath();
          ctx.moveTo(px - pillarW / 2 - 2, ry);
          ctx.lineTo(px + pillarW / 2 + 2, ry + 3);
          ctx.stroke();
        }

        // Hanging lantern
        const dir = idx === 0 ? 1 : -1;
        const lx = px + dir * (pillarW * 0.9 + 18);
        const ly = horizonY * 0.34;
        const sway = Math.sin(this.time * 1.4 + idx * 1.8) * 3.5;

        // Iron bracket
        ctx.strokeStyle = "#2b2f33";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px, ly - 24);
        ctx.lineTo(lx, ly - 24);
        ctx.lineTo(lx + sway * 0.4, ly - 8);
        ctx.stroke();

        // Warm lantern halo
        const flicker = 0.88 + Math.sin(this.time * 6.5 + idx * 3) * 0.08 + Math.sin(this.time * 11) * 0.04;
        const halo = ctx.createRadialGradient(lx + sway, ly + 8, 4, lx + sway, ly + 8, 128 * flicker);
        halo.addColorStop(0, "rgba(255, 206, 102, " + (0.42 * flicker).toFixed(3) + ")");
        halo.addColorStop(0.45, "rgba(235, 145, 42, " + (0.14 * flicker).toFixed(3) + ")");
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lx + sway, ly + 8, 128 * flicker, 0, Math.PI * 2);
        ctx.fill();

        // Lantern brass cage
        ctx.save();
        ctx.translate(lx + sway, ly + 8);
        ctx.fillStyle = "#ffd97a";
        ctx.fillRect(-8, -10, 16, 20);
        ctx.strokeStyle = "#3a250e";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-9, -11, 18, 22);
        ctx.fillStyle = "#2d1d0c";
        ctx.beginPath();
        ctx.moveTo(-13, -11);
        ctx.lineTo(0, -21);
        ctx.lineTo(13, -11);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
    }

    _drawProps(ctx, W, H, horizonY) {
      if (W < 640) return; // Keep small mobile view uncluttered

      // Left wooden barrel pair
      const bx = W * 0.17;
      const by = horizonY + 18;
      this._drawBarrel(ctx, bx, by, 34, 52);
      this._drawBarrel(ctx, bx + 40, by + 10, 28, 44);

      // Right treasure chest peeking gold coins
      const cx = W * 0.81;
      const cy = horizonY + 12;
      this._drawTreasureChest(ctx, cx, cy);

      // Scattered gold doubloons
      const coins = [
        [cx - 38, cy + 36, 7],
        [cx - 22, cy + 44, 6],
        [cx + 42, cy + 42, 7],
        [bx + 76, by + 32, 6]
      ];
      for (let i = 0; i < coins.length; i++) {
        ctx.save();
        ctx.fillStyle = "#f2be49";
        ctx.strokeStyle = "#7a5116";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(coins[i][0], coins[i][1], coins[i][2], coins[i][2] * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawBarrel(ctx, cx, bottomY, rx, h) {
      ctx.save();
      const topY = bottomY - h;
      const grad = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
      grad.addColorStop(0, "#241409");
      grad.addColorStop(0.42, "#5e361a");
      grad.addColorStop(1, "#211107");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.78, topY);
      ctx.quadraticCurveTo(cx - rx * 1.12, bottomY - h * 0.5, cx - rx * 0.78, bottomY);
      ctx.lineTo(cx + rx * 0.78, bottomY);
      ctx.quadraticCurveTo(cx + rx * 1.12, bottomY - h * 0.5, cx + rx * 0.78, topY);
      ctx.closePath();
      ctx.fill();

      // Iron hoops
      ctx.strokeStyle = "#2b3036";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.9, topY + h * 0.25);
      ctx.lineTo(cx + rx * 0.9, topY + h * 0.25);
      ctx.moveTo(cx - rx * 0.9, bottomY - h * 0.25);
      ctx.lineTo(cx + rx * 0.9, bottomY - h * 0.25);
      ctx.stroke();

      // Top lid
      ctx.fillStyle = "#3a2211";
      ctx.beginPath();
      ctx.ellipse(cx, topY, rx * 0.78, rx * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.4)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    _drawTreasureChest(ctx, cx, bottomY) {
      ctx.save();
      const w = 78;
      const h = 44;
      const x = cx - w / 2;
      const y = bottomY - h;

      // Subtle gold glow from cracked lid
      const glow = ctx.createRadialGradient(cx, y + 6, 4, cx, y + 6, 48);
      glow.addColorStop(0, "rgba(255, 218, 102, 0.36)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, y + 6, 48, 0, Math.PI * 2);
      ctx.fill();

      // Chest body
      ctx.fillStyle = "#4d2b13";
      ctx.fillRect(x, y + 14, w, h - 14);
      ctx.strokeStyle = "#211106";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y + 14, w, h - 14);

      // Gold coins peeking
      ctx.fillStyle = "#f4c855";
      ctx.fillRect(x + 8, y + 10, w - 16, 6);

      // Slightly ajar arched lid
      ctx.fillStyle = "#5c3418";
      ctx.beginPath();
      ctx.moveTo(x - 2, y + 10);
      ctx.quadraticCurveTo(cx, y - 10, x + w + 2, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Brass straps & clasp
      ctx.fillStyle = "#c89132";
      ctx.fillRect(x + 12, y + 14, 7, h - 14);
      ctx.fillRect(x + w - 19, y + 14, 7, h - 14);
      ctx.fillRect(cx - 6, y + 14, 12, 12);
      ctx.restore();
    }

    _drawKelp(ctx, W, H) {
      ctx.save();
      for (let i = 0; i < this.kelp.length; i++) {
        const k = this.kelp[i];
        const baseX = W * k.x;
        const baseY = H;
        const height = H * k.h;
        const sway = Math.sin(this.time * 1.1 + i * 1.6) * 20;

        ctx.strokeStyle = "hsla(" + k.hue + ", 42%, 22%, 0.65)";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.quadraticCurveTo(baseX + sway * 0.6, baseY - height * 0.5, baseX + sway, baseY - height);
        ctx.stroke();

        for (let b = 1; b <= k.blades; b++) {
          const t = b / (k.blades + 0.5);
          const bx = baseX + sway * t;
          const by = baseY - height * t;
          const side = b % 2 === 0 ? 1 : -1;
          ctx.fillStyle = "hsla(" + k.hue + ", 45%, 24%, 0.55)";
          ctx.beginPath();
          ctx.ellipse(bx + side * 12, by, 13, 5, side * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawMotesAndBubbles(ctx, W, H, alphaScale) {
      ctx.save();

      // Marine snow motes
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const twinkle = 0.6 + Math.sin(this.time * 1.8 + m.phase) * 0.4;
        ctx.fillStyle = "rgba(182, 232, 240, " + (m.alpha * twinkle * alphaScale).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rising bubbles
      for (let i = 0; i < this.bubbles.length; i++) {
        const b = this.bubbles[i];
        const x = (b.x + Math.sin(this.time * b.wobbleFreq + b.phase) * b.wobbleAmp) * W;
        const y = b.y * H;
        const a = b.alpha * alphaScale;
        ctx.strokeStyle = "rgba(188, 240, 250, " + a.toFixed(3) + ")";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(x, y, b.r, 0, Math.PI * 2);
        ctx.stroke();

        // Specular dot
        ctx.fillStyle = "rgba(255, 255, 255, " + (a * 1.35).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(x - b.r * 0.32, y - b.r * 0.32, Math.max(0.8, b.r * 0.22), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }
  }

  window.GalleonAbacus = window.GalleonAbacus || {};
  window.GalleonAbacus.GalleonScene = GalleonScene;
})();
