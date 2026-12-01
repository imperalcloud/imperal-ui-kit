import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DeclarativeRenderer, ImperalUIRoot } from '../src';
import type { UIAction, UINode } from '../src';

type StoryId =
  | 'canvas-live'
  | 'canvas-stress'
  | 'canvas-building'
  | 'canvas-empty'
  | 'room-talk'
  | 'room-ops';

const n = (type: string, props: Record<string, unknown> = {}): UINode => ({ type, props });

function buildCanvasLiveTree(): UINode {
  const now = Math.floor(Date.now() / 1000);
  const nodes = [
    {
      id: 'sess-webbee-uikit',
      kind: 'session',
      surface: 'terminal',
      name: 'Webbee · UI Kit',
      title: 'Webbee · UI Kit',
      state: 'work',
      task: 'Сборка и проверка Этапа 2 (DCanvas v2, ворота, каталог)',
      done: 6,
      all: 7,
      project: 'imperal-ui-kit',
      online: true,
      mode: 'autopilot',
      control: true,
      moved_at: now - 18,
    },
    {
      id: 'sess-claude-arch',
      kind: 'session',
      surface: 'mcp',
      name: 'Claude · Архитектор',
      title: 'Claude · Архитектор',
      state: 'wait',
      task: 'Осмотр кадров шага 2.3 и ревью ветки feat/ui-kit-next-part1',
      done: 3,
      all: 4,
      need: 'Проверить кадры холста и согласовать тег v1.0.0-alpha.1',
      needs: 1,
      project: 'imperal-cloud-main',
      online: true,
      mode: 'review',
      moved_at: now - 45,
    },
    {
      id: 'sess-desktop-app',
      kind: 'session',
      surface: 'terminal',
      name: 'Webbee · Desktop',
      title: 'Webbee · Desktop',
      state: 'work',
      task: 'Перенос вкладок оболочки и вида «Машина» в Tauri',
      done: 4,
      all: 6,
      project: 'webbee-code-desktop',
      online: true,
      mode: 'autopilot',
      moved_at: now - 32,
    },
    {
      id: 'sess-panel-sync',
      kind: 'session',
      surface: 'panel',
      name: 'Webbee · Панель',
      title: 'Webbee · Панель',
      state: 'idle',
      task: 'Ожидание релиза пакета @imperal/ui-kit',
      done: 5,
      all: 5,
      project: 'imperal-panel',
      online: true,
      moved_at: now - 420,
    },
    {
      id: 'auto-seo-weekly',
      kind: 'automation',
      surface: 'automation',
      name: 'SEO Weekly 7v7',
      title: 'SEO Weekly 7v7',
      state: 'fail',
      task: 'Сбор отчёта Google Search Console и Bing Webmaster',
      error: 'Истёк OAuth-токен для Bing Webmaster API (401)',
      project: 'imperal.io',
      online: false,
      moved_at: now - 610,
    },
    {
      id: 'auto-tokens-wcag',
      kind: 'automation',
      surface: 'automation',
      name: 'Контраст WCAG CI',
      title: 'Контраст WCAG CI',
      state: 'idle',
      task: '120 пар dark/light/osDark прошли без ошибок',
      done: 120,
      all: 120,
      project: 'imperal-design-tokens',
      online: true,
      moved_at: now - 150,
    },
  ];

  const links = [
    {
      id: 'lnk-1',
      from: 'sess-webbee-uikit',
      to: 'sess-claude-arch',
      about: 'Контракт v2 и кадры шага 2.2',
      expects: 'check',
      at: now - 300,
    },
    {
      id: 'lnk-2',
      from: 'sess-webbee-uikit',
      to: 'sess-claude-arch',
      about: 'Синтетический холст 2.3 готов',
      expects: 'check',
      at: now - 120,
    },
    {
      id: 'lnk-3',
      from: 'sess-webbee-uikit',
      to: 'sess-claude-arch',
      about: 'Отчёт по 62 типам и тестам SDK',
      expects: 'answer',
      at: now - 25,
    },
    {
      id: 'lnk-4',
      from: 'sess-desktop-app',
      to: 'sess-webbee-uikit',
      about: 'Ключ вида «Машина» в словаре',
      expects: 'answer',
      at: now - 90,
    },
    {
      id: 'lnk-5',
      from: 'sess-webbee-uikit',
      to: 'sess-panel-sync',
      about: 'Отказ от vendor/*.tgz после тега',
      at: now - 200,
    },
    {
      id: 'lnk-6',
      from: 'auto-tokens-wcag',
      to: 'sess-webbee-uikit',
      about: 'Токены синхронизированы',
      at: now - 140,
    },
  ];

  const board = {
    id: 'board-uikit-next',
    name: 'UI Kit Next · Часть 1',
    goal: 'Единый кит для панели, десктопа и 62 узлов SDK',
    color: 'blue',
    agents: {
      'sess-webbee-uikit': { x: 80, y: 120 },
      'sess-claude-arch': { x: 470, y: 120 },
      'sess-desktop-app': { x: 80, y: 400 },
      'sess-panel-sync': { x: 470, y: 400 },
      'auto-tokens-wcag': { x: 860, y: 120 },
      'auto-seo-weekly': { x: 860, y: 400 },
    },
    pairs: [
      {
        id: 'pair-kit-review',
        a: 'sess-webbee-uikit',
        b: 'sess-claude-arch',
        name: 'Ревью UI Kit Next',
        goal: 'Довести Этап 2 до сдачи ветки без расхождений с контрактом',
      },
      {
        id: 'pair-clients',
        a: 'sess-desktop-app',
        b: 'sess-panel-sync',
        name: 'Синхронизация клиентов',
        goal: 'Одинаковые виды и токены в панели и Webbee Desktop',
      },
    ],
  };

  return n('Canvas', {
    building: false,
    version: 42,
    built_at: now - 8,
    age_s: 8,
    fresh: true,
    counts: { work: 2, wait: 1, fail: 1, idle: 2 },
    board,
    board_version: 7,
    board_names: { 'board-uikit-next': 'UI Kit Next · Часть 1', 'board-ops': 'Инфраструктура' },
    nodes,
    links,
    selected_node_id: 'sess-webbee-uikit',
    interactive: true,
    show_controls: true,
    on_node_click: { action: 'canvas.node.select' },
    on_node_move: { action: 'canvas.node.move' },
    on_pair_upsert: { action: 'canvas.pair.upsert' },
    on_pair_delete: { action: 'canvas.pair.delete' },
    on_auto_layout: { action: 'canvas.layout.auto' },
  });
}

