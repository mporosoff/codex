# Grocery Basher Prototype

Fast arcade prototype where you smash carts, displays, and shoppers in a supermarket with tight-feeling controls.

## Run locally

```bash
python3 -m http.server 4173
```

Then open <http://localhost:4173>.

## Controls

- Move: `WASD` or Arrow keys
- Brake / drift: `Space`
- Boost (uses rage): `Shift`

## Prototype goals implemented

- Tight cart movement with drift and boost behavior.
- Collision-based destruction with health tiers.
- Rage meter that powers stronger hits and boost.
- Combo and score system.
- 60-second arcade run loop.
