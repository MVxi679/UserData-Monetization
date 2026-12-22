// ============================================================
// FUTURISTIC 3D CINEMATIC ENGINE & 10 STORYTELLING SCENES
// Pure HTML5 Canvas 3D projection, volumetric lighting, particles
// Internal resolution: 1920 x 1080 widescreen (16:9)
// ============================================================

const W = 1920;
const H = 1080;
const CX = W * 0.5;
const CY = H * 0.5;

// ---------- 3D Math Utilities ----------
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

function rotY(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
}
function rotX(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
}
function project(p, fov = 860, camZ = 0, ox = CX, oy = CY) {
  const z = p.z - camZ;
  if (z <= 12) return null;
  const s = fov / z;
  return { x: ox + p.x * s, y: oy + p.y * s, s, z };
}

// ---------- Deterministic Ambient Data ----------
const rng = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const r0 = rng(4219);
const PARTICLES = Array.from({ length: 180 }, () => ({
  x: (r0() - 0.5) * 2600,
  y: (r0() - 0.5) * 1400,
  z: r0() * 2200 + 80,
  size: r0() * 2.4 + 0.6,
  speed: r0() * 0.6 + 0.25,
  hue: r0() > 0.72 ? "red" : (r0() > 0.45 ? "blue" : "white")
}));

const BUILDINGS = Array.from({ length: 44 }, (_, i) => {
  const side = i % 2 === 0 ? -1 : 1;
  const depth = 300 + Math.floor(i / 2) * 85 + r0() * 60;
  const w = 70 + r0() * 140;
  const h = 240 + r0() * 620;
  const x = side * (220 + r0() * 980);
  const windows = Array.from({ length: 16 }, () => ({
    rx: r0() * 0.8 + 0.1,
    ry: r0() * 0.82 + 0.08,
    color: r0() > 0.72 ? "#ff2e4c" : (r0() > 0.4 ? "#00c8ff" : "#dbeafe"),
    alpha: r0() * 0.55 + 0.15
  }));
  return { x, w, h, z: depth, windows };
}).sort((a, b) => b.z - a.z);

const CONTACT_NODES = Array.from({ length: 24 }, (_, i) => {
  const phi = Math.acos(1 - 2 * (i + 0.5) / 24);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  const rad = 115 + (r0() - 0.5) * 20;
  return {
    x: rad * Math.sin(phi) * Math.cos(theta),
    y: rad * Math.cos(phi),
    z: rad * Math.sin(phi) * Math.sin(theta)
  };
});

const PHONE_STREAMS = Array.from({ length: 95 }, () => ({
  angle: r0() * Math.PI * 2,
  offset: r0(),
  radius: 16 + r0() * 120,
  speed: 0.25 + r0() * 0.55,
  color: r0() > 0.65 ? "#ff2e4c" : (r0() > 0.3 ? "#00c8ff" : "#00e699")
}));

// ---------- Shared Atmosphere Helpers ----------
const musicMotion = { level: 0, pulse: 0, figureTime: 0 };

function beginFigure(ctx, x, y) {
  const beat = musicMotion.pulse;
  const scale = 1 + 0.085 * beat;
  ctx.save();
  ctx.translate(x, y - 28 * beat);
  ctx.scale(scale, scale);
  ctx.translate(-x, -y);
}

function drawDeepBackground(ctx, tint = "red", intensity = 0.2) {
  intensity = Math.min(0.95, intensity + 0.07 * musicMotion.level + 0.88 * musicMotion.pulse);
  ctx.fillStyle = "#030407";
  ctx.fillRect(0, 0, W, H);
  const g1 = ctx.createRadialGradient(CX, CY * 0.85, 60, CX, CY, 1180);
  if (tint === "red") {
    g1.addColorStop(0, `rgba(255, 36, 70, ${intensity})`);
    g1.addColorStop(0.55, "rgba(18, 12, 26, 0.22)");
  } else if (tint === "blue") {
    g1.addColorStop(0, `rgba(0, 195, 255, ${intensity})`);
    g1.addColorStop(0.55, "rgba(8, 20, 38, 0.24)");
  } else {
    g1.addColorStop(0, `rgba(0, 230, 153, ${intensity})`);
    g1.addColorStop(0.55, "rgba(6, 26, 28, 0.28)");
  }
  g1.addColorStop(1, "rgba(2, 3, 6, 0)");
  const halo = tint === "red" ? "255,36,70" : tint === "blue" ? "0,195,255" : "0,230,153";
  g1.addColorStop(0.38, `rgba(${halo}, ${0.04 + 0.36 * musicMotion.pulse})`);
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);
}

