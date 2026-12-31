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
  };

  function drawIndustrialBackground() {
    // Base industrial steel plate
    ctx.fillStyle = "#080c14";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle structural seams
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, LOGICAL_WIDTH - 20, LOGICAL_HEIGHT - 20);

    // Corner rivets
    const rivets = [
      [18, 18],
      [LOGICAL_WIDTH - 18, 18],
      [18, LOGICAL_HEIGHT - 18],
      [LOGICAL_WIDTH - 18, LOGICAL_HEIGHT - 18],
    ];
    ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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

    // Clipped optical grid inside the main playing area
    ctx.save();
    ctx.beginPath();
    ctx.rect(area.x + 1, area.y + 1, area.w - 2, area.h - 2);
    ctx.clip();

    ctx.strokeStyle = "rgba(56, 189, 248, 0.06)";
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
    const dt = (timestamp - state.lastTimestamp) / 1000;
    state.lastTimestamp = timestamp;
    state.time += dt;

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
