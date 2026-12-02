# Imperal UI Kit Guard (`tools/kit-guard`)

Build-time guard that keeps every Imperal frontend (`imperal.io`, `imperal-panel`, `webbee-code-desktop`, `docs.imperal.io`) aligned with `@imperal/design-tokens` and `@imperal/ui-kit`.

## Canonical Rule IDs

| Rule ID | What it checks | Exemptions (`allowPaths`) |
|---|---|---|
| `G1-NO-RAW-COLOR` | Raw color literals (`#hex`, `rgb/rgba`, `hsl/hsla`, `oklch/oklab`) outside `@imperal/design-tokens`. Allows `color-mix(..., var(--imp-*), ...)` and canonical token fallbacks `var(--imp-*, <fallback>)`. | Explicit relative file paths only (no wildcards) — e.g. server-side `next/og` `ImageResponse` files (`icon.tsx`, `apple-icon.tsx`, `opengraph-image.tsx`, `OG_CARD_THEME` module) where CSS custom properties cannot run. |
| `G2-NO-PALETTE-TAILWIND` | Direct Tailwind color-palette classes (`bg-gray-900`, `text-blue-500`, `border-white/10`, etc.). | **None** — exemptions are forbidden; use semantic utilities from `@imperal/design-tokens/semantic-utilities.css`. |
| `G3-NO-IMP-OVERRIDE` | Declaring or overriding `--imp-*` tokens (or local raw-color CSS custom properties) outside `@imperal/design-tokens`. | Explicit paths only — e.g. `ThemeRoot.tsx` applying a validated `AgencyTheme`. |
| `G4-NO-DUPLICATE-COMPONENT` | Local components duplicating `@imperal/ui-kit` catalog names (`catalog/components.json`), overriding kit types via `registerComponent(...)`, or listed in `knownDuplicates`. | Explicit paths only (e.g. bespoke marketing hero sections, which remain checked by G1–G3). |
| `G5-NO-LOCAL-KIT-DEP` | `file:../` or local `.tgz` dependencies for `@imperal/ui-kit` / `@imperal/design-tokens` in `package.json`. | Explicit paths only (normally none). |

## Known Limitation of `G4-NO-DUPLICATE-COMPONENT` and `knownDuplicates`

By default, `G4-NO-DUPLICATE-COMPONENT` matches local component filenames and exported component symbols against the canonical component names and aliases in `catalog/components.json` (plus duplicate `registerComponent(...)` calls). That reliably blocks any new duplicate named after a kit component (`Button`, `Card`, `Modal`, `Tabs`, `Tooltip`, etc.), but cannot infer by AST alone that a domain-named wrapper such as `HiveCard.tsx`, `SignupModal.tsx`, `PlanCard.tsx`, or `PageFaq.tsx` duplicates a kit primitive.

To track historical domain-named duplicates in the ratchet baseline and ensure they are migrated instead of multiplying, declare them as explicit relative paths in `knownDuplicates` inside `kit-guard.config.json`:

```json
{
  "knownDuplicates": [
    { "path": "src/components/marketing/HiveCard.tsx", "replacement": "DCard" },
    { "path": "src/components/marketing/SignupModal.tsx", "replacement": "DDialog" }
  ]
}
```

- Every `knownDuplicates` entry must be an explicit relative path (wildcards are rejected).
- If a file is already caught by name-based `G4`, it is reported once (no double counting).
- Once a duplicate file is migrated and deleted, its `G4` finding disappears automatically and the ratchet baseline shrinks.

## Audit Count Delta Explanation (Guard vs Phase-0 Audit)

Running the guard without a baseline or project config reports **1376** findings on `imperal.io` (`G1: 582, G2: 760, G3: 29, G4: 5`) and **26** on `webbee-code-desktop` (`G1: 16, G2: 8, G3: 2`), compared to **1405** and **35** in the initial Phase-0 grep inventory: the guard strips comments, permits `color-mix()` / canonical `var(--imp-*, fallback)` expressions, and in bare mode `G4` counts only catalog-name matches (5 on `imperal.io`) until domain-named duplicates are registered via `knownDuplicates` (see `configs/imperal.io.kit-guard.json`).

## Usage

```bash
# Check project against kit-guard.config.json and ratchet baseline
node tools/kit-guard/cli.mjs --root ../imperal.io --config tools/kit-guard/configs/imperal.io.kit-guard.json

# Generate or tighten ratchet baseline (only shrinks debt)
node tools/kit-guard/cli.mjs --root ../imperal.io --config tools/kit-guard/configs/imperal.io.kit-guard.json --update-baseline

# Strict mode (fail on any finding, ignoring baseline)
node tools/kit-guard/cli.mjs --root ../imperal.io --config tools/kit-guard/configs/imperal.io.kit-guard.json --no-baseline --json
```
