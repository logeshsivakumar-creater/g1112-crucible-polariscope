(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const startOverlay = document.getElementById("startOverlay");
  const startBtn = document.getElementById("startBtn");

  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  const LAYOUT = {
    statusBar: { x: 24, y: 20, w: 1232, h: 64 },
    playArea: { x: 24, y: 100, w: 920, h: 596 },
    controlPanel: { x: 960, y: 100, w: 296, h: 596 },
  };

  const state = {
    started: false,
    time: 0,
    lastTimestamp: 0,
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
    const statusText = state.started ? "STATUS: CALIBRATING" : "STATUS: STANDBY";
    ctx.fillText(statusText, bar.x + 360, bar.y + 37);
    ctx.fillText("ALIGNMENT: 000°", bar.x + 620, bar.y + 37);
    ctx.fillText("BEAM: 0%", bar.x + 840, bar.y + 37);
    ctx.restore();
  }

  function drawPlayArea() {
    const area = LAYOUT.playArea;
    drawSectionFrame(area, "OPTICAL CHAMBER");

    // Clipped foundry & optical chamber inside the main playing area
    ctx.save();
    ctx.beginPath();
    ctx.rect(area.x + 1, area.y + 1, area.w - 2, area.h - 2);
    ctx.clip();

    // Dark iron backplate
    const chamberGrad = ctx.createLinearGradient(area.x, area.y, area.x, area.y + area.h);
    chamberGrad.addColorStop(0, "#0b101b");
    chamberGrad.addColorStop(0.75, "#111622");
    chamberGrad.addColorStop(1, "#1e120d");
    ctx.fillStyle = chamberGrad;
    ctx.fillRect(area.x, area.y, area.w, area.h);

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

    // Molten metal trough at the bottom of the foundry
    const troughY = area.y + area.h - 28;
    const moltenGrad = ctx.createLinearGradient(area.x, troughY - 12, area.x, area.y + area.h);
    moltenGrad.addColorStop(0, "rgba(251, 191, 36, 0.9)");
    moltenGrad.addColorStop(0.45, "rgba(234, 88, 12, 0.95)");
    moltenGrad.addColorStop(1, "rgba(124, 45, 18, 1)");
    ctx.fillStyle = moltenGrad;
    ctx.fillRect(area.x + 20, troughY, area.w - 40, 28);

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

    // Polariscope ring centered in the playing area
    const cx = area.x + area.w / 2;
    const cy = area.y + area.h / 2;
    const radius = 150;

    ctx.translate(cx, cy);
    ctx.rotate(state.time * 0.25);

    ctx.strokeStyle = "rgba(56, 189, 248, 0.32)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(245, 158, 11, 0.4)";
    ctx.beginPath();
    ctx.moveTo(-radius - 16, 0);
    ctx.lineTo(radius + 16, 0);
    ctx.stroke();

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
    ctx.fillText("ANALYZER STAGE", panel.x + 28, panel.y + 244);
    ctx.fillText("BEAM OUTPUT", panel.x + 28, panel.y + 440);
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
    render();
    requestAnimationFrame(loop);
  }

  function startGame() {
    if (state.started) return;
    state.started = true;
    startOverlay.classList.add("is-hidden");
  }

  startBtn.addEventListener("click", startGame);

  requestAnimationFrame(loop);
})();
