# visual-diff

Deterministic CDP screenshot capture and pixelmatch visual regression CLI for Imperal web apps (`imperal.io`, `imperal-panel`, `webbee-code-desktop`).

## Commands

```bash
# 1. Record a frozen gateway snapshot (JSON + marketplace icons)
node tools/visual-diff/cli.mjs snapshot \
  --profile site \
  --out /abs/path/to/gateway-snapshot.json

# 2. Capture full-page shots (375, 768, 1440 x dark, light) with frozen snapshot & animations
node tools/visual-diff/cli.mjs capture \
  --project site \
  --url http://127.0.0.1:3146 \
  --snapshot /abs/path/to/gateway-snapshot.json \
  --out /abs/path/to/after

# 3. Compare before vs after (default threshold=0, max-diff-percent=0)
node tools/visual-diff/cli.mjs compare \
  --before /abs/path/to/before \
  --after /abs/path/to/after \
  --diff /abs/path/to/diff \
  --report /abs/path/to/diff-report.md

# 4. Measure same-build determinism noise (run1 vs run2)
node tools/visual-diff/cli.mjs noise \
  --project site \
  --url http://127.0.0.1:3146 \
  --snapshot /abs/path/to/gateway-snapshot.json \
  --out /abs/path/to/noise-check
```

## Frozen Next.js Builds (`imperal.io`)

Next.js inlines `NEXT_PUBLIC_*` at build time and caches ISR/fetch responses in `.next/cache/fetch-cache`.
To get a 100% deterministic frozen build and server against a recorded `gateway-snapshot.json`:

1. **Always remove `.next/cache/fetch-cache` before a frozen build** (otherwise Next.js can serve stale live gateway data cached from a prior build instead of the snapshot):

   ```bash
   rm -rf imperal.io/.next/cache/fetch-cache
   ```

2. **Build with `fetch-replay-preload.mjs` and `VISUAL_DIFF_SNAPSHOT_STRICT=1`:**

   ```bash
   cd imperal.io
   VISUAL_DIFF_SNAPSHOT=/abs/path/to/gateway-snapshot.json \
   VISUAL_DIFF_SNAPSHOT_STRICT=1 \
   NODE_OPTIONS="--import=/abs/path/to/imperal-ui-kit/tools/visual-diff/fetch-replay-preload.mjs" \
   pnpm run build
   ```

3. **Serve standalone build (`output: "standalone"`) with the same preload:**

   ```bash
   cp -R .next/static .next/standalone/.next/
   cp -R public .next/standalone/
   PORT=3146 HOSTNAME=127.0.0.1 \
   VISUAL_DIFF_SNAPSHOT=/abs/path/to/gateway-snapshot.json \
   VISUAL_DIFF_SNAPSHOT_STRICT=1 \
   NODE_OPTIONS="--import=/abs/path/to/imperal-ui-kit/tools/visual-diff/fetch-replay-preload.mjs" \
   node .next/standalone/server.js
   ```

## Animation Freezing

Enabled by default (disable only with `--no-freeze`). During capture, `capture.mjs`:

- Emulates `prefers-reduced-motion: reduce`
- Adds `.atmos-paused` to `<html>`
- Injects `FREEZE_CSS` (`animation-play-state: paused !important; transition-duration: 0s !important; caret-color: transparent !important;`)
- Pauses infinite Web Animations API (`document.getAnimations()`) at `currentTime = 0` and finishes finite animations
- Pauses SVG SMIL animations (`svg.pauseAnimations(); svg.setCurrentTime(0);`)

## Dynamic Masks

When an element renders unavoidable non-deterministic content (e.g. a live timestamp or external embed), pass `--mask-selector "<css>"` (repeatable) or `--mask-selectors "<s1,s2>"` during `capture`. Bounding boxes are saved into `manifest.json` (`maskRects`) and automatically ignored by `compare` (unless `--no-manifest-masks` is passed). Always document why each mask is needed.