function buildCanvasStressTree(): UINode {
  const now = Math.floor(Date.now() / 1000);
  const states = ['work', 'wait', 'fail', 'idle'] as const;
  const surfaces = ['terminal', 'mcp', 'panel', 'telegram', 'automation'];
  const projects = ['imperal-ui-kit', 'imperal-panel', 'imperal-sdk', 'webbee-desktop', 'imperal.io', 'ops-vault'];

  const nodes = Array.from({ length: 32 }, (_, i) => {
    const state = states[i % 4];
    const kind = i >= 24 ? 'automation' : 'session';
    return {
      id: `node-${String(i + 1).padStart(2, '0')}`,
      kind,
      surface: kind === 'automation' ? 'automation' : surfaces[i % 4],
      name: kind === 'automation' ? `Автоматизация #${i - 23}` : `Агент #${i + 1}`,
      title: kind === 'automation' ? `Автоматизация #${i - 23}` : `Агент #${i + 1}`,
      state,
      task:
        state === 'fail'
          ? `Проверка узла ${i + 1}`
          : state === 'wait'
          ? `Ждёт решения по шагу ${i + 1}`
          : `Выполнение задачи #${i + 1}`,
      done: (i % 5) + 1,
      all: 6,
      need: state === 'wait' ? `Подтвердить действие #${i + 1}` : undefined,
      needs: state === 'wait' ? 1 : 0,
      error: state === 'fail' ? `Таймаут проверки узла ${i + 1}` : undefined,
      project: projects[i % projects.length],
      online: state !== 'fail',
      moved_at: now - (i * 17 + 5),
    };
  });

  // 32 links (some pairs have 2-3 messages to exercise +N folding, plus unique pairs)
  const linkPairs: Array<[number, number, string]> = [
    [0, 1, 'Синхронизация контракта'],
    [0, 1, 'Проверка 62 типов'],
    [0, 1, 'Отчёт сборки готов'],
    [1, 2, 'Обновление токенов'],
    [2, 3, 'Перенос вкладок'],
    [2, 3, 'Кадры 375/768/1440'],
    [3, 4, 'Правка фокуса'],
    [4, 5, 'Проверка контраста'],
    [5, 6, 'Сборка пакета'],
    [6, 7, 'Тест packed consumer'],
    [0, 6, 'Сводка по бандлу'],
    [1, 7, 'Проверка API агентов'],
    [7, 8, 'Маршруты комнат'],
    [8, 9, 'Событие node.move'],
    [8, 9, 'Версия доски 409'],
    [9, 10, 'Карточка ворот'],
    [10, 11, 'Режим только человек'],
    [11, 12, 'Сверка hunks DiffView'],
    [12, 13, 'Лента Ops turns'],
    [13, 14, 'Отмена задачи'],
    [14, 15, 'Статус агента wait'],
    [15, 16, 'Синхронизация SDK'],
    [16, 17, 'Регенерация reference'],
    [17, 18, 'Прогон 1900 тестов'],
    [18, 19, 'Очистка deprecated'],
    [19, 20, 'Санитайзер HTML'],
    [20, 21, 'Проверка URL'],
    [21, 22, 'Рендер DStage'],
    [22, 23, 'Темы MorphingCard'],
    [24, 0, 'Аудит WCAG AA'],
    [25, 8, 'Монитор панели'],
    [26, 16, 'Синхронизация веток'],
  ];

  const links = linkPairs.map(([a, b, about], idx) => ({
    id: `stress-link-${idx + 1}`,
    from: nodes[a].id,
    to: nodes[b].id,
    about,
    expects: idx % 3 === 0 ? 'check' : idx % 3 === 1 ? 'answer' : undefined,
    at: now - (idx * 12 + 3),
  }));

  const board = {
    id: 'board-stress-32',
    name: 'Нагрузочный стенд · 32 узла / 32 связи',
    goal: 'Проверка маршрутизации, свёртки +N и расстановки подписей без наложений',
    color: 'violet',
    agents: {},
    pairs: [
      {
        id: 'pair-stress-1',
        a: 'node-01',
        b: 'node-02',
        name: 'Ядро и UI Kit',
        goal: 'Контракт узлов и валидация',
      },
      {
        id: 'pair-stress-2',
        a: 'node-09',
        b: 'node-10',
        name: 'Ворота и доски',
        goal: 'Обработка событий человека',
      },
      {
        id: 'pair-stress-3',
        a: 'node-17',
        b: 'node-18',
        name: 'SDK и тесты',
        goal: 'Покрытие 62 типов',
      },
    ],
  };

  return n('Canvas', {
    building: false,
    version: 99,
    built_at: now - 4,
    age_s: 4,
    fresh: true,
    counts: { work: 8, wait: 8, fail: 8, idle: 8 },
    board,
    board_version: 12,
    nodes,
    links,
    interactive: true,
    show_controls: true,
  });
}