function drawPerspectiveGrid(ctx, t, color = "rgba(0, 200, 255, 0.16)", horizonY = H * 0.62, speed = 80) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  for (let i = -18; i <= 18; i++) {
    const spread = i * 110;
    ctx.beginPath();
    ctx.moveTo(CX + spread * 0.08, horizonY);
    ctx.lineTo(CX + spread * 1.9, H + 40);
    ctx.stroke();
  }
  const offset = (t * speed) % 80;
  for (let j = 0; j < 14; j++) {
    const z = j * 80 + (80 - offset);
    const p = 1 / (1 + z * 0.0045);
    const y = lerp(horizonY, H + 40, Math.pow(p, 1.35));
    ctx.globalAlpha = clamp(p * 1.15, 0.05, 0.65);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, t, driftZ = 1.0, opacity = 0.75) {
  ctx.save();
  opacity *= 1 + 0.3 * musicMotion.level;
  for (const pt of PARTICLES) {
    let z = ((pt.z - t * 65 * pt.speed * driftZ) % 2200 + 2200) % 2200 + 40;
    const p = project({ x: pt.x, y: pt.y, z }, 880, 0);
    if (!p) continue;
    if (p.x < -30 || p.x > W + 30 || p.y < -30 || p.y > H + 30) continue;
    const a = clamp((1 - z / 2200) * opacity, 0, 0.9);
    const rad = clamp(pt.size * p.s * 1.9, 0.6, 5.5);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.hue === "red" ? "#ff2e4c" : (pt.hue === "blue" ? "#00c8ff" : "#e6f2ff");
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad * (1 + 0.45 * musicMotion.pulse), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGlowCircle(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// ---------- All 10 Animated 3D Slides (100% Original Content Preserved) ----------
const SCENES = [
  {
    id: 1,
    title: "User Data Monetization",
    transition: "lens",
    overlay: () => `
      <div class="scene-ui layout-center">
        <div class="eyebrow red">A Cinematic Investigation</div>
        <h1 class="hero-title">User Data<br/><span class="accent-red">Monetization</span></h1>
        <p class="lead" style="text-align:center;font-size:clamp(1.2rem,2vw,1.9rem);margin-top:20px;color:#fff;">
          The Hidden Cost of <span class="accent-red">"Free"</span>
        </p>
        <p style="text-align:center;font-size:clamp(0.85rem,1.15vw,1.1rem);line-height:1.6;margin-top:28px;color:#dbeafe;letter-spacing:0.08em;">
          MUKESH VARDHAN S &nbsp;|&nbsp; 26ITR083 &nbsp;|&nbsp; IT-B
        </p>
      </div>
    `,
    render(ctx, t, p, exitP) {
      const zoom = 1 + Math.pow(exitP, 2.0) * 5.0;
      drawDeepBackground(ctx, "red", 0.22 + exitP * 0.35);

      ctx.save();
      ctx.translate(CX, CY);
      ctx.scale(zoom, zoom);
      ctx.translate(-CX, -CY);

      const camDriftX = Math.sin(t * 0.28) * 35;
      for (const b of BUILDINGS) {
        const z = b.z - Math.min(p, 1) * 120;
        const proj = project({ x: b.x + camDriftX, y: 260, z }, 900, 0, CX, H * 0.6);
        if (!proj) continue;
        const bw = b.w * proj.s;
        const bh = b.h * proj.s;
        const bx = proj.x - bw * 0.5;
        const by = proj.y - bh;
        const fog = clamp(1 - z / 2400, 0.14, 0.95);
        ctx.fillStyle = "rgba(10, 14, 24, 0.95)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = `rgba(0, 200, 255, ${0.14 * fog})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, bw, bh);
        for (const win of b.windows) {
          ctx.fillStyle = win.color;
          ctx.globalAlpha = win.alpha * fog * (0.75 + 0.25 * Math.sin(t * 1.4 + win.rx * 12));
          ctx.fillRect(bx + win.rx * bw, by + win.ry * bh, Math.max(2, bw * 0.08), Math.max(2, bh * 0.018));
        }
        ctx.globalAlpha = 1;
      }

      drawPerspectiveGrid(ctx, t, "rgba(255, 46, 76, 0.14)", H * 0.62, 60);

      const camX = CX + Math.sin(t * 0.45) * 42;
      const camY = H * 0.3 + Math.sin(t * 0.6) * 8 - (1 - easeOutCubic(clamp(p * 1.8, 0, 1))) * 90;
      const sweep = Math.sin(t * 0.72) * 0.48;

      ctx.save();
      ctx.translate(camX, camY);
      ctx.rotate(sweep);
      const beamG = ctx.createLinearGradient(0, 0, 0, 920);
      beamG.addColorStop(0, "rgba(255, 46, 76, 0.46)");
      beamG.addColorStop(0.35, "rgba(255, 46, 76, 0.14)");
      beamG.addColorStop(1, "rgba(255, 46, 76, 0)");
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(26, 0);
      ctx.lineTo(440, 920);
      ctx.lineTo(-440, 920);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(camX, camY);
      ctx.fillStyle = "#0b0e15";
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-135, -92, 270, 148, 28);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#07090e";
      ctx.fillRect(-18, -220, 36, 132);

      const lensOffsetX = Math.sin(t * 0.72) * 26;
      const lensY = -14;
      drawGlowCircle(ctx, lensOffsetX, lensY, 135, "rgba(255, 46, 76, 0.42)");
      [72, 54, 38, 22].forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(lensOffsetX, lensY, r, 0, Math.PI * 2);
        ctx.fillStyle = idx % 2 === 0 ? "#0d121d" : "#18080e";
        ctx.fill();
        ctx.strokeStyle = idx === 3 ? "#ff2e4c" : "rgba(255, 46, 76, 0.45)";
        ctx.lineWidth = idx === 0 ? 4 : 2;
        ctx.stroke();
      });

      drawGlowCircle(ctx, lensOffsetX, lensY, 26, "rgba(255, 46, 76, 0.95)");
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(lensOffsetX - 6, lensY - 6, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(0, 200, 255, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(lensOffsetX, lensY, 94, t * 0.6, t * 0.6 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.restore();

      drawParticles(ctx, t, 1.0, 0.65);
    }
  },
  {
    id: 2,
    title: 'The Illusion of "Free"',
    transition: "push",
    overlay: () => `
      <div class="scene-ui layout-right">
        <div class="inner">
          <div class="eyebrow blue">The Illusion</div>
          <h2 class="section-title">The Illusion of <span class="accent-red">"Free"</span></h2>
          <div class="holo-grid" style="grid-template-columns:1fr;gap:16px;margin-top:24px;">
            <div class="holo-card blue">
              <div class="holo-tag">01 / The Promise</div>
              <h3>The Promise</h3>
              <p>A student utility app promises seamless productivity.</p>
            </div>
            <div class="holo-card emerald">
              <div class="holo-tag">02 / Zero Friction</div>
              <h3>Zero Friction</h3>
              <p>Zero cost. Download and go.</p>
            </div>
            <div class="holo-card">
              <div class="holo-tag">03 / Hidden Exchange</div>
              <h3>The Real Price?</h3>
              <p>What is actually being exchanged when you tap "Install"?</p>
            </div>
          </div>
        </div>
      </div>
    `,
    render(ctx, t, p, exitP) {
      drawDeepBackground(ctx, "blue", 0.2);
      drawPerspectiveGrid(ctx, t, "rgba(0, 200, 255, 0.14)", H * 0.72, 48);
      const ambientTime = t;
      t = musicMotion.figureTime;
      beginFigure(ctx, W * 0.26, CY);

      const px = W * 0.26;
      const py = H * 0.52 + Math.sin(t * 1.1) * 14;
      const tilt = Math.sin(t * 0.55) * 0.14 - 0.18;
      const zoom = 1 + exitP * 1.4;

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(zoom, zoom);
      ctx.rotate(tilt);

      drawGlowCircle(ctx, -40, 20, 340, "rgba(0, 195, 255, 0.18)");
      drawGlowCircle(ctx, 20, -40, 220, "rgba(255, 46, 76, 0.16)");

      for (const st of PHONE_STREAMS) {
        const prog = (t * st.speed + st.offset) % 1;
        const sx = Math.sin(st.angle + prog * 3.5) * (35 + prog * 180);
        const sy = 40 - prog * 560;
        const a = Math.sin(prog * Math.PI);
        ctx.globalAlpha = a * 0.88;
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.arc(sx, sy, 2 + prog * 3.5, 0, Math.PI * 2);
        ctx.fill();
        if (prog > 0.2 && prog < 0.85) {
          ctx.strokeStyle = st.color;
          ctx.globalAlpha = a * 0.25;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx * 0.65, sy + 28);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#080c14";
      ctx.strokeStyle = "rgba(0, 200, 255, 0.65)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-118, -210, 236, 420, 34);
      ctx.fill();
      ctx.stroke();

      const sg = ctx.createLinearGradient(-100, -190, 100, 190);
      sg.addColorStop(0, "rgba(0, 200, 255, 0.28)");
      sg.addColorStop(0.5, "rgba(8, 16, 32, 0.92)");
      sg.addColorStop(1, "rgba(255, 46, 76, 0.28)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.roundRect(-102, -192, 204, 384, 24);
      ctx.fill();

      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "700 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("STUDENT UTILITY", 0, -90);
      ctx.fillStyle = "#00e699";
      ctx.font = "700 18px monospace";
      ctx.fillText("PRICE: $0.00", 0, -56);

      const pulse = 1 + Math.sin(t * 3.2) * 0.04;
      ctx.save();
      ctx.translate(0, 22);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "rgba(0, 200, 255, 0.22)";
      ctx.strokeStyle = "#00c8ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-72, -26, 144, 52, 26);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 16px monospace";
      ctx.fillText("INSTALL", 0, 6);
      ctx.restore();

      ctx.fillStyle = `rgba(255, 46, 76, ${0.45 + 0.45 * Math.sin(t * 4)})`;
      ctx.font = "600 13px monospace";
      ctx.fillText("EXTRACTING DATA…", 0, 125);

      ctx.restore();
      ctx.restore();
      drawParticles(ctx, ambientTime, 1.3, 0.65);
    }
  },
  {
    id: 3,
    title: "What They're Actually Collecting",
    transition: "push",
    overlay: () => `
      <div class="scene-ui layout-top-bar">
        <div>
          <div class="eyebrow red">Data Streams</div>
          <h2 class="section-title">What They're <span class="accent-red">Actually</span> Collecting</h2>
        </div>
        <div class="holo-grid cols-3" style="margin-bottom:8px;">
          <div class="holo-card blue">
            <div class="holo-tag">Stream 01</div>
            <h3>Contact Lists</h3>
            <p>Every person you know — phone numbers, email addresses, relationships mapped silently.</p>
          </div>
          <div class="holo-card">
            <div class="holo-tag">Stream 02</div>
            <h3>Location History</h3>
            <p>Where you live, work, study, socialize — 24/7 tracking without interruption.</p>
          </div>
          <div class="holo-card emerald">
            <div class="holo-tag">Stream 03</div>
            <h3>Microphone Metadata</h3>
            <p>When you speak, ambient noise patterns, voice signatures — harvested continuously.</p>
          </div>
        </div>
      </div>
    `,
    render(ctx, t, p, exitP) {
      drawDeepBackground(ctx, "blue", 0.18);
      drawPerspectiveGrid(ctx, t, "rgba(0, 200, 255, 0.12)", H * 0.68, 70);
      const ambientTime = t;
      t = musicMotion.figureTime;
      beginFigure(ctx, CX, CY);

      const coreX = CX;
      const coreY = H * 0.44;
      drawGlowCircle(ctx, coreX, coreY, 260, "rgba(255, 46, 76, 0.25)");
      drawGlowCircle(ctx, coreX, coreY, 150, "rgba(0, 200, 255, 0.28)");

      const nodes = [
        { x: W * 0.2, y: H * 0.46, color: "#00c8ff" },
        { x: CX, y: H * 0.26, color: "#ff2e4c" },
        { x: W * 0.8, y: H * 0.46, color: "#00e699" }
      ];
      nodes.forEach((n, idx) => {
        ctx.save();
        ctx.strokeStyle = n.color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.lineTo(coreX, coreY);
        ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const prog = (t * 0.55 + k * 0.25 + idx * 0.12) % 1;
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = n.color;
          ctx.beginPath();
          ctx.arc(lerp(n.x, coreX, prog), lerp(n.y, coreY, prog), 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      const leftX = W * 0.2, leftY = H * 0.46;
      ctx.save();
      ctx.strokeStyle = "rgba(0, 200, 255, 0.35)";
      const pts = CONTACT_NODES.map(pt => project(rotX(rotY(pt, t * 0.65), 0.35), 600, -380, leftX, leftY)).filter(Boolean);
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 3) % pts.length];
        ctx.globalAlpha = 0.26;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = "#00c8ff";
        ctx.beginPath();
        ctx.arc(a.x, a.y, 3.8 * a.s * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const lx = CX, ly = H * 0.26;
      ctx.save();
      for (let r = 0; r < 3; r++) {
        const rr = ((t * 50 + r * 36) % 108) + 18;
        ctx.strokeStyle = "#ff2e4c";
        ctx.globalAlpha = clamp(1 - rr / 126, 0, 0.7);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(lx, ly + 18, rr * 1.4, rr * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ff2e4c";
      ctx.beginPath();
      ctx.arc(lx, ly - 10, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(lx - 14, ly);
      ctx.lineTo(lx + 14, ly);
      ctx.lineTo(lx, ly + 28);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const rx = W * 0.8, ry = H * 0.46;
      ctx.save();
      ctx.translate(rx, ry);
      for (let i = -18; i <= 18; i++) {
        const barH = (Math.abs(Math.sin(t * 4.5 + i * 0.42)) * 78 + 12) * (1 - Math.abs(i) / 22);
        ctx.fillStyle = i % 2 === 0 ? "#00e699" : "#00c8ff";
        ctx.globalAlpha = 0.85;
        ctx.fillRect(i * 9 - 2.5, -barH * 0.5, 5, barH);
      }
      ctx.restore();

      ctx.save();
      ctx.translate(coreX, coreY);
      ctx.strokeStyle = "#ff2e4c";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 62 + Math.sin(t * 2.5) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#00c8ff";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 86, t * 0.8, t * 0.8 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fff";
      ctx.font = "700 13px monospace";
      ctx.textAlign = "center";
      ctx.fillText("AI CORE", 0, 5);
      ctx.restore();

      ctx.restore();
      drawParticles(ctx, ambientTime, 1.4, 0.7);
    }
  },
  {
    id: 4,
    title: "The Silent Transaction",
    transition: "push",
    overlay: () => `
      <div class="scene-ui layout-right">
        <div class="inner" style="width:min(760px,62%);">
          <div class="eyebrow red">Fine Print</div>
          <h2 class="section-title">The Silent <span class="accent-red">Transaction</span></h2>
          <div class="holo-grid cols-3" style="margin-top:24px;">
            <div class="holo-card">
              <div class="holo-tag">Consent</div>
              <h3>No Explicit Consent</h3>
              <p>Users never explicitly agree to have their data sold to third parties.</p>
            </div>
            <div class="holo-card blue">
              <div class="holo-stat">76 hrs/yr</div>
              <h3>47-Page Terms of Service</h3>
              <p>Average read time: <strong>76 hours per year</strong>. Nobody reads it. That's by design.</p>
            </div>
            <div class="holo-card">
              <div class="holo-tag">Velocity</div>
              <h3>Sold Within Weeks</h3>
              <p>Data is packaged and sold to third-party advertisers within weeks of your download.</p>
            </div>
          </div>
        </div>
      </div>
    `,
    render(ctx, t) {
      drawDeepBackground(ctx, "red", 0.16);
      drawPerspectiveGrid(ctx, t, "rgba(255, 46, 76, 0.12)", H * 0.75, 55);
      const ambientTime = t;
      t = musicMotion.figureTime;
      beginFigure(ctx, W * 0.23, CY);

      const mx = W * 0.23, my = H * 0.5;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(-0.06);
      drawGlowCircle(ctx, 0, 0, 320, "rgba(255, 46, 76, 0.22)");
      ctx.fillStyle = "rgba(10, 14, 24, 0.85)";
      ctx.strokeStyle = "rgba(255, 46, 76, 0.6)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-185, -310, 370, 620, 16);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-165, -260, 330, 520, 8);
      ctx.clip();
      const scroll = (t * 48) % 36;
      for (let i = -2; i < 20; i++) {
        const y = -250 + i * 28 - scroll;
        const w = 180 + Math.sin(i * 2.1) * 110;
        ctx.fillStyle = i % 5 === 0 ? "rgba(255, 46, 76, 0.55)" : "rgba(220, 234, 255, 0.25)";
        ctx.fillRect(-145, y, w, 6);
        ctx.fillRect(-145, y + 11, w * 0.68, 4);
      }
      ctx.restore();

      ctx.fillStyle = "#ff2e4c";
      ctx.font = "700 18px monospace";
      ctx.textAlign = "center";
      ctx.fillText("TERMS OF SERVICE · 47 PAGES", 0, -278);

      for (let i = 0; i < 14; i++) {
        const prog = (t * 0.45 + i / 14) % 1;
        ctx.fillStyle = i % 2 === 0 ? "#ff2e4c" : "#00c8ff";
        ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.85;
        ctx.beginPath();
        ctx.arc(lerp(190, 960, prog), Math.sin(prog * Math.PI * 2 + i) * 90, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.restore();
      drawParticles(ctx, ambientTime, 1.6, 0.6);
    }
  },
  {
    id: 5,
    title: "Who Profits?",
    transition: "push",
    overlay: () => `
      <div class="scene-ui layout-top-bar">
        <div style="text-align:center;">
          <div class="eyebrow red" style="justify-content:center;">Value Chain</div>
          <h2 class="section-title">Who <span class="accent-red">Profits?</span></h2>
        </div>
        <div class="footer-strip red" style="margin:0 auto 6px;text-align:center;">
          <strong>$0.50–$2.00</strong> per user profile sold. <strong>100+ companies</strong> resell your profile — repeatedly.
          Advertisers pay <strong>10× more</strong> for hyper-targeted ads. <strong>You:</strong> Nothing.
        </div>
      </div>
    `,
    render(ctx, t) {
      drawDeepBackground(ctx, "red", 0.2);
      drawPerspectiveGrid(ctx, t, "rgba(0, 200, 255, 0.1)", H * 0.72, 42);
      const ambientTime = t;
      t = musicMotion.figureTime;
      beginFigure(ctx, CX, CY);

      const eco = [
        { x: W * 0.17, y: H * 0.52, r: 92, color: "#94a3b8", label: "YOU", sub: "Source of Value · Nothing" },
        { x: W * 0.39, y: H * 0.44, r: 102, color: "#00c8ff", label: "APP DEVELOPER", sub: "$0.50–$2.00 / Profile" },
        { x: W * 0.62, y: H * 0.52, r: 112, color: "#ff2e4c", label: "DATA BROKERS", sub: "Resell to 100+ Companies" },
        { x: W * 0.84, y: H * 0.42, r: 122, color: "#00e699", label: "ADVERTISERS", sub: "Targeted Ads Worth 10×" }
      ];

      for (let i = 0; i < eco.length - 1; i++) {
        const a = eco[i], b = eco[i + 1];
        const midX = (a.x + b.x) * 0.5;
        const midY = (a.y + b.y) * 0.5 - 65 * (i % 2 === 0 ? 1 : -1);
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(midX, midY, b.x, b.y);
        ctx.stroke();
        for (let k = 0; k < 5; k++) {
          const u = (t * 0.42 + k * 0.2) % 1;
          const inv = 1 - u;
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(inv * inv * a.x + 2 * inv * u * midX + u * u * b.x, inv * inv * a.y + 2 * inv * u * midY + u * u * b.y, 6 + i * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      eco.forEach((n, idx) => {
        const floatY = n.y + Math.sin(t * 1.2 + idx * 1.1) * 12;
        drawGlowCircle(ctx, n.x, floatY, n.r * 1.75, `${n.color}33`);
        ctx.save();
        ctx.translate(n.x, floatY);
        ctx.strokeStyle = n.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, n.r + 14, t * (idx % 2 === 0 ? 0.5 : -0.5), t * (idx % 2 === 0 ? 0.5 : -0.5) + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(8, 12, 20, 0.88)";
        ctx.strokeStyle = n.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, n.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 18px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(n.label, 0, -6);
        ctx.fillStyle = n.color;
        ctx.font = "600 14px monospace";
        ctx.fillText(n.sub, 0, 22);
        ctx.restore();
      });
      ctx.restore();
      drawParticles(ctx, ambientTime, 1.1, 0.65);
    }
  },
  {
    id: 6,
    title: 'The Real-World "Impact"',
    transition: "lens",
    overlay: () => `
      <div class="scene-ui layout-left">
        <div class="inner">
          <div class="eyebrow red">Consequences</div>
          <h2 class="section-title">The Real-World <span class="accent-red">"Impact"</span></h2>
          <div class="impact-stack">
            <div class="impact-word">Stalking</div>
            <div class="impact-word">Discrimination</div>
            <div class="impact-word">Manipulation</div>
          </div>
        </div>
      </div>
    `,
    render(ctx, t) {
      drawDeepBackground(ctx, "red", 0.28);
      const ambientTime = t;
      t = musicMotion.figureTime;
      beginFigure(ctx, W * 0.62, H * 0.48);
      const vx = W * 0.62, vy = H * 0.48;
      ctx.save();
      for (let i = 0; i < 12; i++) {
        const z = ((i * 120 - t * 90) % 1440 + 1440) % 1440 + 80;
        const sc = 760 / z;
        const rw = 900 * sc, rh = 560 * sc;
        ctx.strokeStyle = i % 2 === 0 ? "rgba(255, 46, 76, 0.42)" : "rgba(0, 200, 255, 0.2)";
        ctx.lineWidth = Math.max(1, 3 * sc);
        ctx.strokeRect(vx - rw * 0.5, vy - rh * 0.5, rw, rh);
      }
      drawGlowCircle(ctx, vx, vy + 30, 280, "rgba(255, 46, 76, 0.42)");
      ctx.fillStyle = "#040508";
      ctx.beginPath();
      ctx.arc(vx, vy - 72, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(vx - 48, vy - 26);
      ctx.lineTo(vx + 48, vy - 26);
      ctx.lineTo(vx + 64, vy + 185);
      ctx.lineTo(vx - 64, vy + 185);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ff2e4c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(vx, vy - 72, 58 + Math.sin(t * 3) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(vx, vy - 72, 92, t * 0.8, t * 0.8 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.restore();
      drawParticles(ctx, ambientTime, 2.0, 0.72);
    }
  },
  {
    id: 7,
    title: "Why It's Legal — But Unethical",
    transition: "push",
    overlay: () => `
      <div class="scene-ui layout-top-bar">
        <div>
          <div class="eyebrow red">The Gap</div>
          <h2 class="section-title">Why It's Legal — But <span class="accent-red">Unethical</span></h2>
          <p class="lead">The law permits behavior that ethics condemns. Here's how the gap works:</p>
        </div>
        <div class="holo-grid cols-3" style="margin-bottom:8px;">
          <div class="holo-card">
            <div class="holo-tag">Gap 01</div>
            <h3>Legal Cover via ToS</h3>
            <p>Terms of service provide airtight legal protection — even when deliberately unreadable.</p>
          </div>
          <div class="holo-card blue">
            <div class="holo-tag">Gap 02</div>
            <h3>No Opt-In Required</h3>
            <p>Many jurisdictions don't require explicit consent for data collection. Silence means yes.</p>
          </div>
          <div class="holo-card">
            <div class="holo-tag">Gap 03</div>
            <h3>Regulatory Gaps</h3>
            <p>GDPR exists in Europe, but enforcement is slow and fines rarely sting large platforms.</p>
          </div>
        </div>
      </div>
    `,
    render(ctx, t) {
      drawDeepBackground(ctx, "blue", 0.16);
      drawPerspectiveGrid(ctx, t, "rgba(0, 200, 255, 0.14)", H * 0.7, 36);
      const ambientTime = t;
      t = musicMotion.figureTime;
      beginFigure(ctx, CX, H * 0.43);
      const sx = CX, sy = H * 0.43;
      const tilt = 0.22 + Math.sin(t * 0.85) * 0.04;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -110);
      ctx.lineTo(0, 125);
      ctx.stroke();
      ctx.rotate(tilt);
      ctx.strokeStyle = "#00c8ff";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-290, -70);
      ctx.lineTo(290, -70);
      ctx.stroke();

      drawGlowCircle(ctx, -290, 25, 110, "rgba(255, 46, 76, 0.3)");
      ctx.strokeStyle = "#ff2e4c";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-290, -70); ctx.lineTo(-340, 15);
      ctx.moveTo(-290, -70); ctx.lineTo(-240, 15);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 46, 76, 0.3)";
      ctx.beginPath();
      ctx.ellipse(-290, 18, 66, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "700 18px monospace";
      ctx.textAlign = "center";
      ctx.fillText("LEGAL", -290, 56);

      drawGlowCircle(ctx, 290, -25, 100, "rgba(0, 200, 255, 0.28)");
      ctx.strokeStyle = "#00c8ff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(290, -70); ctx.lineTo(240, 15);
      ctx.moveTo(290, -70); ctx.lineTo(340, 15);
      ctx.stroke();
      ctx.fillStyle = "rgba(0, 200, 255, 0.26)";
      ctx.beginPath();
      ctx.ellipse(290, 18, 66, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#00c8ff";
      ctx.font = "700 18px monospace";
      ctx.fillText("ETHICS", 290, 56);
      ctx.restore();
      ctx.restore();
      drawParticles(ctx, ambientTime, 1.0, 0.6);
    }
  },
  {
    id: 8,
    title: "The Ethical Framework",
    transition: "push",
    overlay: () => `
      <div class="scene-ui layout-right">
        <div class="inner">
          <div class="eyebrow emerald">Foundation</div>
          <h2 class="section-title">The Ethical <span class="accent-emerald">Framework</span></h2>
          <div class="holo-grid" style="grid-template-columns:1fr;gap:14px;margin-top:22px;">
            <div class="holo-card emerald">
              <div class="holo-tag">Pillar 01</div>
              <h3>Transparency</h3>
              <p>Users deserve to know what is collected and why.</p>
            </div>
            <div class="holo-card blue">
              <div class="holo-tag">Pillar 02</div>
              <h3>Consent</h3>
              <p>Offer meaningful choice, not buried fine print.</p>
            </div>
            <div class="holo-card emerald">
              <div class="holo-tag">Pillar 03</div>
              <h3>Control</h3>
              <p>Enable access, deletion, and opting out of data sales.</p>
            </div>
          </div>
          <div class="footer-strip emerald">
            These three principles — <strong>Transparency, Consent, and Control</strong> — are the foundation of any ethical data practice.
          </div>
        </div>
      </div>
    `,
    render(ctx, t) {
      drawDeepBackground(ctx, "emerald", 0.22);
      drawPerspectiveGrid(ctx, t, "rgba(0, 230, 153, 0.14)", H * 0.78, 30);
      const ambientTime = t;
      t = musicMotion.figureTime;
      beginFigure(ctx, W * 0.27, H * 0.54);
      const tx = W * 0.27, ty = H * 0.54;
      ctx.save();
      ctx.translate(tx, ty);
      drawGlowCircle(ctx, 0, -20, 320, "rgba(0, 230, 153, 0.2)");
      ctx.fillStyle = "rgba(0, 230, 153, 0.18)";
      ctx.strokeStyle = "#00e699";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-250, -145); ctx.lineTo(0, -250); ctx.lineTo(250, -145);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(10, 24, 28, 0.9)";
      ctx.fillRect(-260, 165, 520, 26);
      ctx.strokeRect(-260, 165, 520, 26);
      [
        { x: -155, label: "TRANSPARENCY", col: "#00e699" },
        { x: 0, label: "CONSENT", col: "#00c8ff" },
        { x: 155, label: "CONTROL", col: "#00e699" }
      ].forEach((pl, i) => {
        const g = ctx.createLinearGradient(pl.x - 40, -140, pl.x + 40, 165);
        g.addColorStop(0, `${pl.col}55`);
        g.addColorStop(0.5, "rgba(8, 16, 22, 0.8)");
        g.addColorStop(1, `${pl.col}33`);
        ctx.fillStyle = g;
        ctx.strokeStyle = pl.col;
        ctx.lineWidth = 2.5;
        ctx.fillRect(pl.x - 42, -135, 84, 300);
        ctx.strokeRect(pl.x - 42, -135, 84, 300);
        const scanY = 160 - ((t * 70 + i * 95) % 290);
        ctx.fillStyle = pl.col;
        ctx.globalAlpha = 0.65;
        ctx.fillRect(pl.x - 38, scanY, 76, 6);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#fff";
        ctx.font = "700 12px monospace";
        ctx.textAlign = "center";
        ctx.fillText(pl.label, pl.x, 212);
      });
      ctx.restore();
      ctx.restore();
      drawParticles(ctx, ambientTime, 0.7, 0.65);
    }
  },
  {
    id: 9,
    title: "What Can Change",
    transition: "push",
    overlay: () => `
      <div class="scene-ui layout-left">
        <div class="inner" style="width:min(760px,58%);">
          <div class="eyebrow emerald">The Shift</div>
          <h2 class="section-title">What Can <span class="accent-emerald">Change</span></h2>
          <div class="holo-grid cols-2" style="margin-top:24px;">
            <div class="holo-card emerald">
              <div class="holo-tag">01 / Policy</div>
              <h3>Stronger Regulation</h3>
              <p>GDPR-style laws with real financial penalties that actually deter corporate misconduct.</p>
            </div>
            <div class="holo-card blue">
              <div class="holo-tag">02 / Market</div>
              <h3>User Empowerment</h3>
              <p>Privacy-first app alternatives are gaining traction. The market is responding to demand.</p>
            </div>
            <div class="holo-card blue">
              <div class="holo-tag">03 / Pressure</div>
              <h3>Corporate Accountability</h3>
              <p>Public pressure and investigative journalism are forcing transparency from tech giants.</p>
            </div>
            <div class="holo-card emerald">
              <div class="holo-tag">04 / Action</div>
              <h3>Your Choice</h3>
              <p>Vote with your downloads. Privacy matters — and consumer behavior shapes the market.</p>
            </div>
          </div>
        </div>
      </div>
    `,
    render(ctx, t, p) {
      drawDeepBackground(ctx, "emerald", 0.25);
      drawPerspectiveGrid(ctx, t, "rgba(0, 230, 153, 0.16)", H * 0.72, 24);
      const ambientTime = t;
      t = musicMotion.figureTime;
      beginFigure(ctx, W * 0.76, H * 0.72);
      const bx = W * 0.76, by = H * 0.72;
      drawGlowCircle(ctx, bx, by - 130, 340, "rgba(0, 230, 153, 0.26)");
      drawGlowCircle(ctx, bx, by - 160, 220, "rgba(255, 210, 110, 0.14)");
      ctx.save();
      ctx.translate(bx, by);
      ctx.strokeStyle = "rgba(0, 230, 153, 0.45)";
      ctx.lineWidth = 2;
      [[-200, 40], [-90, 95], [120, 65], [220, 18]].forEach(([ex, ey]) => {
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(ex * 0.45, ey * 0.3); ctx.lineTo(ex, ey);
        ctx.stroke();
      });
      const grow = easeOutCubic(clamp(p * 1.4, 0.35, 1));
      const stemH = 220 * grow;
      ctx.strokeStyle = "#00e699";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-18, -stemH * 0.5, 0, -stemH);
      ctx.stroke();
      const sway = Math.sin(t * 1.3) * 0.08;
      ctx.save();
      ctx.translate(0, -stemH);
      ctx.rotate(-0.65 + sway);
      ctx.fillStyle = "rgba(0, 230, 153, 0.85)";
      ctx.beginPath();
      ctx.ellipse(-52 * grow, 0, 58 * grow, 24 * grow, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(0, -stemH);
      ctx.rotate(0.55 + sway);
      ctx.fillStyle = "rgba(0, 200, 255, 0.78)";
      ctx.beginPath();
      ctx.ellipse(48 * grow, 0, 52 * grow, 22 * grow, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      for (let i = 0; i < 24; i++) {
        const up = (t * 0.3 + i / 24) % 1;
        ctx.fillStyle = i % 2 === 0 ? "#00e699" : "#ffe082";
        ctx.globalAlpha = Math.sin(up * Math.PI) * 0.75;
        ctx.beginPath();
        ctx.arc(Math.sin(i * 3 + t) * 140 * up, -up * 460, 3 + (1 - up) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.restore();
      drawParticles(ctx, ambientTime, -0.4, 0.5);
    }
  },
  {
    id: 10,
    title: "The Question We Must Ask",
    transition: "lens",
    overlay: () => `
      <div class="scene-ui layout-center">
        <div class="eyebrow red">Final Question</div>
        <h2 class="section-title">The Question We <span class="accent-red">Must Ask</span></h2>
        <div class="quote-pill">
          If you're not paying for the product, <strong>you are the product.</strong>
        </div>
        <h1 class="hero-title" style="margin-top:10px;">What will you do<br/><span class="accent-blue">about it?</span></h1>
      </div>
    `,
    render(ctx, t) {
      drawDeepBackground(ctx, "blue", 0.24);
      const ambientTime = t;
      t = musicMotion.figureTime;
      beginFigure(ctx, CX, CY);
      ctx.save();
      ctx.translate(CX, CY);
      for (let i = 0; i < 9; i++) {
        const rad = 180 + i * 95 + Math.sin(t * 0.6 + i) * 14;
        ctx.strokeStyle = i % 3 === 0 ? "rgba(255, 46, 76, 0.35)" : "rgba(0, 200, 255, 0.24)";
        ctx.lineWidth = i === 0 ? 3 : 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad * 1.4, rad * 0.85, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      drawGlowCircle(ctx, CX, CY, 440, "rgba(0, 200, 255, 0.16)");
      drawGlowCircle(ctx, CX, CY, 260, "rgba(255, 46, 76, 0.18)");
      ctx.restore();
      drawParticles(ctx, ambientTime, 0.45, 0.8);
    }
  }
];

window.CINEMA_SCENES = SCENES;
