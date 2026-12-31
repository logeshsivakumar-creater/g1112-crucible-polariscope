(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const startOverlay = document.getElementById("startOverlay");
  const startBtn = document.getElementById("startBtn");
  const resultOverlay = document.getElementById("resultOverlay");
  const resultEyebrow = document.getElementById("resultEyebrow");
  const resultTitle = document.getElementById("resultTitle");
  const resultMessage = document.getElementById("resultMessage");
  const restartBtn = document.getElementById("restartBtn");
  const menuBtn = document.getElementById("menuBtn");
  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseRestartBtn = document.getElementById("pauseRestartBtn");
  const pauseMenuBtn = document.getElementById("pauseMenuBtn");
  const level1Btn = document.getElementById("level1Btn");
  const level2Btn = document.getElementById("level2Btn");

  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = "sine", gainVal = 0.08, endFreq = freq) {
    const ctxAudio = getAudioCtx();
    if (!ctxAudio) return;
    const now = ctxAudio.currentTime;
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctxAudio.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  const sfx = {
    rotate: () => playTone(320, 0.04, "triangle", 0.04, 240),
    align: () => {
      playTone(523.25, 0.14, "sine", 0.09);
      setTimeout(() => playTone(659.25, 0.18, "sine", 0.09), 60);
    },
    warning: () => playTone(220, 0.22, "sawtooth", 0.05, 180),
    waterRise: () => playTone(140, 0.3, "sine", 0.07, 90),
    win: () => {
      playTone(523.25, 0.16, "sine", 0.09);
      setTimeout(() => playTone(659.25, 0.16, "sine", 0.09), 100);
      setTimeout(() => playTone(783.99, 0.28, "sine", 0.1), 200);
    },
    lose: () => {
      playTone(260, 0.2, "sawtooth", 0.07, 190);
      setTimeout(() => playTone(170, 0.35, "sawtooth", 0.07, 110), 160);
    },
  };

  const LAYOUT = {
    statusBar: { x: 24, y: 20, w: 1232, h: 64 },
    playArea: { x: 24, y: 100, w: 920, h: 596 },
    controlPanel: { x: 960, y: 100, w: 296, h: 596 },
  };

  const LEVELS = {
    1: {
      name: "FOUNDRY CALIBRATION",
      theme: "foundry",
      duration: 60,
      filters: [
        { id: 1, label: "FILTER A", x: 250, y: 398, radius: 58, angle: 0, targetAngle: 45 },
        { id: 2, label: "FILTER B", x: 484, y: 398, radius: 58, angle: 45, targetAngle: 135 },
        { id: 3, label: "FILTER C", x: 718, y: 398, radius: 58, angle: 90, targetAngle: 90 },
      ],
      bridges: [
        { x1: 308, y1: 398, x2: 426, y2: 398, height: 28, fromId: 1, toId: 2 },
        { x1: 542, y1: 398, x2: 660, y2: 398, height: 28, fromId: 2, toId: 3 },
      ],
    },
    2: {
      name: "FLOODED SMELTING HALL",
      theme: "flooded",
      duration: 90,
      filters: [
        { id: 1, label: "FILTER A", x: 185, y: 300, radius: 50, angle: 0, targetAngle: 30 },
        { id: 2, label: "FILTER B", x: 484, y: 240, radius: 50, angle: 60, targetAngle: 120 },
        { id: 3, label: "FILTER C", x: 783, y: 300, radius: 50, angle: 90, targetAngle: 60 },
        { id: 4, label: "FILTER D", x: 335, y: 495, radius: 50, angle: 180, targetAngle: 90 },
        { id: 5, label: "FILTER E", x: 635, y: 495, radius: 50, angle: 270, targetAngle: 150 },
      ],
      bridges: [
        { x1: 233, y1: 290, x2: 436, y2: 250, height: 22, fromId: 1, toId: 2 },
        { x1: 532, y1: 250, x2: 735, y2: 290, height: 22, fromId: 2, toId: 3 },
        { x1: 215, y1: 340, x2: 305, y2: 455, height: 22, fromId: 1, toId: 4 },
        { x1: 385, y1: 495, x2: 585, y2: 495, height: 22, fromId: 4, toId: 5 },
        { x1: 665, y1: 455, x2: 753, y2: 340, height: 22, fromId: 5, toId: 3 },
      ],
    },
  };

  const state = {
    started: false,
    paused: false,
    gameOver: false,
    outcome: null,
    level: 1,
    unlockedLevel: 1,
    timeRemaining: LEVELS[1].duration,
    waterLevel: 0,
    waterTimer: 0,
    time: 0,
    lastTimestamp: 0,
    selectedFilterId: 1,
    draggingFilterId: null,
    filters: LEVELS[1].filters.map((f) => ({ ...f })),
    bridges: LEVELS[1].bridges.map((b) => ({ ...b })),
    hazards: [
      {
        targetFilterId: 2,
        phase: "idle",
        timer: 0,
        durations: { idle: 5, warning: 3, active: 4, recovery: 2 },
      },
    ],
    sparks: Array.from({ length: 36 }, () => ({
      x: 80 + Math.random() * 800,
      y: 250 + Math.random() * 420,
      vx: (Math.random() - 0.5) * 28,
      vy: -25 - Math.random() * 55,
      size: 1.2 + Math.random() * 2.2,
      life: Math.random(),
      maxLife: 1.2 + Math.random() * 1.8,
    })),
  };

  function angleDiff(a, b) {
    const diff = Math.abs(a - b) % 360;
    return diff > 180 ? 360 - diff : diff;
  }

  function isFilterMatched(filter) {
    return angleDiff(filter.angle, filter.targetAngle) <= 5;
  }

  function isBridgeActive(bridge) {
    const f1 = state.filters.find((f) => f.id === bridge.fromId);
    const f2 = state.filters.find((f) => f.id === bridge.toId);
    return Boolean(f1 && f2 && isFilterMatched(f1) && isFilterMatched(f2));
  }

  function areAllFiltersMatched() {
    return state.filters.every(isFilterMatched);
  }

  function getWaterY() {
    const area = LAYOUT.playArea;
    return area.y + area.h - (105 + state.waterLevel * 55);
  }

  function isFilterSubmerged(filter) {
    if (LEVELS[state.level].theme !== "flooded") return false;
    return filter.y >= getWaterY();
  }

  function isFilterBlocked(filterId) {
    const filter = state.filters.find((f) => f.id === filterId);
    if (filter && isFilterSubmerged(filter)) return true;
    return state.hazards.some(
      (h) => h.targetFilterId === filterId && h.phase === "active"
    );
  }

  function updateWater(dt) {
    if (!state.started || state.paused || state.gameOver) return;
    if (LEVELS[state.level].theme !== "flooded") return;
    state.waterTimer += dt;
    if (state.waterTimer >= 10) {
      state.waterTimer -= 10;
      state.waterLevel = Math.min(state.waterLevel + 1, 5);
      sfx.waterRise();
    }
  }

  function updateHazards(dt) {
    if (!state.started || state.paused || state.gameOver) return;
    const order = ["idle", "warning", "active", "recovery"];
    for (const h of state.hazards) {
      h.timer += dt;
      const limit = h.durations[h.phase];
      if (h.timer >= limit) {
        h.timer = 0;
        const nextIdx = (order.indexOf(h.phase) + 1) % order.length;
        h.phase = order[nextIdx];
        if (h.phase === "warning") sfx.warning();
      }
    }
  }

  function updateSparks(dt) {
    const area = LAYOUT.playArea;
    for (const s of state.sparks) {
      s.life += dt;
      s.x += s.vx * dt + Math.sin(state.time * 4 + s.y * 0.05) * 8 * dt;
      s.y += s.vy * dt;
      if (s.life >= s.maxLife || s.y < area.y + 30) {
        s.x = area.x + 60 + Math.random() * (area.w - 120);
        s.y = area.y + area.h - 24 - Math.random() * 30;
        s.vx = (Math.random() - 0.5) * 32;
        s.vy = -30 - Math.random() * 60;
        s.life = 0;
        s.maxLife = 1.2 + Math.random() * 1.8;
      }
    }
  }

  function drawBrassPipe(x1, y1, x2, y2, radius) {
    ctx.save();
    const isHorizontal = Math.abs(y2 - y1) < Math.abs(x2 - x1);
    const grad = isHorizontal
      ? ctx.createLinearGradient(0, y1 - radius, 0, y1 + radius)
      : ctx.createLinearGradient(x1 - radius, 0, x1 + radius, 0);

    grad.addColorStop(0, "#4a3210");
    grad.addColorStop(0.35, "#d99b38");
    grad.addColorStop(0.65, "#f3c669");
    grad.addColorStop(1, "#3b260a");

    ctx.strokeStyle = grad;
    ctx.lineWidth = radius * 2;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Pipe flange joints
    ctx.fillStyle = "#8a5a19";
    ctx.strokeStyle = "#261806";
    ctx.lineWidth = 1;
    const steps = 3;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const fx = x1 + (x2 - x1) * t;
      const fy = y1 + (y2 - y1) * t;
      if (isHorizontal) {
        ctx.fillRect(fx - 4, y1 - radius - 3, 8, radius * 2 + 6);
        ctx.strokeRect(fx - 4, y1 - radius - 3, 8, radius * 2 + 6);
      } else {
        ctx.fillRect(x1 - radius - 3, fy - 4, radius * 2 + 6, 8);
        ctx.strokeRect(x1 - radius - 3, fy - 4, radius * 2 + 6, 8);
      }
    }
    ctx.restore();
  }

  function drawIndustrialBackground() {
    // Dark iron wall base
    const wallGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    wallGrad.addColorStop(0, "#0b0f17");
    wallGrad.addColorStop(0.5, "#080b12");
    wallGrad.addColorStop(1, "#05070c");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Dark iron wall vertical panels & seams
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 64; x < LOGICAL_WIDTH; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
      ctx.stroke();
    }

    // Outer structural frame
    ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, LOGICAL_WIDTH - 20, LOGICAL_HEIGHT - 20);

    // Corner rivets
    const rivets = [
      [18, 18],
      [LOGICAL_WIDTH - 18, 18],
      [18, LOGICAL_HEIGHT - 18],
      [LOGICAL_WIDTH - 18, LOGICAL_HEIGHT - 18],
    ];
    ctx.fillStyle = "rgba(148, 163, 184, 0.25)";
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Brass pipes along the outer foundry frame
    drawBrassPipe(12, 92, LOGICAL_WIDTH - 12, 92, 5);
    drawBrassPipe(952, 100, 952, LOGICAL_HEIGHT - 20, 6);
  }

  function drawSectionFrame(rect, title) {
    ctx.save();
    ctx.fillStyle = "#0d1422";
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    if (title) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.fillText(title, rect.x + 16, rect.y + 24);
    }
    ctx.restore();
  }

  function drawStatusDisplay() {
    const bar = LAYOUT.statusBar;
    drawSectionFrame(bar);

    ctx.save();
    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 14px system-ui, sans-serif";
    ctx.fillText("G1112 // CRUCIBLE POLARISCOPE", bar.x + 20, bar.y + 37);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px system-ui, sans-serif";
    const activeBridges = state.bridges.filter(isBridgeActive).length;
    const beamPct = Math.round((activeBridges / state.bridges.length) * 100);
    const statusText = !state.started
      ? "STATUS: STANDBY"
      : beamPct === 100
        ? "STATUS: CALIBRATED"
        : "STATUS: CALIBRATING";

    ctx.fillText(`LEVEL: ${String(state.level).padStart(2, "0")}`, bar.x + 310, bar.y + 37);
    ctx.fillText(statusText, bar.x + 410, bar.y + 37);
    ctx.fillText(`BRIDGES: ${activeBridges}/${state.bridges.length}`, bar.x + 595, bar.y + 37);
    ctx.fillText(`TIME: ${Math.ceil(state.timeRemaining)}s`, bar.x + 735, bar.y + 37);
    ctx.fillStyle = beamPct === 100 ? "#38bdf8" : "#94a3b8";
    ctx.fillText(`PROGRESS: ${beamPct}%`, bar.x + 835, bar.y + 37);

    // Progress bar inside status HUD
    const progX = bar.x + 965;
    const progY = bar.y + 24;
    const progW = 240;
    const progH = 16;
    ctx.fillStyle = "#060910";
    ctx.fillRect(progX, progY, progW, progH);
    ctx.fillStyle = beamPct === 100 ? "#22d3ee" : "#38bdf8";
    ctx.fillRect(progX, progY, (progW * beamPct) / 100, progH);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
    ctx.lineWidth = 1;
    ctx.strokeRect(progX, progY, progW, progH);
    ctx.restore();
  }

  function drawHazards() {
    for (const h of state.hazards) {
      const f = state.filters.find((flt) => flt.id === h.targetFilterId);
      if (!f || h.phase === "idle") continue;

      ctx.save();
      ctx.translate(f.x, f.y);

      if (h.phase === "warning") {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 10);
        const remaining = Math.ceil(h.durations.warning - h.timer);
        ctx.strokeStyle = `rgba(245, 158, 11, ${0.45 + 0.45 * pulse})`;
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, f.radius + 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "#fbbf24";
        ctx.font = "700 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`⚠ SLAG WARNING (${remaining}s)`, 0, -f.radius - 16);
      } else if (h.phase === "active") {
        // Cooling molten-slag crust blocking the filter
        ctx.fillStyle = "rgba(28, 25, 23, 0.86)";
        ctx.beginPath();
        ctx.arc(0, 0, f.radius + 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#ea580c";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, f.radius + 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#fb7185";
        ctx.font = "700 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SLAG CRUST — BLOCKED", 0, -f.radius - 16);
      } else if (h.phase === "recovery") {
        const alpha = Math.max(0, 1 - h.timer / h.durations.recovery);
        ctx.strokeStyle = `rgba(148, 163, 184, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, f.radius + 10, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#94a3b8";
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("COOLING / RECOVERING", 0, -f.radius - 16);
      }

      ctx.restore();
    }
  }

  function drawGlassBridges() {
    for (const b of state.bridges) {
      const dx = b.x2 - b.x1;
      const dy = b.y2 - b.y1;
      const len = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const active = isBridgeActive(b);

      ctx.save();
      ctx.translate(b.x1, b.y1);
      ctx.rotate(angle);

      const y = -b.height / 2;
      const glassGrad = ctx.createLinearGradient(0, y, 0, y + b.height);
      glassGrad.addColorStop(0, active ? "rgba(56, 189, 248, 0.42)" : "rgba(186, 230, 253, 0.28)");
      glassGrad.addColorStop(0.5, active ? "rgba(34, 211, 238, 0.24)" : "rgba(56, 189, 248, 0.12)");
      glassGrad.addColorStop(1, active ? "rgba(14, 165, 233, 0.38)" : "rgba(14, 165, 233, 0.24)");

      ctx.fillStyle = glassGrad;
      ctx.fillRect(0, y, len, b.height);

      ctx.strokeStyle = active ? "#38bdf8" : "rgba(186, 230, 253, 0.55)";
      ctx.lineWidth = active ? 2 : 1.5;
      ctx.strokeRect(0, y, len, b.height);

      // Reveal bright cyan stress lines when connected filters match target angles
      if (active) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(1, y + 1, len - 2, b.height - 2);
        ctx.clip();

        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 10;
        ctx.strokeStyle = "#67e8f9";
        ctx.lineWidth = 2;

        for (let row = -1; row <= 1; row++) {
          ctx.beginPath();
          for (let px = 0; px <= len; px += 6) {
            const wave = Math.sin(px * 0.12 - state.time * 5 + row * 1.4) * 4;
            const sy = row * 6 + wave;
            if (px === 0) ctx.moveTo(px, sy);
            else ctx.lineTo(px, sy);
          }
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Subtle diagonal specular highlight
        ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
        ctx.beginPath();
        ctx.moveTo(14, y + 4);
        ctx.lineTo(32, y + b.height - 4);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawPolarizationFilters() {
    for (const f of state.filters) {
      const isSelected = f.id === state.selectedFilterId;
      const matched = isFilterMatched(f);
      const shownAngle = f.displayAngle !== undefined ? f.displayAngle : f.angle;
      const rad = (shownAngle * Math.PI) / 180;

      ctx.save();
      ctx.translate(f.x, f.y);

      // Alignment feedback ring (cyan when matched, amber/rose when misaligned)
      ctx.strokeStyle = matched
        ? "rgba(34, 211, 238, 0.85)"
        : "rgba(245, 158, 11, 0.45)";
      ctx.lineWidth = matched ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, f.radius + 11, 0, Math.PI * 2);
      ctx.stroke();

      // Selection glow
      if (isSelected) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, f.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Outer metallic ring
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.strokeStyle = isSelected ? "#38bdf8" : "#d99b38";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Polarized lens with rotating axis lines
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, f.radius - 4, 0, Math.PI * 2);
      ctx.clip();

      ctx.rotate(rad);
      ctx.strokeStyle = isSelected
        ? "rgba(125, 211, 252, 0.45)"
        : "rgba(148, 163, 184, 0.32)";
      ctx.lineWidth = 1.5;
      for (let offset = -f.radius; offset <= f.radius; offset += 12) {
        ctx.beginPath();
        ctx.moveTo(-f.radius, offset);
        ctx.lineTo(f.radius, offset);
        ctx.stroke();
      }

      // Primary polarization axis indicator
      ctx.strokeStyle = isSelected ? "#38bdf8" : "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-f.radius + 6, 0);
      ctx.lineTo(f.radius - 6, 0);
      ctx.stroke();
      ctx.restore();

      // Label & angle readout
      ctx.fillStyle = isSelected ? "#f8fafc" : "#94a3b8";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(f.label, 0, f.radius + 22);

      ctx.fillStyle = matched ? "#22d3ee" : isSelected ? "#38bdf8" : "#f59e0b";
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.fillText(`${f.angle}° ${matched ? "✓" : ""}`, 0, f.radius + 40);

      if (isFilterSubmerged(f)) {
        ctx.fillStyle = "rgba(8, 47, 73, 0.72)";
        ctx.beginPath();
        ctx.arc(0, 0, f.radius + 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#7dd3fc";
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.fillText("SUBMERGED — DISABLED", 0, -f.radius - 16);
      }

      ctx.restore();
    }
  }
  function drawPlayArea() {
    const area = LAYOUT.playArea;
    const currentLevel = LEVELS[state.level];
    drawSectionFrame(area, currentLevel.name);

    // Clipped foundry & optical chamber inside the main playing area
    ctx.save();
    ctx.beginPath();
    ctx.rect(area.x + 1, area.y + 1, area.w - 2, area.h - 2);
    ctx.clip();

    if (currentLevel.theme === "flooded") {
      // Flooded Smelting Hall: dark steel + deep coolant basin + overhead conduits
      const hallGrad = ctx.createLinearGradient(area.x, area.y, area.x, area.y + area.h);
      hallGrad.addColorStop(0, "#070d18");
      hallGrad.addColorStop(0.62, "#0b1726");
      hallGrad.addColorStop(1, "#082f49");
      ctx.fillStyle = hallGrad;
      ctx.fillRect(area.x, area.y, area.w, area.h);

      // Overhead brass & iron conduits
      drawBrassPipe(area.x + 20, area.y + 52, area.x + area.w - 20, area.y + 52, 4);
      drawBrassPipe(area.x + 140, area.y + 52, area.x + 140, area.y + area.h - 110, 4);
      drawBrassPipe(area.x + area.w - 140, area.y + 52, area.x + area.w - 140, area.y + area.h - 110, 4);

      // Shimmering flooded water/coolant surface at bottom (rises every 10s)
      const waterY = getWaterY();
      const waterHeight = area.y + area.h - waterY;
      const waterGrad = ctx.createLinearGradient(area.x, waterY, area.x, area.y + area.h);
      waterGrad.addColorStop(0, "rgba(14, 165, 233, 0.35)");
      waterGrad.addColorStop(1, "rgba(8, 47, 73, 0.92)");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(area.x, waterY, area.w, waterHeight);

      ctx.strokeStyle = "rgba(125, 211, 252, 0.35)";
      ctx.lineWidth = 1.5;
      for (let wy = waterY + 12; wy < area.y + area.h - 10; wy += 22) {
        ctx.beginPath();
        for (let wx = area.x + 20; wx < area.x + area.w - 20; wx += 24) {
          const offset = Math.sin(wx * 0.04 + state.time * 2.2 + wy) * 3;
          if (wx === area.x + 20) ctx.moveTo(wx, wy + offset);
          else ctx.lineTo(wx, wy + offset);
        }
        ctx.stroke();
      }
    } else {
      // Dark iron backplate
      const chamberGrad = ctx.createLinearGradient(area.x, area.y, area.x, area.y + area.h);
      chamberGrad.addColorStop(0, "#0b101b");
      chamberGrad.addColorStop(0.75, "#111622");
      chamberGrad.addColorStop(1, "#1e120d");
      ctx.fillStyle = chamberGrad;
      ctx.fillRect(area.x, area.y, area.w, area.h);
    }

    // Glowing furnaces on left and right walls
    const flicker = 0.85 + Math.sin(state.time * 7) * 0.1 + Math.cos(state.time * 13) * 0.05;
    const furnacePositions = [area.x + 70, area.x + area.w - 70];
    for (const fx of furnacePositions) {
      const fy = area.y + area.h - 130;
      const glow = ctx.createRadialGradient(fx, fy, 8, fx, fy, 110);
      glow.addColorStop(0, `rgba(255, 190, 70, ${0.45 * flicker})`);
      glow.addColorStop(0.45, `rgba(234, 88, 12, ${0.22 * flicker})`);
      glow.addColorStop(1, "rgba(234, 88, 12, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, fy, 110, 0, Math.PI * 2);
      ctx.fill();

      // Furnace iron arch
      ctx.fillStyle = "#161b26";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx, fy + 10, 34, Math.PI, 0);
      ctx.lineTo(fx + 34, fy + 60);
      ctx.lineTo(fx - 34, fy + 60);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Furnace molten core
      ctx.fillStyle = `rgba(251, 146, 60, ${0.85 * flicker})`;
      ctx.beginPath();
      ctx.arc(fx, fy + 14, 20, Math.PI, 0);
      ctx.lineTo(fx + 20, fy + 52);
      ctx.lineTo(fx - 20, fy + 52);
      ctx.closePath();
      ctx.fill();
    }

    // Molten metal trough at the bottom of the foundry with animated heat ripples
    const troughY = area.y + area.h - 28;
    const moltenGrad = ctx.createLinearGradient(area.x, troughY - 12, area.x, area.y + area.h);
    moltenGrad.addColorStop(0, "rgba(251, 191, 36, 0.9)");
    moltenGrad.addColorStop(0.45, "rgba(234, 88, 12, 0.95)");
    moltenGrad.addColorStop(1, "rgba(124, 45, 18, 1)");
    ctx.fillStyle = moltenGrad;
    ctx.fillRect(area.x + 20, troughY, area.w - 40, 28);

    ctx.strokeStyle = "rgba(254, 240, 138, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let mx = area.x + 24; mx < area.x + area.w - 24; mx += 16) {
      const waveY = troughY + 8 + Math.sin(mx * 0.05 + state.time * 4) * 3;
      if (mx === area.x + 24) ctx.moveTo(mx, waveY);
      else ctx.lineTo(mx, waveY);
    }
    ctx.stroke();

    // Subtle optical grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.05)";
    ctx.lineWidth = 1;
    const step = 40;
    for (let x = area.x + step; x < area.x + area.w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, area.y);
      ctx.lineTo(x, area.y + area.h);
      ctx.stroke();
    }
    for (let y = area.y + step; y < area.y + area.h; y += step) {
      ctx.beginPath();
      ctx.moveTo(area.x, y);
      ctx.lineTo(area.x + area.w, y);
      ctx.stroke();
    }

    // Animated sparks
    for (const s of state.sparks) {
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.fillStyle = `rgba(253, 186, 116, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Polariscope glass bridges, selectable polarization filters, & slag hazards
    drawGlassBridges();
    drawPolarizationFilters();
    drawHazards();

    ctx.restore();
  }

  function drawControlPanel() {
    const panel = LAYOUT.controlPanel;
    drawSectionFrame(panel, "CONTROL PANEL");

    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 1;

    // Placeholder sub-modules inside the control panel
    ctx.strokeRect(panel.x + 16, panel.y + 44, panel.w - 32, 160);
    ctx.strokeRect(panel.x + 16, panel.y + 220, panel.w - 32, 180);
    ctx.strokeRect(panel.x + 16, panel.y + 416, panel.w - 32, 160);

    ctx.fillStyle = "#64748b";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText("POLARIZER ANGLE", panel.x + 28, panel.y + 68);
    ctx.fillText("FILTER ANGLES & OBJECTIVES", panel.x + 28, panel.y + 244);
    ctx.fillText("CONTROLS & GUIDE", panel.x + 28, panel.y + 440);

    const selected = state.filters.find((f) => f.id === state.selectedFilterId);
    if (selected) {
      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 15px system-ui, sans-serif";
      ctx.fillText(`${selected.label}`, panel.x + 28, panel.y + 102);

      ctx.fillStyle = "#38bdf8";
      ctx.font = "700 28px system-ui, sans-serif";
      ctx.fillText(`${selected.angle}°`, panel.x + 28, panel.y + 140);

      const matched = isFilterMatched(selected);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 13px system-ui, sans-serif";
      ctx.fillText(`TARGET: ${selected.targetAngle}°`, panel.x + 28, panel.y + 168);

      ctx.fillStyle = matched ? "#22d3ee" : "#f59e0b";
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillText(matched ? "STATUS: LOCKED" : "STATUS: ALIGNING", panel.x + 28, panel.y + 190);
    }

    // All filter angles & objectives
    state.filters.forEach((f, idx) => {
      const ok = isFilterMatched(f);
      ctx.fillStyle = ok ? "#22d3ee" : "#cbd5e1";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.fillText(
        `${f.label}: ${f.angle}° / ${f.targetAngle}° ${ok ? "✓" : ""}`,
        panel.x + 28,
        panel.y + 272 + idx * 22
      );
    });

    const activeBridges = state.bridges.filter(isBridgeActive).length;
    const lockedNodes = state.filters.filter(isFilterMatched).length;
    ctx.fillStyle =
      activeBridges === state.bridges.length && areAllFiltersMatched()
        ? "#22d3ee"
        : "#f59e0b";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.fillText(
      `OBJ: Bridges (${activeBridges}/${state.bridges.length}) | Nodes (${lockedNodes}/${state.filters.length})`,
      panel.x + 28,
      panel.y + 392
    );

    // Clear interaction instructions
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 12px system-ui, sans-serif";
    const instructions = [
      "• Click filter to select",
      "• Drag filter to rotate",
      "• ← / → Arrows: Rotate ±5°",
      "• Shift + Arrows: Fine ±1°",
      "• Keys 1 / 2 / 3: Quick select",
    ];
    instructions.forEach((line, i) => {
      ctx.fillText(line, panel.x + 28, panel.y + 468 + i * 20);
    });
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    drawIndustrialBackground();
    drawStatusDisplay();
    drawPlayArea();
    drawControlPanel();
  }

  function loop(timestamp) {
    if (!state.lastTimestamp) {
      state.lastTimestamp = timestamp;
    }
    const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.1);
    state.lastTimestamp = timestamp;
    state.time += dt;

    updateSparks(dt);
    updateHazards(dt);
    updateWater(dt);

    // Smoothly interpolate filter displayAngle toward target angle
    for (const f of state.filters) {
      if (f.displayAngle === undefined) f.displayAngle = f.angle;
      let diff = ((f.angle - f.displayAngle + 540) % 360) - 180;
      f.displayAngle = (f.displayAngle + diff * Math.min(1, dt * 16) + 360) % 360;
    }

    if (state.started && !state.paused && !state.gameOver) {
      state.timeRemaining = Math.max(0, state.timeRemaining - dt);
      const activeBridges = state.bridges.filter(isBridgeActive).length;
      if (activeBridges === state.bridges.length && areAllFiltersMatched()) {
        endGame("win");
      } else if (
        LEVELS[state.level].theme === "flooded" &&
        state.filters.some((f) => isFilterSubmerged(f) && !isFilterMatched(f))
      ) {
        endGame("lose", "Essential controls submerged before alignment!");
      } else if (state.timeRemaining <= 0) {
        endGame("lose");
      }
    }

    render();
    requestAnimationFrame(loop);
  }

  function updateLevelButtons() {
    level1Btn.classList.toggle("is-active", state.level === 1);
    level2Btn.classList.toggle("is-active", state.level === 2);
    if (state.unlockedLevel >= 2) {
      level2Btn.disabled = false;
      level2Btn.classList.remove("is-locked");
      level2Btn.textContent = "Level 2: Smelting Hall";
    }
  }

  function togglePause(forceState) {
    if (!state.started || state.gameOver) return;
    state.paused = typeof forceState === "boolean" ? forceState : !state.paused;
    pauseOverlay.classList.toggle("is-hidden", !state.paused);
  }

  function resetGame(levelNum = state.level) {
    const cfg = LEVELS[levelNum] || LEVELS[1];
    state.level = levelNum;
    state.paused = false;
    state.gameOver = false;
    state.outcome = null;
    state.timeRemaining = cfg.duration;
    state.waterLevel = 0;
    state.waterTimer = 0;
    state.selectedFilterId = 1;
    state.draggingFilterId = null;
    state.filters = cfg.filters.map((f) => ({ ...f }));
    state.bridges = cfg.bridges.map((b) => ({ ...b }));
    state.hazards = [
      {
        targetFilterId: 2,
        phase: "idle",
        timer: 0,
        durations: { idle: 5, warning: 3, active: 4, recovery: 2 },
      },
    ];
  }

  function endGame(outcome, customMessage) {
    state.gameOver = true;
    state.outcome = outcome;
    state.draggingFilterId = null;

    if (outcome === "win") {
      sfx.win();
      if (state.level === 1) {
        state.unlockedLevel = Math.max(state.unlockedLevel, 2);
        updateLevelButtons();
      }
      resultEyebrow.textContent = "CALIBRATION COMPLETE";
      resultEyebrow.classList.remove("is-fail");
      resultTitle.textContent = state.level === 1 ? "Crucible Stabilized" : "Smelting Hall Cleared";
      resultMessage.textContent = `All ${state.bridges.length} optical bridges aligned with ${Math.ceil(state.timeRemaining)}s remaining.`;
      if (state.level < 2) nextLevelBtn.classList.remove("is-hidden");
      else nextLevelBtn.classList.add("is-hidden");
    } else {
      sfx.lose();
      resultEyebrow.textContent = "CALIBRATION FAILED";
      resultEyebrow.classList.add("is-fail");
      resultTitle.textContent = state.level === 2 ? "Hall Flooded" : "Thermal Overload";
      const activeBridges = state.bridges.filter(isBridgeActive).length;
      resultMessage.textContent =
        customMessage || `Time expired. ${activeBridges}/${state.bridges.length} bridges aligned.`;
      nextLevelBtn.classList.add("is-hidden");
    }
    resultOverlay.classList.remove("is-hidden");
  }

  function goToNextLevel() {
    resetGame(2);
    state.started = true;
    resultOverlay.classList.add("is-hidden");
    startOverlay.classList.add("is-hidden");
  }

  function startGame() {
    if (state.started) return;
    resetGame(state.level);
    state.started = true;
    startOverlay.classList.add("is-hidden");
    resultOverlay.classList.add("is-hidden");
    pauseOverlay.classList.add("is-hidden");
    pauseBtn.classList.remove("is-hidden");
  }

  function restartGame() {
    resetGame(state.level);
    state.started = true;
    resultOverlay.classList.add("is-hidden");
    pauseOverlay.classList.add("is-hidden");
    startOverlay.classList.add("is-hidden");
    pauseBtn.classList.remove("is-hidden");
  }

  function returnToMainMenu() {
    resetGame(state.level);
    state.started = false;
    resultOverlay.classList.add("is-hidden");
    pauseOverlay.classList.add("is-hidden");
    pauseBtn.classList.add("is-hidden");
    startOverlay.classList.remove("is-hidden");
    updateLevelButtons();
  }

  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_WIDTH / rect.width;
    const scaleY = LOGICAL_HEIGHT / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function normalizeAngle(deg) {
    return ((Math.round(deg) % 360) + 360) % 360;
  }

  function handleMouseDown(event) {
    if (!state.started) return;
    const { x: mx, y: my } = getCanvasCoords(event);

    for (const f of state.filters) {
      const dx = mx - f.x;
      const dy = my - f.y;
      if (dx * dx + dy * dy <= f.radius * f.radius) {
        state.selectedFilterId = f.id;
        state.draggingFilterId = f.id;
        break;
      }
    }
  }

  function handleMouseMove(event) {
    if (!state.started || state.draggingFilterId === null) return;
    if (isFilterBlocked(state.draggingFilterId)) return;
    const filter = state.filters.find((f) => f.id === state.draggingFilterId);
    if (!filter) return;

    const { x: mx, y: my } = getCanvasCoords(event);
    const angleDeg = (Math.atan2(my - filter.y, mx - filter.x) * 180) / Math.PI;
    const wasMatched = isFilterMatched(filter);
    const nextAngle = normalizeAngle(angleDeg);
    if (nextAngle !== filter.angle) {
      filter.angle = nextAngle;
      sfx.rotate();
      if (!wasMatched && isFilterMatched(filter)) sfx.align();
    }
  }

  function handleMouseUp() {
    state.draggingFilterId = null;
  }

  function handleKeyDown(event) {
    if (event.key === "Escape" || event.key === "p" || event.key === "P") {
      togglePause();
      return;
    }
    if (!state.started || state.paused || state.gameOver) return;
    const selected = state.filters.find((f) => f.id === state.selectedFilterId);
    if (!selected) return;

    const step = event.shiftKey ? 1 : 5;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isFilterBlocked(selected.id)) {
        const wasMatched = isFilterMatched(selected);
        selected.angle = normalizeAngle(selected.angle - step);
        sfx.rotate();
        if (!wasMatched && isFilterMatched(selected)) sfx.align();
      }
    } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      if (!isFilterBlocked(selected.id)) {
        const wasMatched = isFilterMatched(selected);
        selected.angle = normalizeAngle(selected.angle + step);
        sfx.rotate();
        if (!wasMatched && isFilterMatched(selected)) sfx.align();
      }
    } else if (event.key === "1" || event.key === "2" || event.key === "3") {
      state.selectedFilterId = Number(event.key);
    }
  }

  canvas.addEventListener("mousedown", handleMouseDown);
  window.addEventListener("mousemove", handleMouseMove);
  window.addEventListener("mouseup", handleMouseUp);
  window.addEventListener("keydown", handleKeyDown);
  startBtn.addEventListener("click", startGame);
  nextLevelBtn.addEventListener("click", goToNextLevel);
  restartBtn.addEventListener("click", () => restartGame());
  menuBtn.addEventListener("click", returnToMainMenu);
  pauseBtn.addEventListener("click", () => togglePause());
  resumeBtn.addEventListener("click", () => togglePause(false));
  pauseRestartBtn.addEventListener("click", () => restartGame());
  pauseMenuBtn.addEventListener("click", returnToMainMenu);
  level1Btn.addEventListener("click", () => {
    state.level = 1;
    updateLevelButtons();
  });
  level2Btn.addEventListener("click", () => {
    if (state.unlockedLevel >= 2) {
      state.level = 2;
      updateLevelButtons();
    }
  });
  updateLevelButtons();

  requestAnimationFrame(loop);
})();
