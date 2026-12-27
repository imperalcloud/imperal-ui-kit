<div align="center">

# 🐝 Imperal UI Kit (`@imperal/ui-kit`)

### Part of Imperal - The Ecosystem for AI, Agents, and People

**The React renderer for Imperal declarative UI: one `UINode` payload from an app or an agent becomes the same accessible, themeable interface in every host.**

[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/react-%3E%3D19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![Release](https://img.shields.io/github/v/tag/imperalcloud/imperal-ui-kit?label=release&color=FFB800)](https://github.com/imperalcloud/imperal-ui-kit/tags)
[![Protocol: ICNLI](https://img.shields.io/badge/protocol-ICNLI-ff6b00)](https://icnli.org)
[![Imperal Ecosystem](https://img.shields.io/badge/Imperal-Ecosystem-FFB800)](https://imperal.io)

[Documentation](https://docs.imperal.io) · [imperal-sdk](https://github.com/imperalcloud/imperal-sdk) · [Design tokens](https://github.com/imperalcloud/imperal-design-tokens) · [Imperal Panel](https://github.com/imperalcloud/imperal-panel)

</div>

---

## 🌐 Where it fits

Apps built with [`imperal-sdk`](https://github.com/imperalcloud/imperal-sdk) and AI agents answer with data and declarative UI, not HTML. `@imperal/ui-kit` turns that UI into React components. The [Imperal web workspace](https://github.com/imperalcloud/imperal-panel), the [imperal.io](https://imperal.io) site and other hosts all render through it, styled by [`@imperal/design-tokens`](https://github.com/imperalcloud/imperal-design-tokens), so an answer looks and behaves the same wherever people meet it.

- **Host-portable.** SDK payloads render without panel-only imports. The UI root owns the `.imperal-ui` CSS boundary, locale, direction, theme, action and confirmation adapters, error reporting and an optional app-icon adapter.
- **Covers the SDK.** `contracts/imperal-sdk-ui.json` lists the SDK visual types (64 today: cards, tables, forms, charts, graphs, timelines, modals, toasts, a canvas, message feeds and more), and `npm run check` fails if one is missing.
- **Accessible and safe by default.** Keyboard and focus handling, accessible names, data fallbacks for charts, sanitized rich HTML.

---

## 📦 Installation

Install a tagged release straight from this repository:

```bash
npm install "git+https://github.com/imperalcloud/imperal-ui-kit.git#v0.11.0"
```

Peer dependencies: `react >= 19` and `react-dom >= 19`.

### Required: the `.imperal-ui` scope

The kit's stylesheet is scoped: every rule in `@imperal/ui-kit/styles.css` applies only inside an element with
class `imperal-ui`. The host must put class `imperal-ui` on an ancestor of every kit piece, for example
`<body class="imperal-ui">`, or kit styles do not apply and the pieces show unstyled.

- `DeclarativeRenderer`, `ImperalUIRoot` and `ImperalUIProvider` (without `asChild`) create that ancestor themselves.
- The `@imperal/ui-kit/shell`, `@imperal/ui-kit/work` and `@imperal/ui-kit/controls` pieces do not: mount them
  under `<body class="imperal-ui">` (or another ancestor with the class), or inside `ImperalUIRoot`.

In development builds the kit warns once per page in the console when one of its roots renders with no
`.imperal-ui` ancestor. Production builds and server rendering never warn.

### Shell and work pieces (v0.8.0)

The pieces every Imperal surface shares - desktop, panel and mobile - with their data and actions from the host:

- `@imperal/ui-kit/shell`: `HeaderBar`, `NavRail`, `StartLauncher`, `AppIcon`, `SidebarSection`, `ProjectRow`,
  `NotificationBell`, `ConnectionBadgeView`, `CloudSyncBadge` and the shell context.
- `@imperal/ui-kit/work`: `UnifiedPromptComposer`, `FunctionCallRow`, `AgentActivityGroup`, `UnifiedSessionsHub`,
  `DecisionCard`, `ByollmQuickControl`, `UnifiedSecurityCenter`, `ChatBubble`, `AgentMessageCard`, `HiveHome`.

Their words come through `<TextProvider locale t tCount>` (the host's translator); without it they show English.

---

## 🚀 Quick start

```tsx
import { DeclarativeRenderer, type UINode } from '@imperal/ui-kit';
import '@imperal/ui-kit/styles.css';

const node: UINode = {
  id: 'status',
  type: 'Alert',
  props: { message: 'Ready', type: 'success' },
};

export function Preview() {
  return (
    <DeclarativeRenderer
      node={node}
      theme="system"
      locale="en"
      onAction={async action => {
        // Route the action through your host application.
      }}
      onError={(error, context) => reportError(error, context)}
    />
  );
}
```

`DeclarativeRenderer` creates the scoped root by default. For several renderers under one boundary, use `ImperalUIRoot` from `@imperal/ui-kit/provider` and pass `root={false}` to nested renderers.

---

## 🧩 Public entry points

| Import | What it gives you |
| :--- | :--- |
| `@imperal/ui-kit` | The renderer and the complete component API |
| `@imperal/ui-kit/provider` | The lightweight root/provider and UI primitives |
| `@imperal/ui-kit/lazy` | An opt-in deferred renderer for hosts that want a small first JavaScript payload |
| `@imperal/ui-kit/types` | Type-only contract entry |
| `@imperal/ui-kit/styles.css` | The scoped stylesheet |

```tsx
import { ImperalUIRoot, Skeleton } from '@imperal/ui-kit/provider';
import { LazyDeclarativeRenderer } from '@imperal/ui-kit/lazy';
import type { UINode } from '@imperal/ui-kit/types';

export function DeferredPreview({ node }: { node: UINode }) {
  return (
    <ImperalUIRoot>
      <LazyDeclarativeRenderer
        root={false}
        node={node}
        fallback={<Skeleton className="min-h-32" />}
      />
    </ImperalUIRoot>
  );
}
```

The lazy entry point defers the full renderer while keeping provider, registry, action and error-boundary behavior. Package metadata marks only the stylesheet as side-effectful, so JavaScript exports stay tree-shakeable.

---

## 🎨 Behavior you can rely on

- **Stable refreshes.** Use `node.id` (or `node.key`) as stable identity. Increment `node.revision` when local UI state must reset on purpose. Controls take refreshed values while equivalent rerenders keep in-progress edits.
- **Responsive sizing.** Semantic tokens, `rem`, `clamp()` and bounded viewport units. Dialogs and slideovers use dynamic viewport units and mobile-first layouts; tables and visualizations offer overflow or accessible data fallbacks.
- **Focus and async actions.** Dialogs and slideovers trap focus, restore it on close, close on Escape and lock background scrolling. Menus follow menu-button keyboard semantics. Buttons and forms show pending and error state and block duplicate submissions.
- **Content safety.** Rich HTML is sanitized during SSR and in the browser; sandboxed content stays isolated.
- **Tokens, not hard-coded colors.** `src/styles.css` consumes `@imperal/design-tokens`; hard-coded Tailwind palette classes are rejected by lint.

---

## 🧪 Development

```bash
npm install
npm run check
```

The check gate runs ESLint with a11y rules, TypeScript, the SDK contract check, coverage thresholds, production and package builds, CSS isolation, bundle budgets, strict SSR rendering, a dependency audit and a clean packed-consumer build. Design tokens come from the sibling `@imperal/design-tokens` repository and are compiled into `dist/styles.css`, so consumers do not need that checkout.

Releases are reviewed commits with a version tag; hosts pin an exact tag and keep a tested rollback.

---

## 🌐 The Imperal Ecosystem

Imperal is one ecosystem that unites AI, agents, and people. The UI kit is how all of its answers look.

| Part | What it is | License |
| :--- | :--- | :--- |
| [Imperal Cloud](https://imperal.io) | The platform: accounts, memory, apps and the marketplace | Service |
| [imperal-panel](https://github.com/imperalcloud/imperal-panel) | The open web workspace for people and agents | AGPL-3.0 |
| [Webbee Code](https://github.com/imperalcloud/webbee-code) | The open-source terminal coding agent | GPL-3.0-or-later |
| [imperal-mcp](https://github.com/imperalcloud/imperal-mcp) | Memory, a code map, undo and a fact check for Claude Code, Cursor, Codex, Gemini CLI and other MCP clients | GPL-3.0-only |
| [imperal-sdk](https://github.com/imperalcloud/imperal-sdk) | The Python SDK for apps and extensions | AGPL-3.0-only |
| **[@imperal/ui-kit](https://github.com/imperalcloud/imperal-ui-kit)** 📍 you are here | The React renderer for declarative UI | Apache-2.0 |
| [@imperal/design-tokens](https://github.com/imperalcloud/imperal-design-tokens) | Shared design tokens and theme presets | Apache-2.0 |
| [ICNLI](https://icnli.org) | The open protocol of the ecosystem | CC BY-SA 4.0 |

---

## 📜 License

Licensed under the [Apache License, Version 2.0](LICENSE). Report security issues to support@imperal.io.

<div align="center">

**Imperal - The Ecosystem for AI, Agents, and People.**
*Created by Valentin Scerbacov and built at [Imperal](https://imperal.io).* 🐝

</div>

## 🎛️ React controls

For apps that keep their own state, `@imperal/ui-kit/controls` gives plain controlled components on the same token classes as the declarative set:

```tsx
import { Button, IconButton, Input, Textarea, Select, Checkbox, Switch, RadioGroup, Slider } from '@imperal/ui-kit/controls';

<Button variant="primary" size="sm" onClick={save} loading={saving}>Save</Button>
<IconButton label="Delete row" icon={<Trash2 size={14} />} variant="ghost-danger" size="xs" onClick={remove} />
<Input value={q} onChange={e => setQ(e.target.value)} leading={<Search size={14} />} size="sm" />
<Switch label="Dark mode" checked={dark} onCheckedChange={setDark} />
```

Sizes `xs | sm | md | lg` (28 / 32 / 36 / 44 px) come from the design-token control scale; a touch pointer keeps 44 px. Variants: `primary`, `secondary` (outline), `ghost`, `ghost-danger`, `danger`, `danger-solid`, `link`. Your own utility classes always override the kit base.

The same entry has lists, choices and menus: `SegmentedControl` (a `tone` per option), `Tabs` (with counts), `Chip` (filter or removable tag), `ListRow` (actions at the end never wrap the row), `Popover`, `Menu`, `Tooltip`, `Toolbar`, `EmptyState`, `EmptySlot` (dashed "add one here"), `CountBadge` and `Skeleton`. Their looks are design-token roles you can use on your own markup too: `fill-primary`, `item-interactive`, `state-selected`, `empty-slot`, `segmented`, `chip`, `count-badge`.

## 🧩 Workspace Primitives & Design Rules (`@imperal/ui-kit/workspace`)

All desktop/panel workspace surfaces compose from canonical shell containers and content slots — host apps consume them directly with minimal or zero CSS overrides:

- **Popover Shell + Content**: `WorkspaceRailPopover` (`variant="default" | "island"`, `portal`, `alignToAnchor`, `anchorEl`, token `--imp-ws-rail-popover-top`) handles surface elevation, 14px radius, z-index, Escape, outside-click, and exclusive bus coordination. Inner content composes from `WorkspacePopoverHeader`, `WorkspacePopoverMeta`, `WorkspacePopoverMetaRow`, `WorkspacePopoverDivider`, `WorkspacePopoverActions`, and `WorkspacePopoverAction`.
- **Hover-First Rail Islands**: `useWorkspaceHoverPopover` provides the canonical 90ms hover open / 160ms close delay with click-to-pin for bottom rail triggers (Credits, BYO LLM, Account).
- **Modal Shell + Content**: `WorkspaceModal` (`size="sm" | "md" | "lg"`, `title`, `description`, `footer`) provides the shared modal shell with Escape, scrim click, and focus restoration; any modal renders its own content as `children`.
- **Sidebar Pointer DnD**: `useWorkspaceSidebarDnd` provides pointer-driven drag-and-drop (5px threshold, cloned rotated ghost, valid green drop zones for cross-project/section transfers, insertion indicators, edge auto-scroll, and `Alt+ArrowUp/Down` keyboard reordering).
- **Design-Language Invariants**: vertical scrollbars are hidden everywhere (horizontal scrollbars appear automatically when needed); row actions and message footers are strictly hover-only; zero hardcoded hex/rgb/hsl literals in `@imperal/ui-kit`.

