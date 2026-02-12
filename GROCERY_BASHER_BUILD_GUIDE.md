# Grocery Basher Build Guide

## 1) Pick a stack (recommended: Unity + C#)

For this concept, the fastest path is **Unity** because you need:
- rigidbody physics and collision handling,
- quick iteration on arcade movement,
- destructible props with pooling,
- broad asset store support for supermarket props and VFX.

Alternative options:
- **Godot 4**: great open-source option, very capable physics, slightly more custom tooling effort.
- **Unreal**: excellent visuals/physics, but heavier for a small prototype.

## 2) Define your MVP (2-week target)

Ship only this first:
- Single supermarket map with 3 zones (produce, frozen, checkout).
- Player cart movement: accelerate, brake, steer, drift, boost.
- 15 destructible object prefabs with 3 durability tiers.
- Rage meter + combo multiplier + score HUD.
- Basic NPC panic movement and simple security escalation.
- One run loop: start -> build rage -> smash -> survive -> score screen.

Keep this **strictly arcade**. No inventory, no story progression in MVP.

## 3) Architecture blueprint

### Scenes
- `Boot`
- `MainMenu`
- `StoreRun` (core gameplay)
- `Results`

### Core systems
- `CartController`: movement, drift, boost, collision impulse.
- `DamageSystem`: receives impact data and applies durability damage.
- `Destructible`: health, break state, score value, VFX/SFX hooks.
- `RageSystem`: fill/decay thresholds; controls basher mode.
- `ComboSystem`: time-window chain scoring and multipliers.
- `AIManager`: shopper panic and security spawn/escalation.
- `RunDirector`: controls run states and pacing.
- `UIHudController`: rage bar, combo timer, score.

### Data-driven setup (ScriptableObjects)
- Object durability and score values.
- Rage fill/decay tuning.
- Security escalation timing.
- Cart upgrade modifiers for temporary power states.

Use data assets so balancing doesn’t require code edits.

## 4) Player feel targets (critical)

Your game succeeds/fails on how the cart feels. Tune this first:
- High lateral friction at low speed, lower at high speed for satisfying drift.
- Slight input buffer and steering assist to reduce frustration.
- Strong impact feedback: camera shake, hit-stop (30–60 ms), crunch SFX.
- Boost should feel dangerous (speed up + reduced turning control).

Target 60 FPS minimum during heavy chaos.

## 5) Destruction implementation strategy

Use **stateful destructibles** instead of expensive real-time mesh fracturing:
1. Intact prefab
2. Damaged prefab/material swap
3. Broken prefab with spawned debris

Each destructible has:
- `durabilityTier` (light/medium/heavy)
- `breakThreshold`
- `scoreValue`
- `impulseResistance`

On collision:
- compute impact from relative velocity and mass,
- apply modifier if rage mode active,
- if threshold crossed, trigger break event, score, VFX, and optional chain reaction.

This provides great performance and enough visual chaos.

## 6) AI and escalation (simple, effective)

MVP AI behaviors:
- **Shopper**: idle wander -> panic flee when nearby smash.
- **Worker**: tries to block path with carts/cones.
- **Security**: chases player with increasing spawn rate.

Escalation timeline (example):
- 0:00–1:00: mostly shoppers, few blockers
- 1:00–2:30: worker blockers + announcements
- 2:30+: aggressive security waves and aisle chokepoints

The goal is pressure, not realistic simulation.

## 7) Scoring and progression loop

Score formula example:
- `baseDestructionScore`
- `x comboMultiplier`
- `+ styleBonus` (drift-smash, airborne impact, multi-hit)

Rage loop:
- annoyances and impacts fill rage,
- rage enables higher damage and stronger knockback,
- rage decays when no hits are chained.

Post-run meta progression (after MVP):
- unlock cart bodies, bumpers, and wheel types,
- unlock new stores/maps,
- unlock mutators (low gravity aisle, slippery floor mode).

## 8) Production plan

### Week 1
- Set up movement controller and camera.
- Build first store blockout with navigation lanes.
- Add 5 destructible prototypes and scoring.
- Implement rage meter and HUD.

### Week 2
- Expand to 15 destructibles and VFX/SFX pass.
- Add simple shopper/security AI and escalation.
- Add combo system and end-of-run results.
- Playtest and tune feel (priority task).

## 9) Tools and pipeline suggestions

- Version control: Git + LFS for large assets.
- Task board: linear backlog (movement, destruction, AI, UI, polish).
- Audio: quick placeholder packs first, custom polish later.
- Analytics (optional): log run length, score, top death causes.

## 10) Immediate next actions

1. Create a Unity 3D URP project.
2. Implement cart controller prototype in an empty test track.
3. Add 3 destructible props and verify collision-to-break flow.
4. Add rage + combo UI and rough score logic.
5. Conduct 30-minute playtest focused only on movement feel.

If movement and impact feedback feel great, the rest of the game becomes straightforward.
