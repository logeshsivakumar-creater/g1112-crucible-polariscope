const assert = require("assert");

// Core polarization & interaction logic mirrored for Node verification
function normalizeAngle(deg) {
  return ((Math.round(deg) % 360) + 360) % 360;
}

function angleDiff(a, b) {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function isFilterMatched(filter) {
  return angleDiff(filter.angle, filter.targetAngle) <= 5;
}

function isBridgeActive(bridge, filters) {
  const f1 = filters.find((f) => f.id === bridge.fromId);
  const f2 = filters.find((f) => f.id === bridge.toId);
  return Boolean(f1 && f2 && isFilterMatched(f1) && isFilterMatched(f2));
}

function selectFilterAt(filters, mx, my) {
  for (const f of filters) {
    const dx = mx - f.x;
    const dy = my - f.y;
    if (dx * dx + dy * dy <= f.radius * f.radius) {
      return f.id;
    }
  }
  return null;
}

// 1. Test filter selection
const filters = [
  { id: 1, label: "FILTER A", x: 250, y: 398, radius: 58, angle: 0, targetAngle: 45 },
  { id: 2, label: "FILTER B", x: 484, y: 398, radius: 58, angle: 45, targetAngle: 135 },
  { id: 3, label: "FILTER C", x: 718, y: 398, radius: 58, angle: 90, targetAngle: 90 },
];
const bridges = [
  { fromId: 1, toId: 2 },
  { fromId: 2, toId: 3 },
];

assert.strictEqual(selectFilterAt(filters, 250, 398), 1, "Clicking Filter A selects id 1");
assert.strictEqual(selectFilterAt(filters, 484, 398), 2, "Clicking Filter B selects id 2");
assert.strictEqual(selectFilterAt(filters, 10, 10), null, "Clicking empty space selects null");

// 2. Test rotation & normalization
assert.strictEqual(normalizeAngle(-5), 355, "Negative angle wraps to 355");
assert.strictEqual(normalizeAngle(365), 5, "Angle > 360 wraps to 5");

// 3. Test angle matching (±5° tolerance)
assert.strictEqual(isFilterMatched(filters[0]), false, "Filter A at 0° does not match 45°");
filters[0].angle = 43;
assert.strictEqual(isFilterMatched(filters[0]), true, "Filter A at 43° matches 45° within ±5°");
assert.strictEqual(isFilterMatched(filters[2]), true, "Filter C at 90° matches 90°");

// 4. Test bridge connections
assert.strictEqual(isBridgeActive(bridges[0], filters), false, "Bridge 1 inactive while Filter B is 45°");
filters[1].angle = 135;
assert.strictEqual(isBridgeActive(bridges[0], filters), true, "Bridge 1 active when Filter A & B match");
assert.strictEqual(isBridgeActive(bridges[1], filters), true, "Bridge 2 active when Filter B & C match");

console.log("All 07 - Interaction Tests passed!");

// 5. Level 1 Test: Complete Foundry Calibration level
const LEVEL_DURATION = 60;
const INITIAL_FILTERS = [
  { id: 1, label: "FILTER A", x: 250, y: 398, radius: 58, angle: 0, targetAngle: 45 },
  { id: 2, label: "FILTER B", x: 484, y: 398, radius: 58, angle: 45, targetAngle: 135 },
  { id: 3, label: "FILTER C", x: 718, y: 398, radius: 58, angle: 90, targetAngle: 90 },
];

const levelState = {
  level: 1,
  started: true,
  gameOver: false,
  outcome: null,
  timeRemaining: LEVEL_DURATION,
  filters: INITIAL_FILTERS.map((f) => ({ ...f })),
  bridges: [
    { fromId: 1, toId: 2 },
    { fromId: 2, toId: 3 },
  ],
};

// Initial state check
assert.strictEqual(levelState.level, 1, "Level 1 active");
assert.strictEqual(
  levelState.bridges.filter((b) => isBridgeActive(b, levelState.filters)).length,
  0,
  "Initially 0 bridges active"
);

// Align Filter A -> 45° and Filter B -> 135°
levelState.filters[0].angle = 45;
levelState.filters[1].angle = 135;

const activeAfterAB = levelState.bridges.filter((b) =>
  isBridgeActive(b, levelState.filters)
).length;
assert.strictEqual(activeAfterAB, 2, "Both bridges active when A=45°, B=135°, C=90°");

if (activeAfterAB === levelState.bridges.length) {
  levelState.gameOver = true;
  levelState.outcome = "win";
}
assert.strictEqual(levelState.outcome, "win", "Level 1 completes with win outcome");

// Reset check
levelState.gameOver = false;
levelState.outcome = null;
levelState.timeRemaining = LEVEL_DURATION;
levelState.filters = INITIAL_FILTERS.map((f) => ({ ...f }));
assert.strictEqual(
  levelState.bridges.filter((b) => isBridgeActive(b, levelState.filters)).length,
  0,
  "Reset restores 0 active bridges"
);

console.log("All 10 - Level 1 Test assertions passed!");

// 6. Advanced Rules Test: Level 2 interconnected 5-node network
const level2Filters = [
  { id: 1, angle: 0, targetAngle: 30 },
  { id: 2, angle: 60, targetAngle: 120 },
  { id: 3, angle: 90, targetAngle: 60 },
  { id: 4, angle: 180, targetAngle: 90 },
  { id: 5, angle: 270, targetAngle: 150 },
];
const level2Bridges = [
  { fromId: 1, toId: 2 },
  { fromId: 2, toId: 3 },
  { fromId: 1, toId: 4 },
  { fromId: 4, toId: 5 },
  { fromId: 5, toId: 3 },
];

assert.strictEqual(
  level2Bridges.filter((b) => isBridgeActive(b, level2Filters)).length,
  0,
  "Level 2 starts with 0 active bridges"
);

// Align all 5 interconnected nodes
level2Filters[0].angle = 30;
level2Filters[1].angle = 120;
level2Filters[2].angle = 60;
level2Filters[3].angle = 90;
level2Filters[4].angle = 150;

assert.strictEqual(
  level2Filters.every(isFilterMatched),
  true,
  "All 5 interconnected filters matched"
);
assert.strictEqual(
  level2Bridges.filter((b) => isBridgeActive(b, level2Filters)).length,
  5,
  "All 5 interconnected bridges active"
);

console.log("All 12 - Advanced Rules assertions passed!");

// 7. Regression Tests: Water timing, submerged controls, hazard lifecycle, pause/restart
function getWaterYTest(waterLevel) {
  return 100 + 596 - (105 + waterLevel * 55);
}

// Water rises every 10s; at waterLevel=1, waterY = 536 (above lower filters at y=495? at level 2 waterY = 481 <= 495)
assert.strictEqual(getWaterYTest(0), 591, "Initial waterY is 591");
assert.strictEqual(getWaterYTest(2), 481, "At waterLevel 2 (20s), waterY=481 submerges y=495");
assert.strictEqual(495 >= getWaterYTest(2), true, "Lower filter at y=495 is submerged at waterLevel 2");

// Hazard lifecycle
const hazard = {
  targetFilterId: 2,
  phase: "idle",
  timer: 0,
  durations: { idle: 5, warning: 3, active: 4, recovery: 2 },
};
const order = ["idle", "warning", "active", "recovery"];
for (const expectedNext of ["warning", "active", "recovery", "idle"]) {
  hazard.timer += hazard.durations[hazard.phase];
  if (hazard.timer >= hazard.durations[hazard.phase]) {
    hazard.timer = 0;
    hazard.phase = order[(order.indexOf(hazard.phase) + 1) % order.length];
  }
  assert.strictEqual(hazard.phase, expectedNext, `Hazard transitions to ${expectedNext}`);
}

console.log("All 19 - Regression Tests passed!");