function buildCanvasBuildingTree(): UINode {
  return n('Canvas', {
    building: true,
    version: 0,
    nodes: [],
    links: [],
    show_controls: true,
  });
}

function buildCanvasEmptyTree(): UINode {
  return n('Canvas', {
    building: false,
    version: 1,
    fresh: true,
    counts: { work: 0, wait: 0, fail: 0, idle: 0 },
    nodes: [],
    links: [],
    show_controls: true,
  });
}

function buildRoomTalkTree(dockOpen?: boolean): UINode {
  const now = Math.floor(Date.now() / 1000);
  const isoAgo = (sec: number) => new Date((now - sec) * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const diffNode = n('DiffView', {
    path: 'imperal-ui-kit/src/components/DGateCard.tsx',
    language: 'tsx',
    additions: 6,
    deletions: 2,
    hunks: [
      {
        header: '@@ -84,7 +84,11 @@ export const DGateCard',
        lines: [
          { type: 'context', old_line: 84, new_line: 84, text: 'const isPanelOnly = Boolean(requires_panel_release);' },
          { type: 'del', old_line: 85, text: 'const canDecide = !isResolved;' },
          { type: 'del', old_line: 86, text: 'const badge = "Confirm";' },
          { type: 'add', new_line: 85, text: 'const canDecide = !isResolved && !readOnly;' },
          { type: 'add', new_line: 86, text: 'const badge = isPanelOnly ? "Только человек · панель" : "Нужно твоё да";' },
          { type: 'context', old_line: 87, new_line: 87, text: 'return (' },
        ],
      },
    ],
  });

  const gatePanelRelease = n('GateCard', {
    confirmation_id: 'conf_rel_8821',
    action: 'stripe.charge_invoice',
    app_id: 'billing',
    user_id: 'imp_u_tE-J9c_NxX',
    created_at: now - 40,
    ttl: 300,
    requires_panel_release: true,
    human_only: true,
    params: { amount_usd: 149, customer: 'acme-prod', reason: 'Annual renewal' },
    on_decide: { action: 'gate.decide' },
  });

  const gateRegular = n('GateCard', {
    confirmation_id: 'conf_deploy_412',
    action: 'ssh.restart_service',
    app_id: 'conn-ssh',
    user_id: 'imp_u_tE-J9c_NxX',
    created_at: now - 95,
    ttl: 300,
    requires_panel_release: false,
    params: { host: '10.88.0.14', service: 'imperal-panel' },
    on_decide: { action: 'gate.decide' },
  });

  const feed = n('MessageFeed', {
    conversation_id: 'conv_uikit_next',
    has_more: true,
    next_before_seq: 118,
    on_load_more: { action: 'message.load_more' },
    messages: [
      {
        id: 'm119',
        seq: 119,
        role: 'user',
        kind: 'request',
        surface: 'panel',
        author_name: 'Валентин',
        content: 'Проверь правки DGateCard и покажи дифф перед перезапуском сервиса.',
        ts: isoAgo(160),
      },
      {
        id: 'm120',
        seq: 120,
        role: 'user',
        kind: 'tool',
        surface: 'terminal',
        content: 'git diff imperal-ui-kit/src/components/DGateCard.tsx -> +6 / -2',
        ts: isoAgo(140),
      },
      {
        id: 'm121',
        seq: 121,
        role: 'assistant',
        kind: 'agent',
        surface: 'mcp',
        author_name: 'Claude · Ядро и шлюз',
        content: 'Клод: проверил контракт — requires_panel_release остаётся kernel-owned и отбрасывается валидатором для author.',
        ts: isoAgo(120),
      },
      {
        id: 'm122',
        seq: 122,
        role: 'assistant',
        kind: 'final',
        surface: 'terminal',
        author_name: 'Webbee',
        content: 'Вот изменение в `DGateCard` и карточка подтверждения перед перезапуском панели:',
        ts: isoAgo(95),
        cards: [diffNode, gateRegular],
      },
      {
        id: 'm123',
        seq: 123,
        role: 'assistant',
        kind: 'note',
        surface: 'panel',
        content: 'Ветка feat/ui-kit-next-part1 готова к проверке без публикации тега.',
        ts: isoAgo(30),
      },
    ],
  });

  const composer = n('MessageComposer', {
    placeholder: 'Напиши сообщение или /команду...',
    allow_attachments: true,
    on_send: { action: 'message.send' },
  });

  return n('WorkspaceShell', {
    active_view: 'talk',
    views: [
      { id: 'talk', label: 'Разговор', badge: 2 },
      { id: 'canvas', label: 'Холст' },
      { id: 'timeline', label: 'Лента' },
      { id: 'files', label: 'Файлы', disabled: true },
    ],
    header: n('Header', {
      text: 'UI Kit Next · Разговор и ворота',
      subtitle: 'Проверка DMessageFeed, DMessageComposer, DGateCard, DDiffView',
      icon: 'layers',
      status_summary: { work: 2, wait: 1, fail: 0, idle: 3 },
      badges: [{ label: 'feat/ui-kit-next-part1', tone: 'info' }],
      actions: [
        n('button', {
          label: 'Обновить',
          variant: 'secondary',
          size: 'sm',
          on_click: { action: 'call', function: 'refresh' },
        }),
      ],
    }),
    center: n('Stack', {
      direction: 'column',
      gap: 4,
      children: [feed, composer],
    }),
    ...(dockOpen !== undefined ? { right_dock_open: dockOpen } : {}),
    right_dock: n('SlideOver', {
      ...(dockOpen !== undefined ? { open: dockOpen } : {}),
      mode: 'docked',
      title: 'Контроль и ворота',
      children: [
        n('AgentPresence', {
          status: 'wait',
          action: 'Ожидает решения по денежному действию',
          need: 'Подтвердить списание в панели',
          needs: 1,
          progress: 86,
        }),
        gatePanelRelease,
      ],
    }),
    on_view_change: { action: 'workspace.view.change' },
    on_toggle_right_dock: { action: 'workspace.dock.toggle' },
  });
}

function buildRoomOpsTree(): UINode {
  const now = Math.floor(Date.now() / 1000);
  return n('Stack', {
    direction: 'column',
    gap: 5,
    children: [
      n('Header', {
        text: 'Операции, сцена и состояния агентов',
        subtitle: 'DTimeline (turns/active_tasks/processes), DAgentPresence, DStage, MorphingCard',
        icon: 'activity',
        status_summary: { work: 1, wait: 1, fail: 1, idle: 2 },
      }),
      n('Grid', {
        columns: 2,
        gap: 4,
        children: [
          n('AgentPresence', { status: 'work', action: 'Прогоняю 182 теста Vitest', progress: 72 }),
          n('AgentPresence', { status: 'wait', action: 'Жду подтверждения владельца', need: 'Согласовать выпуск v1.0.0', needs: 1 }),
          n('AgentPresence', { status: 'fail', action: 'Ошибка доступа к Bing API', progress: 40 }),
          n('AgentPresence', { status: 'idle', action: 'Контракт 62/62 проверен', progress: 100 }),
        ],
      }),
      n('Timeline', {
        on_cancel_task: { action: 'task.cancel' },
        active_tasks: [
          {
            task_id: 'tsk-901',
            app_id: 'imperal-ui-kit',
            message_preview: 'Сборка и проверка packed consumer',
            status: 'running',
            progress: 68,
            progress_message: 'vite build (11 chunks)',
            created_at: now - 42,
            completed_at: null,
            duration_ms: 42000,
            visible: true,
          },
        ],
        processes: [
          {
            name: 'tokens-wcag-guard',
            app_id: 'imperal-design-tokens',
            status: 'running',
            last_run: '2 мин назад',
            interval: '15m',
            description: 'Проверка контраста WCAG AA по 120 парам',
          },
          {
            name: 'sdk-reference-sync',
            app_id: 'imperal-sdk',
            status: 'idle',
            last_run: '14 мин назад',
            interval: '1h',
            description: 'Сверка 62 визуальных типов SDK и каталога',
          },
        ],
        turns: [
          {
            ref: 'turn-418',
            finished_at_ms: Date.now() - 120000,
            failed_count: 0,
            duration_ms: 3420,
            steps: [
              { step_id: 'st-1', app_id: 'imperal-ui-kit', tool: 'contract:check', intent: 'read', ok: true, duration_ms: 210 },
              { step_id: 'st-2', app_id: 'imperal-ui-kit', tool: 'vitest', intent: 'read', ok: true, duration_ms: 2890 },
            ],
          },
          {
            ref: 'turn-417',
            finished_at_ms: Date.now() - 480000,
            failed_count: 1,
            duration_ms: 1940,
            steps: [
              { step_id: 'st-3', app_id: 'bing-webmaster', tool: 'fetch_queries', intent: 'read', ok: false, duration_ms: 1940 },
            ],
          },
        ],
      }),
      n('Stage', {
        id: 'stage-check-01',
        title: 'npm run check · @imperal/ui-kit',
        command: 'npm --prefix imperal-ui-kit run check',
        status: 'active',
        telemetry: { tests: '182 passed', coverage: '74.0%', bundle: '217 KB / 220 KB' },
        hotkeys: [{ key: 'R', label: 'Перезапустить', action: 'rerun' }],
        children: [
          n('Code', {
            language: 'bash',
            content: 'contract ok: 62 SDK visual types, 76 registered types\nwcag ok: 120 pairs verified\npacked lazy entry JS: 935/100000; split chunks: 11',
          }),
        ],
      }),
      n('MorphingState', {
        context: 'Синхронизация UI Kit Next',
        summary: 'Все 62 узла и валидатор kernelOwnedFields готовы в ветке feat/ui-kit-next-part1',
        urgency: 'normal',
        risk: 'write',
        confirm_label: 'Подтвердить действие',
        metrics: { 'Типов в контракте': 62, 'Тестов SDK': 1900, 'Тестов UI Kit': 182 },
        affordances: [
          { id: 'review', label: 'Открыть ревью', primary: true, risk: 'read' },
          { id: 'sync', label: 'Пересобрать каталог', risk: 'write', requires_confirmation: true },
        ],
      }),
    ],
  });
}

function App() {
  const params = new URLSearchParams(window.location.search);
  const initialStory = (params.get('story') as StoryId) || 'canvas-live';
  const initialTheme = params.get('theme') === 'light' ? 'light' : 'dark';
  const dockParam = params.get('dock');
  const initialDock: boolean | undefined =
    dockParam === 'open' ? true : dockParam === 'closed' ? false : undefined;
  const [story] = useState<StoryId>(initialStory);
  const [theme] = useState<'dark' | 'light'>(initialTheme);
  const [dockOpen, setDockOpen] = useState<boolean | undefined>(initialDock);
  const [lastAction, setLastAction] = useState<string>('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const handleAction = (action: UIAction) => {
    setLastAction(JSON.stringify(action));
    if (action.action === 'workspace.dock.toggle' || action.function === 'workspace.dock.toggle') {
      setDockOpen((prev) => (typeof action.params?.open === 'boolean' ? action.params.open : !(prev ?? true)));
    }
  };

  let node: UINode;
  switch (story) {
    case 'canvas-stress':
      node = buildCanvasStressTree();
      break;
    case 'canvas-building':
      node = buildCanvasBuildingTree();
      break;
    case 'canvas-empty':
      node = buildCanvasEmptyTree();
      break;
    case 'room-talk':
      node = buildRoomTalkTree(dockOpen);
      break;
    case 'room-ops':
      node = buildRoomOpsTree();
      break;
    case 'canvas-live':
    default:
      node = buildCanvasLiveTree();
      break;
  }

  const isFullViewportCanvas = story.startsWith('canvas-');
  const isShell = story === 'room-talk';

  return (
    <ImperalUIRoot
      onAction={handleAction}
      locale="ru"
      className="min-h-screen bg-[var(--imp-color-surface-0)] text-[var(--imp-color-text)]"
    >
      <div
        data-story={story}
        data-theme-active={theme}
        data-last-action={lastAction}
        style={
          isFullViewportCanvas
            ? { width: '100vw', height: '100vh', padding: 16, boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }
            : isShell
            ? { width: '100%', minHeight: '100vh' }
            : { maxWidth: 1180, margin: '0 auto', padding: 24 }
        }
      >
        <DeclarativeRenderer node={node} root={false} onAction={handleAction} />
      </div>
    </ImperalUIRoot>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(<App />);
}
