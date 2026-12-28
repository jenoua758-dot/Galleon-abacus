(function () {
  "use strict";

  const EPS = 0.0001;

  function normalizeAngle(rad) {
    let a = rad % (Math.PI * 2);
    if (a < 0) a += Math.PI * 2;
    return a;
  }

  function reflectVector(dx, dy, nx, ny) {
    // Flip normal if pointing in the same direction as the incident ray (two-sided mirror)
    let dot = dx * nx + dy * ny;
    if (dot > 0) {
      nx = -nx;
      ny = -ny;
      dot = -dot;
    }
    return {
      x: dx - 2 * dot * nx,
      y: dy - 2 * dot * ny
    };
  }

  /**
   * Ray (ox,oy) + t*(dx,dy) [t>=0] vs segment (x1,y1)->(x2,y2) [0<=u<=1]
   * Returns { t, u, x, y } or null.
   */
  function raySegmentIntersect(ox, oy, dx, dy, x1, y1, x2, y2) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-8) return null;

    const qx = x1 - ox;
    const qy = y1 - oy;
    const t = (qx * sy - qy * sx) / denom;
    const u = (qx * dy - qy * dx) / denom;

    if (t > EPS && u >= 0 && u <= 1) {
      return { t, u, x: ox + dx * t, y: oy + dy * t };
    }
    return null;
  }

  /**
   * Ray (ox,oy) + t*(dx,dy) [t>=0] vs circle (cx,cy,r)
   * Returns nearest hit { t, x, y } or null.
   */
  function rayCircleIntersect(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const a = dx * dx + dy * dy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return null;
    const sqrtD = Math.sqrt(disc);
    const t1 = (-b - sqrtD) / (2 * a);
    const t2 = (-b + sqrtD) / (2 * a);
    const t = t1 > EPS ? t1 : t2 > EPS ? t2 : -1;
    if (t <= EPS) return null;
    return { t, x: ox + dx * t, y: oy + dy * t };
  }

  /**
   * Interactive Rotating Mirrors Optics Engine + Underwater Prism Hall Renderer.
   * Coordinates in puzzle definitions are normalized [0..1] inside the chamber box
   * so every puzzle is identical and solvable on desktop, tablet, and mobile screens.
   */
  class MirrorScene {
    constructor() {
      this.width = 1280;
      this.height = 720;
      this.time = 0;

      // Chamber playfield bounds in pixels
      this.chamber = { x: 100, y: 150, w: 1080, h: 480 };

      // Active puzzle entities (normalized definitions converted to pixel space on layout)
      this.emitter = { nx: 0.08, ny: 0.5, dirAngle: 0 };
      this.target = { nx: 0.88, ny: 0.5, nr: 0.042 };
      this.walls = []; // [{ nx1, ny1, nx2, ny2, thickness }]
      this.mirrors = []; // [{ nx, ny, nLen, angle, targetAngle, initialAngle, solutionAngle }]

      this.selectedMirror = 0;
      this.dragMirror = -1;
      this.showHint = false;
      this.locked = false;

      this.lightSegments = []; // [{ x1, y1, x2, y2, hitType }]
      this.hitPoints = []; // [{ x, y, type }]
      this.targetLit = false;
      this.targetCharge = 0; // 0..1
      this.solvedFired = false;

      // Visual state
      this.lockPinsSolved = 0;
      this.totalPins = 3;
      this.doorOpenProgress = 0;
      this.targetDoorOpen = 0;
      this.lightBurst = 0;
      this.motes = [];
      this.sparkles = [];

      this.onSolve = null;
      this.onRotateSound = null;
      this.onBeamStateChange = null;
      this._lastReportedLit = false;
      this._lastSoundMs = 0;

      this._initParticles();
    }

    _initParticles() {
      this.motes = [];
      for (let i = 0; i < 44; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.8 + Math.random() * 1.9,
          vx: (Math.random() - 0.5) * 0.012,
          vy: -0.005 + Math.random() * 0.01,
          alpha: 0.14 + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    resize(w, h) {
      this.width = w;
      this.height = h;
      const isNarrow = w <= 820;
      const topSafe = isNarrow ? 210 : 168;
      const bottomSafe = isNarrow ? 76 : 74;
      const sidePad = Math.max(22, Math.min(84, w * 0.055));

      const availW = Math.max(260, w - sidePad * 2);
      const availH = Math.max(240, h - topSafe - bottomSafe);

      // Keep chamber aspect ratio around 16:9 / 1.9:1 for predictable reflection angles
      const idealAspect = 1.95;
      let cw = availW;
      let ch = cw / idealAspect;
      if (ch > availH) {
        ch = availH;
        cw = ch * idealAspect;
      }

      this.chamber = {
        x: (w - cw) / 2,
        y: topSafe + (availH - ch) / 2,
        w: cw,
        h: ch
      };

      this.computeLightPath();
    }

    loadPuzzle(puzzleDef) {
      this.emitter = { ...puzzleDef.emitter };
      this.target = { ...puzzleDef.target };
      this.walls = (puzzleDef.walls || []).map((w) => ({ ...w }));
      this.mirrors = (puzzleDef.mirrors || []).map((m) => {
        const initRad = (m.initialDeg * Math.PI) / 180;
        return {
          nx: m.nx,
          ny: m.ny,
          nLen: m.nLen || 0.14,
          angle: initRad,
          targetAngle: initRad,
          initialAngle: initRad,
          solutionAngle: typeof m.solutionDeg === "number" ? (m.solutionDeg * Math.PI) / 180 : null
        };
      });

      this.selectedMirror = 0;
      this.dragMirror = -1;
      this.showHint = false;
      this.locked = false;
      this.targetLit = false;
      this.targetCharge = 0;
      this.solvedFired = false;
      this._lastReportedLit = false;

      this.computeLightPath();
    }

    resetMirrors() {
      for (let i = 0; i < this.mirrors.length; i++) {
        this.mirrors[i].targetAngle = this.mirrors[i].initialAngle;
      }
      this.targetCharge = 0;
      this.solvedFired = false;
      this.computeLightPath();
    }

    setHintVisible(visible) {
      this.showHint = Boolean(visible);
    }

    setLockPinsSolved(count) {
      this.lockPinsSolved = Math.max(0, Math.min(this.totalPins, count));
    }

    triggerUnlockSequence() {
      this.targetDoorOpen = 1;
      this.lightBurst = 1;
      const tPos = this._toPx(this.target.nx, this.target.ny);
      this.spawnSparkles(tPos.x, tPos.y, 52, "#ffe07d");
    }

    resetDoor() {
      this.lockPinsSolved = 0;
      this.doorOpenProgress = 0;
      this.targetDoorOpen = 0;
      this.lightBurst = 0;
      this.targetCharge = 0;
      this.solvedFired = false;
    }

    spawnSparkles(cx, cy, count, color) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 55 + Math.random() * 210;
        this.sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          life: 0.7 + Math.random() * 0.75,
          maxLife: 1.45,
          size: 2 + Math.random() * 3.8,
          color: color || "#ffe388"
        });
      }
    }

    _toPx(nx, ny) {
      return {
        x: this.chamber.x + nx * this.chamber.w,
        y: this.chamber.y + ny * this.chamber.h
      };
    }

    _getMirrorSegment(m) {
      const c = this._toPx(m.nx, m.ny);
      const halfLen = (m.nLen * Math.min(this.chamber.w, this.chamber.h)) * 0.55;
      const cos = Math.cos(m.angle);
      const sin = Math.sin(m.angle);
      return {
        cx: c.x,
        cy: c.y,
        halfLen,
        x1: c.x - cos * halfLen,
        y1: c.y - sin * halfLen,
        x2: c.x + cos * halfLen,
        y2: c.y + sin * halfLen,
        nx: -sin,
        ny: cos
      };
    }

    /**
     * Exact raycasting through the chamber: checks mirrors, obstacle walls,
     * target crystal receptor, and outer chamber boundaries.
     */
    computeLightPath() {
      const C = this.chamber;
      const start = this._toPx(this.emitter.nx, this.emitter.ny);
      const dirRad = (this.emitter.dirAngle * Math.PI) / 180;
      let ox = start.x;
      let oy = start.y;
      let dx = Math.cos(dirRad);
      let dy = Math.sin(dirRad);

      const tPos = this._toPx(this.target.nx, this.target.ny);
      const tRadius = Math.max(16, this.target.nr * Math.min(C.w, C.h));

      // Chamber boundary segments
      const bounds = [
        { x1: C.x, y1: C.y, x2: C.x + C.w, y2: C.y },
        { x1: C.x + C.w, y1: C.y, x2: C.x + C.w, y2: C.y + C.h },
        { x1: C.x + C.w, y1: C.y + C.h, x2: C.x, y2: C.y + C.h },
        { x1: C.x, y1: C.y + C.h, x2: C.x, y2: C.y }
      ];

      this.lightSegments = [];
      this.hitPoints = [];
      this.targetLit = false;

      const maxBounces = 12;
      let lastMirrorIdx = -1;

      for (let bounce = 0; bounce < maxBounces; bounce++) {
        let best = null;

        // 1. Check mirrors
        for (let i = 0; i < this.mirrors.length; i++) {
          if (i === lastMirrorIdx) continue;
          const seg = this._getMirrorSegment(this.mirrors[i]);
          const hit = raySegmentIntersect(ox, oy, dx, dy, seg.x1, seg.y1, seg.x2, seg.y2);
          if (hit && (!best || hit.t < best.t)) {
            best = { type: "mirror", index: i, seg, ...hit };
          }
        }

        // 2. Check stone obstacle walls
        for (let i = 0; i < this.walls.length; i++) {
          const w = this.walls[i];
          const p1 = this._toPx(w.nx1, w.ny1);
          const p2 = this._toPx(w.nx2, w.ny2);
          const hit = raySegmentIntersect(ox, oy, dx, dy, p1.x, p1.y, p2.x, p2.y);
          if (hit && (!best || hit.t < best.t)) {
            best = { type: "wall", ...hit };
          }
        }

        // 3. Check target crystal receptor
        const tHit = rayCircleIntersect(ox, oy, dx, dy, tPos.x, tPos.y, tRadius);
        if (tHit && (!best || tHit.t < best.t)) {
          best = { type: "target", ...tHit };
        }

        // 4. Check chamber outer walls
        for (let i = 0; i < bounds.length; i++) {
          const b = bounds[i];
          const hit = raySegmentIntersect(ox, oy, dx, dy, b.x1, b.y1, b.x2, b.y2);
          if (hit && (!best || hit.t < best.t)) {
            best = { type: "bound", ...hit };
          }
        }

        if (!best) break;

        this.lightSegments.push({
          x1: ox,
          y1: oy,
          x2: best.x,
          y2: best.y,
          hitType: best.type
        });
        this.hitPoints.push({ x: best.x, y: best.y, type: best.type });

        if (best.type === "target") {
          this.targetLit = true;
          break;
        }
        if (best.type === "wall" || best.type === "bound") {
          break;
        }

        // Reflect accurately off mirror normal
        const refl = reflectVector(dx, dy, best.seg.nx, best.seg.ny);
        const len = Math.hypot(refl.x, refl.y) || 1;
        dx = refl.x / len;
        dy = refl.y / len;
        ox = best.x + dx * 0.6;
        oy = best.y + dy * 0.6;
        lastMirrorIdx = best.index;
      }

      if (this.targetLit !== this._lastReportedLit) {
        this._lastReportedLit = this.targetLit;
        if (typeof this.onBeamStateChange === "function") {
          this.onBeamStateChange(this.targetLit);
        }
      }
    }

    hitTestMirror(px, py) {
      let closest = -1;
      let bestDist = Infinity;
      for (let i = 0; i < this.mirrors.length; i++) {
        const seg = this._getMirrorSegment(this.mirrors[i]);
        const d = Math.hypot(px - seg.cx, py - seg.cy);
        const hitRadius = Math.max(46, seg.halfLen + 18);
        if (d <= hitRadius && d < bestDist) {
          bestDist = d;
          closest = i;
        }
      }
      return closest;
    }

    handlePointerDown(px, py) {
      if (this.locked) return false;
      const idx = this.hitTestMirror(px, py);
      if (idx === -1) return false;

      this.selectedMirror = idx;
      this.dragMirror = idx;
      this._aimMirrorAtPoint(idx, px, py);
      return true;
    }

    handlePointerMove(px, py) {
      if (this.dragMirror === -1 || this.locked) return false;
      this._aimMirrorAtPoint(this.dragMirror, px, py);
      return true;
    }

    handlePointerUp() {
      if (this.dragMirror === -1) return false;
      this.dragMirror = -1;
      return true;
    }

    _aimMirrorAtPoint(idx, px, py) {
      const m = this.mirrors[idx];
      if (!m) return;
      const c = this._toPx(m.nx, m.ny);
      const dist = Math.hypot(px - c.x, py - c.y);
      if (dist < 6) return;
      const desired = Math.atan2(py - c.y, px - c.x);

      // Compute shortest angular delta so rotation is always smooth across -PI/PI
      let delta = desired - m.targetAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      m.targetAngle += delta;

      const now = performance.now();
      if (Math.abs(delta) > 0.08 && now - this._lastSoundMs > 95) {
        this._lastSoundMs = now;
        if (typeof this.onRotateSound === "function") {
          this.onRotateSound();
        }
      }
    }

    selectNextMirror(dir) {
      if (this.mirrors.length === 0) return false;
      this.selectedMirror = (this.selectedMirror + dir + this.mirrors.length) % this.mirrors.length;
      return true;
    }

    rotateSelectedMirror(deltaDeg) {
      if (this.locked) return false;
      const m = this.mirrors[this.selectedMirror];
      if (!m) return false;
      m.targetAngle += (deltaDeg * Math.PI) / 180;
      const now = performance.now();
      if (now - this._lastSoundMs > 75) {
        this._lastSoundMs = now;
        if (typeof this.onRotateSound === "function") {
          this.onRotateSound();
        }
      }
      return true;
    }

    getSelectedMirrorDegrees() {
      const m = this.mirrors[this.selectedMirror];
      if (!m) return 0;
      return Math.round((normalizeAngle(m.angle) * 180) / Math.PI) % 180;
    }

    update(dt) {
      this.time += dt;

      // Smoothly interpolate mirror angles & recompute reflection path
      let moved = false;
      const lerp = 1 - Math.exp(-16 * dt);
      for (let i = 0; i < this.mirrors.length; i++) {
        const m = this.mirrors[i];
        const diff = m.targetAngle - m.angle;
        if (Math.abs(diff) > 0.0005) {
          m.angle += diff * lerp;
          moved = true;
        } else {
          m.angle = m.targetAngle;
        }
      }
      if (moved) {
        this.computeLightPath();
      }

      // Charge target crystal smoothly when illuminated
      if (!this.locked && !this.solvedFired) {
        if (this.targetLit) {
          this.targetCharge = Math.min(1, this.targetCharge + dt * 2.1);
          if (this.targetCharge >= 1) {
            this.solvedFired = true;
            this.locked = true;
            const tp = this._toPx(this.target.nx, this.target.ny);
            this.spawnSparkles(tp.x, tp.y, 32, "#58f5b8");
            if (typeof this.onSolve === "function") {
              this.onSolve();
            }
          }
        } else {
          this.targetCharge = Math.max(0, this.targetCharge - dt * 1.6);
        }
      }

      if (this.targetDoorOpen > 0) {
        this.doorOpenProgress = Math.min(1, this.doorOpenProgress + dt * 0.65);
      }

      if (this.lightBurst > 0) {
        this.lightBurst = Math.max(0, this.lightBurst - dt * 0.42);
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
        s.vx *= Math.exp(-2.1 * dt);
        s.vy += 32 * dt;
        s.life -= dt;
        if (s.life <= 0) {
          this.sparkles.splice(i, 1);
        }
      }
    }

    renderBackground(ctx) {
      const W = this.width;
      const H = this.height;
      const C = this.chamber;

      // 1. Deep underwater prism hall backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#051924");
      bg.addColorStop(0.5, "#07212e");
      bg.addColorStop(1, "#030e14");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 2. Chamber floor & stone border frame
      const chGrad = ctx.createRadialGradient(
        C.x + C.w * 0.5,
        C.y + C.h * 0.5,
        24,
        C.x + C.w * 0.5,
        C.y + C.h * 0.5,
        Math.max(C.w, C.h) * 0.65
      );
      chGrad.addColorStop(0, "rgba(18, 52, 66, 0.92)");
      chGrad.addColorStop(1, "rgba(6, 18, 26, 0.96)");
      ctx.fillStyle = chGrad;
      ctx.fillRect(C.x, C.y, C.w, C.h);

      // Subtle nautical coordinate grid inside chamber
      ctx.save();
      ctx.strokeStyle = "rgba(140, 210, 224, 0.06)";
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        const gx = C.x + (C.w * i) / 8;
        ctx.beginPath();
        ctx.moveTo(gx, C.y);
        ctx.lineTo(gx, C.y + C.h);
        ctx.stroke();
      }
      for (let j = 1; j < 4; j++) {
        const gy = C.y + (C.h * j) / 4;
        ctx.beginPath();
        ctx.moveTo(C.x, gy);
        ctx.lineTo(C.x + C.w, gy);
        ctx.stroke();
      }
      ctx.restore();

      // Ornate brass-and-stone outer chamber boundary
      ctx.strokeStyle = "#5c3b19";
      ctx.lineWidth = 10;
      ctx.strokeRect(C.x - 5, C.y - 5, C.w + 10, C.h + 10);
      ctx.strokeStyle = "rgba(244, 200, 100, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(C.x, C.y, C.w, C.h);

      // 3. Stone obstacle walls
      this._drawWalls(ctx);

      // 4. Target crystal receptor
      this._drawTarget(ctx);

      // 5. Light beam emitter
      this._drawEmitter(ctx);

      // 6. Dynamic reflected light beam
      this._drawLightBeam(ctx);

      // 7. Interactive rotating mirrors
      this._drawMirrors(ctx);

      // 8. Ambient motes
      this._drawMotes(ctx, W, H, 0.45);
    }

    renderForeground(ctx) {
      const W = this.width;
      const H = this.height;

      if (this.lightBurst > 0) {
        const g = ctx.createRadialGradient(
          W * 0.5,
          H * 0.5,
          12,
          W * 0.5,
          H * 0.5,
          Math.max(W, H) * 0.62
        );
        g.addColorStop(0, "rgba(255, 224, 128, " + (this.lightBurst * 0.36).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(59, 232, 160, " + (this.lightBurst * 0.16).toFixed(3) + ")");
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
    }

    _drawWalls(ctx) {
      ctx.save();
      for (let i = 0; i < this.walls.length; i++) {
        const w = this.walls[i];
        const p1 = this._toPx(w.nx1, w.ny1);
        const p2 = this._toPx(w.nx2, w.ny2);
        ctx.lineCap = "round";
        ctx.strokeStyle = "#111a20";
        ctx.lineWidth = (w.thickness || 16) + 4;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        ctx.strokeStyle = "#3a4d57";
        ctx.lineWidth = w.thickness || 16;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        ctx.strokeStyle = "rgba(244, 200, 100, 0.28)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawEmitter(ctx) {
      const p = this._toPx(this.emitter.nx, this.emitter.ny);
      const rad = (this.emitter.dirAngle * Math.PI) / 180;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(rad);

      // Lantern halo
      const glow = ctx.createRadialGradient(8, 0, 2, 8, 0, 46);
      glow.addColorStop(0, "rgba(255, 224, 128, 0.55)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(8, 0, 46, 0, Math.PI * 2);
      ctx.fill();

      // Brass emitter housing
      ctx.fillStyle = "#5c3b16";
      ctx.strokeStyle = "#f4c864";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lens nozzle
      ctx.fillStyle = "#fff2bd";
      ctx.beginPath();
      ctx.moveTo(10, -8);
      ctx.lineTo(22, -4);
      ctx.lineTo(22, 4);
      ctx.lineTo(10, 8);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    _drawTarget(ctx) {
      const p = this._toPx(this.target.nx, this.target.ny);
      const r = Math.max(16, this.target.nr * Math.min(this.chamber.w, this.chamber.h));
      const pulse = 0.75 + Math.sin(this.time * 4.5) * 0.25;

      ctx.save();

      // Outer crystal glow
      const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, r * (this.targetLit ? 2.8 : 1.7));
      if (this.targetLit) {
        glow.addColorStop(0, "rgba(59, 232, 160, 0.72)");
        glow.addColorStop(0.45, "rgba(255, 224, 130, 0.32)");
      } else {
        glow.addColorStop(0, "rgba(86, 207, 225, " + (0.28 * pulse).toFixed(3) + ")");
      }
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * (this.targetLit ? 2.8 : 1.7), 0, Math.PI * 2);
      ctx.fill();

      // Charge progress ring
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2);
      ctx.stroke();

      if (this.targetCharge > 0) {
        ctx.strokeStyle = "#3be8a0";
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.targetCharge);
        ctx.stroke();
      }

      // Faceted crystal receptor body
      ctx.fillStyle = this.targetLit ? "#6effc9" : "#22576b";
      ctx.strokeStyle = this.targetLit ? "#fff5c8" : "#7ce3f2";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
        const px = p.x + Math.cos(a) * r * 0.85;
        const py = p.y + Math.sin(a) * r * 0.85;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    _drawLightBeam(ctx) {
      if (!this.lightSegments.length) return;
      ctx.save();
      ctx.lineCap = "round";

      // Wide volumetric bloom pass
      for (let i = 0; i < this.lightSegments.length; i++) {
        const s = this.lightSegments[i];
        ctx.strokeStyle = this.targetLit
          ? "rgba(88, 245, 184, 0.28)"
          : "rgba(255, 214, 102, 0.26)";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      }

      // Mid glow pass
      for (let i = 0; i < this.lightSegments.length; i++) {
        const s = this.lightSegments[i];
        ctx.strokeStyle = this.targetLit
          ? "rgba(182, 255, 224, 0.65)"
          : "rgba(255, 230, 148, 0.65)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      }

      // Bright core beam
      for (let i = 0; i < this.lightSegments.length; i++) {
        const s = this.lightSegments[i];
        ctx.strokeStyle = "#fffdf0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      }

      // Impact flares
      for (let i = 0; i < this.hitPoints.length; i++) {
        const hp = this.hitPoints[i];
        const color = hp.type === "target" ? "#3be8a0" : "#ffe896";
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, hp.type === "mirror" ? 5.5 : 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawMirrors(ctx) {
      for (let i = 0; i < this.mirrors.length; i++) {
        const m = this.mirrors[i];
        const seg = this._getMirrorSegment(m);
        const isSelected = i === this.selectedMirror && !this.locked;

        ctx.save();

        // Optional hint dashed line showing approximate target angle
        if (this.showHint && m.solutionAngle !== null) {
          ctx.save();
          ctx.translate(seg.cx, seg.cy);
          ctx.rotate(m.solutionAngle);
          ctx.setLineDash([6, 5]);
          ctx.strokeStyle = "rgba(88, 245, 184, 0.78)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-seg.halfLen - 8, 0);
          ctx.lineTo(seg.halfLen + 8, 0);
          ctx.stroke();
          ctx.restore();
        }

        // Selection rotation ring
        if (isSelected) {
          ctx.strokeStyle = "rgba(244, 200, 100, 0.45)";
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(seg.cx, seg.cy, seg.halfLen + 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Mirror brass backing bar
        ctx.lineCap = "round";
        ctx.strokeStyle = isSelected ? "#f4c864" : "#9c6d27";
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Reflective silver-cyan mirror glass surface
        ctx.strokeStyle = "#dffaff";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Pivot brass cap
        ctx.fillStyle = isSelected ? "#ffe79b" : "#c89132";
        ctx.strokeStyle = "#2b1906";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(seg.cx, seg.cy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Small angle label below selected mirror
        if (isSelected) {
          const deg = Math.round((normalizeAngle(m.angle) * 180) / Math.PI) % 180;
          ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#ffe596";
          ctx.fillText(deg + "°", seg.cx, seg.cy + seg.halfLen + 26);
        }

        ctx.restore();
      }
    }

    _drawMotes(ctx, W, H, alphaScale) {
      ctx.save();
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const tw = 0.6 + Math.sin(this.time * 1.9 + m.phase) * 0.4;
        ctx.fillStyle = "rgba(182, 232, 244, " + (m.alpha * tw * alphaScale).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  window.GalleonAbacus = window.GalleonAbacus || {};
  window.GalleonAbacus.MirrorScene = MirrorScene;
  // Expose math helpers for independent unit testing
  window.GalleonAbacus.MirrorMath = {
    reflectVector,
    raySegmentIntersect,
    rayCircleIntersect
  };
})();
