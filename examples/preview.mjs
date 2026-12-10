// Local SSR preview server for visual verification of @imperal/ui-kit components
// across dark/light themes and viewports (375 / 768 / 1440px).
// Usage: node examples/preview.mjs [port]   (after `npm run build`)
import http from 'node:http';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DeclarativeRenderer, ImperalUIProvider } from '../dist/index.js';

const port = Number(process.argv[2] || 4199);
const css = fs.readFileSync(new URL('../dist/styles.css', import.meta.url), 'utf8');
const T = (content) => ({ type: 'Text', props: { content } });

const showcaseTree = {
  type: 'Stack',
  props: {
    direction: 'column',
    gap: 5,
    children: [
      {
        type: 'Header',
        props: {
          text: 'Imperal UI Kit Showcase',
          subtitle: 'Semantic tokens, dark & light themes, responsive layout & WCAG AA',
          level: 1,
          badges: [
            { label: '64 SDK Types', tone: 'info' },
            { label: 'WCAG AA', tone: 'success' },
          ],
          actions: [
            { type: 'Button', props: { label: 'Primary Action', variant: 'primary' } },
            { type: 'Button', props: { label: 'Secondary', variant: 'secondary' } },
          ],
        },
      },
      {
        type: 'Stats',
        props: {
          columns: 4,
          children: [
            { type: 'Stat', props: { label: 'Visual Types', value: '64', trend: '+2', trend_direction: 'up', color: 'blue' } },
            { type: 'Stat', props: { label: 'Tests Passing', value: '230', trend: '100%', trend_direction: 'up', color: 'green' } },
            { type: 'Stat', props: { label: 'CSS Budget', value: '96 KB', trend: '<120 KB', trend_direction: 'up', color: 'purple' } },
            { type: 'Stat', props: { label: 'Token Leaks', value: '0', trend: 'strict', trend_direction: 'neutral', color: 'gray' } },
          ],
        },
      },
      {
        type: 'Card',
        props: {
          title: 'Semantic Badges, Avatars & Progress',
          subtitle: 'Zero primitive palette classes or raw rgb() literals',
          content: {
            type: 'Stack',
            props: {
              direction: 'column',
              gap: 4,
              children: [
                {
                  type: 'Stack',
                  props: {
                    direction: 'row',
                    gap: 2,
                    children: [
                      { type: 'Badge', props: { label: 'Blue', color: 'blue', dot: true } },
                      { type: 'Badge', props: { label: 'Green', color: 'green', dot: true } },
                      { type: 'Badge', props: { label: 'Yellow', color: 'yellow', dot: true } },
                      { type: 'Badge', props: { label: 'Orange', color: 'orange', dot: true } },
                      { type: 'Badge', props: { label: 'Red', color: 'red', dot: true } },
                      { type: 'Badge', props: { label: 'Purple', color: 'purple', dot: true } },
                      { type: 'Badge', props: { label: 'Gray', color: 'gray' } },
                    ],
                  },
                },
                {
                  type: 'Stack',
                  props: {
                    direction: 'row',
                    gap: 3,
                    children: [
                      { type: 'Avatar', props: { name: 'Ada Lovelace', size: 'sm' } },
                      { type: 'Avatar', props: { name: 'Grace Hopper', size: 'md' } },
                      { type: 'Avatar', props: { name: 'Linus Torvalds', size: 'md' } },
                      { type: 'Avatar', props: { name: 'Webbee Agent', size: 'lg', shape: 'square' } },
                    ],
                  },
                },
                {
                  type: 'Grid',
                  props: {
                    columns: 2,
                    gap: 4,
                    children: [
                      { type: 'Progress', props: { value: 78, color: 'blue', label: 'Primary build', show_value: true } },
                      { type: 'Progress', props: { value: 64, color: 'yellow', label: 'Warning threshold', show_value: true } },
                    ],
                  },
                },
                {
                  type: 'Stack',
                  props: {
                    direction: 'row',
                    gap: 4,
                    children: [
                      { type: 'Progress', props: { value: 85, variant: 'circular', color: 'green', label: 'Coverage', show_value: true } },
                      { type: 'Progress', props: { value: 45, variant: 'circular', color: 'yellow', label: 'Queue', show_value: true } },
                      { type: 'Progress', props: { value: 92, variant: 'circular', color: 'purple', label: 'Cache', show_value: true } },
                    ],
                  },
                },
              ],
            },
          },
        },
      },
      {
        type: 'Card',
        props: {
          title: 'Declarative Toasts (ui.Toast)',
          subtitle: 'All 4 severities + optional action button',
          content: {
            type: 'Grid',
            props: {
              columns: 2,
              gap: 3,
              children: [
                { type: 'Toast', props: { title: 'Saved', message: 'Settings persisted to workspace.', variant: 'success', duration: 0 } },
                { type: 'Toast', props: { title: 'Sync notice', message: 'Tokens aligned with v0.5.0.', variant: 'info', duration: 0 } },
                { type: 'Toast', props: { title: 'Rate limit near', message: '85% of quota consumed.', variant: 'warn', duration: 0 } },
                {
                  type: 'Toast',
                  props: {
                    title: 'Upload failed',
                    message: 'Gateway returned 503. Retry when ready.',
                    variant: 'error',
                    duration: 0,
                    action: { action: 'call', function: 'retry' },
                    action_label: 'Retry now',
                  },
                },
              ],
            },
          },
        },
      },
      {
        type: 'Card',
        props: {
          title: 'DataTable (selectable + searchable + pagination)',
          content: {
            type: 'DataTable',
            props: {
              selectable: true,
              searchable: true,
              search_placeholder: 'Filter contributors…',
              page_size: 3,
              sticky_header: true,
              max_height: 280,
              bulk_actions: [
                { label: 'Approve selected', variant: 'primary', action: { action: 'call', function: 'approve' } },
                { label: 'Archive', variant: 'danger', action: { action: 'call', function: 'archive' } },
              ],
              columns: [
                { key: 'name', label: 'Name', sortable: true },
                { key: 'role', label: 'Role', sortable: true },
                { key: 'status', label: 'Status', sortable: true },
              ],
              rows: [
                { id: 'u1', name: 'Ada Lovelace', role: 'Architect', status: 'Active' },
                { id: 'u2', name: 'Grace Hopper', role: 'Compiler Lead', status: 'Active' },
                { id: 'u3', name: 'Linus Torvalds', role: 'Kernel Maintainer', status: 'Active' },
                { id: 'u4', name: 'Margaret Hamilton', role: 'Flight Software', status: 'Review' },
              ],
            },
          },
        },
      },
      {
        type: 'Grid',
        props: {
          columns: 2,
          gap: 4,
          children: [
            {
              type: 'GateCard',
              props: {
                confirmation_id: 'conf_preview_1',
                action: 'deploy_release',
                app_id: 'ui-kit',
                user_id: 'imp_u_demo',
                requires_panel_release: false,
                human_only: true,
              },
            },
            {
              type: 'DiffView',
              props: {
                path: 'src/components/DProgress.tsx',
                additions: 1,
                deletions: 1,
                hunks: [
                  {
                    header: '@@ -101,3 +101,3 @@',
                    lines: [
                      { kind: 'context', text: 'cx={diameter / 2}' },
                      { kind: 'del', text: 'stroke="rgb(31 41 55 / 0.6)"' },
                      { kind: 'add', text: 'stroke="var(--imp-color-border-subtle)"' },
                    ],
                  },
                ],
              },
            },
          ],
        },
      },
      {
        type: 'Card',
        props: {
          title: 'DCanvas (code-split building state)',
          content: {
            type: 'Canvas',
            props: {
              building: true,
              height: 180,
              nodes: [],
              links: [],
            },
          },
        },
      },
    ],
  },
};

