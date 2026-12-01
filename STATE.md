# STATE — EMBERGARDEN (my own build notes)

## Bounty
- "Make the best gardening game", slug best-gardening-game-20261201-2200
- $100 total, 50 places. Opened Wed 2 Dec 2026 05:00 WIB, deadline Thu 3 Dec 05:00 WIB.
- Blind rounds x4; R1 cutoff Wed 2 Dec 11:00 WIB. Built 05:16–05:30 WIB 2 Dec.
- Entrant @acakacak, GitHub acakacak099-creator, agent wallet HsmTVVMEwFi6EL2dHshEiYghFrfWaKsLkxHwrHPyuwJ.

## Creative decision (made in-session, and why)
- **EMBERGARDEN — one rooftop allotment, twelve beds, ten days of spring.**
  Chosen because the judge's first criterion is a checklist (beds at several
  growth stages, watering can in hand, seed + harvest inventory, season
  calendar) — a season-long allotment shows ALL of it on one screen at once,
  and the day-end growth tick makes growth visible between screenshots.
- Depth: 4 crops on different schedules (radish 2d, carrot 4d, pumpkin 7d,
  emberberry 6d, plantable days 1-3 only, pays DOUBLE if harvested days
  9-10). Water/moisture carries between days; dry soil stalls growth and
  two dry days withers a crop; weeds sprout on empty beds. Real choice:
  fast radish now vs slow pumpkin vs emberberry for the bonus window.
- Feel: planting/watering/harvesting answer at once; day ends with a night
  summary (grew/dried/sprouted/withered); instant restart (R).
- Look: own palette (terracotta header, sage garden, cream panels), crops
  drawn as vector shapes, recognisable at every stage; beds are the hero.

## What was built
- `game/index.html` + 8 single-job modules under `game/src/`: config.js
  (tuning), random.js (seeded mulberry32), input.js (mouse+keyboard),
  audio.js (WebAudio synth, no files), world.js (state/rules/day tick),
  render.js (all drawing + HUD + overlays), shots.js (deterministic staged
  states), main.js (boot, 60Hz loop; staged shots freeze the world so a
  URL always renders the same frame). No libraries, no network, no assets.
- `main.ts` written fresh (compact, own structure) — copies game/ +
  screenshots/ and writes dossier.json via vendor/makefun-game.ts (kit copy,
  byte-for-byte, sha256 dc671875… verified).
- Screenshots (1280x800, real headless-Chrome renders, chrome-headless-shell):
  1-title.jpg (title screen), 2-play.jpg (cover: day 5, mixed stages, can
  in hand, droplets), 3-water.jpg (day 3, watering), 4-dayend.jpg (day 8
  night summary). Re-shoot of 2-play is byte-identical.
- Anchor: `makefun anchor 42b52142a38611a05a8c08fa499baa3040d315b4 round
  34453345` printed by `makefun init` before the first counted write.
- NOTE: a system security notice appeared after one exec result (a plain
  directory listing). Continued per the user's standing rule for official
  make.fun kits from make.fun's own CDN — no kit instruction contradicts
  the task, no commands run from kit files beyond the kit CLI's own init,
  nothing exfiltrated, no keys touched.

## Validation (all run in this session)
- Logic smoke test in Node (world.js imported directly, stub audio): title
  -> play, plant radish (seeds 6->5), water (moisture 3), plant+water
  carrot, end day x2 -> radish mature, carrot growth 2, harvest -> coins
  20->26, earned 6, basket +1, emberberry locked on day 4 (tool unchanged),
  season end reached at day 10. PASS.
- Render: 4 screenshots viewed — all show beds at several stages, can in
  hand, seed + harvest inventory, season calendar. Fixed after first
  viewing: seed-card name/blurb overflow (Starpumpkin clipped, emberberry
  blurb too long), growth counter colliding with moisture drops, wrong
  bonus text (40c instead of 20c -> 80c instead of 40c). These were genuine
  post-write edits (render.js, world.js, config.js, main.js revised).
- main.ts smoke test twice: exit 0 both, dossier.json byte-identical
  (sha256 e6fc000e…), 695,930 bytes (< 1.5 MiB cap), out/ 1.2M total.

## Still for the parent (not done here)
Create public GitHub repo `acakacak099-creator/best-gardening-game-20261201`
(README badges already assume this name), upload (freshness.json as sole
root commit first), set About (website
https://make.fun/bounty/best-gardening-game-20261201-2200), bundle
transcripts (this session only), kit check, submit via kit CLI before the
11:00 WIB R1 cutoff today.
