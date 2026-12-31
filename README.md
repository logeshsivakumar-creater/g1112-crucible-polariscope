# G1112: Crucible Polariscope

An industrial optical-calibration puzzle game built with **HTML5 Canvas**, **CSS**, and **vanilla JavaScript** — zero external dependencies.

## Quick Start

Open `index.html` directly in any modern web browser, or serve the folder locally:

```bash
npx serve .
```

## Controls Guide

| Input | Action |
| --- | --- |
| **Click** a filter | Select polarization filter |
| **Drag** around filter center | Rotate filter smoothly (`0°–359°`) |
| **Left / Right** (or **Up / Down**) Arrows | Rotate selected filter `±5°` |
| **Shift + Arrow Keys** | Fine-tune rotation `±1°` |
| **Keys `1` / `2` / `3`** | Quick-select Filter A / B / C |
| **`Esc` or `P`** | Pause / Resume |

## Levels

1. **Level 1 — Foundry Calibration**: Align 3 circular polarization filters to activate 2 transparent glass bridges while avoiding cooling molten-slag crust hazards.
2. **Level 2 — Flooded Smelting Hall**: Unlocks after Level 1. Align 5 interconnected polarization filters and 5 glass bridges before rising coolant water submerges lower controls (water rises every 10 seconds).

## Validation

Run the zero-dependency Node validation suite:

```bash
node tests.js
```