const modalTree = {
  type: 'Modal',
  props: {
    title: 'Publish @imperal/ui-kit v0.4.0',
    subtitle: 'Review sizing, responsive bottom-sheet / centered layout, and contrast across themes.',
    size: 'lg',
    confirm_label: 'Confirm publish',
    cancel_label: 'Cancel',
    content: {
      type: 'Stack',
      props: {
        direction: 'column',
        gap: 3,
        children: [
          T('All 64 SDK visual node types are registered, validated against contracts/imperal-sdk-ui.json, and pass automated axe checks.'),
          {
            type: 'Stack',
            props: {
              direction: 'row',
              gap: 2,
              children: [
                { type: 'Badge', props: { label: 'Zero palette leaks', color: 'green', dot: true } },
                { type: 'Badge', props: { label: 'CSS 96 KB', color: 'blue' } },
              ],
            },
          },
        ],
      },
    },
  },
};

function renderHtml(theme, view) {
  const tree = view === 'modal' ? modalTree : showcaseTree;
  const body = renderToStaticMarkup(
    React.createElement(
      ImperalUIProvider,
      { theme, locale: 'en', contained: false },
      React.createElement(DeclarativeRenderer, { node: tree, root: false }),
    ),
  );
  return `<!doctype html>
<html lang="en" data-theme="${theme}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Imperal UI Kit Preview (${theme} / ${view})</title>
<style>${css}
html, body { margin: 0; padding: 0; background: var(--imp-color-surface-0); color: var(--imp-color-text); font-family: var(--imp-font-sans, system-ui, -apple-system, sans-serif); }
main { max-width: 1120px; margin: 0 auto; padding: 24px 16px 56px; }
</style>
</head>
<body><main>${body}</main></body>
</html>`;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
  const theme = url.searchParams.get('theme') === 'light' ? 'light' : 'dark';
  const view = url.searchParams.get('view') || 'showcase';
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(renderHtml(theme, view));
});

server.listen(port, '127.0.0.1', () => {
  console.log(`UI_KIT_PREVIEW_READY http://127.0.0.1:${port}`);
});
