# Phases 1 → 10 (Roblox story shorts)

Goal: a repeatable system that turns a story script into a finished 1080×1920 Roblox short,
then scales to 10 videos. Each phase has a hard gate: nothing moves on until the gate passes.

Formula (never changes): `viral-reel-formula` + `roblox-short-formula`.
Look (never changes): real Roblox character, complete environment, cinematic light, clean voice.

## Phase 1 — one video that survives review (now)
Gate: one 90-120 s short where
- every beat has its own camera (no repeated shot, no over-zoom),
- the hero wears the reference look (spiky black hair, black hoodie, white drawstrings,
  black cargo pants, black/white sneakers),
- the room beats are interiors lit by their own lamp,
- lip-sync follows the voice, captions match the words,
- duration comes from the story, never from slowing video or voice.

## Phase 2 — voice library
Gate: one locked narrator (fast kid) + a second voice for Leo, mother, teacher.
Same pitch/tempo for every video. No re-tuning per video.

## Phase 3 — the world kit
Gate: one reusable suburb set (street, corner shop, school hallway, house interior,
Leo's bedroom) with stable coordinates so cameras never guess.

## Phase 4 — camera grammar
Gate: a documented shot vocabulary (wide, mid, MCU, CU, insert, low-angle twist) with
per-beat assignment rules, so a new script gets good coverage automatically.

## Phase 5 — story engine
Gate: a script format that takes beats + speaker + set and emits timeline, captions,
lip-sync and camera takes without hand editing.

## Phase 6 — QC that says no
Gate: an automated check that fails a render when a frame is black, a character is
off-frame, a caption is missing, or the duration is short. No human needed to catch it.

## Phase 7 — 3 different stories, same system
Gate: 3 videos, 3 different premises, same pipeline, each passing phase 6.

## Phase 8 — batch
Gate: one workflow input (a list of stories) renders all of them and returns all files.

## Phase 9 — the 10
Gate: 10 finished videos, each unique story, each passing the QC gate.

## Phase 10 — hand-off
Gate: adding video 11 is editing one JSON file and pressing run.
