import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DeclarativeRenderer, ImperalUIRoot, type UIAction, type UINode } from '../src/index';

type StoryId = 'shell' | 'components';

const n = (type: string, props: Record<string, unknown> = {}): UINode => ({ type, props });

function buildShellTree(params: {
  activeView: 'talk' | 'canvas' | 'timeline' | 'files';
  activeRightTab: string;
  dockOpen: boolean | undefined;
  locale: 'ru' | 'en';
  theme: 'dark' | 'light';
}): UINode {
  const isRu = params.locale === 'ru';

  const headerNode = n('header', {
    text: isRu ? 'Пространство: Релиз UI Kit' : 'Space: UI Kit Release',
    level: 2,
    subtitle: isRu ? 'Единая оболочка · 4 вида · живые компоненты' : 'Single shell · 4 views · live components',
    icon: 'layers',
    badges: [
      { label: 'feat/part1', tone: 'info' },
      { label: isRu ? 'ветка' : 'branch', tone: 'neutral' },
    ],
    status_summary: { work: 2, wait: 1, idle: 3, fail: 0 },
    actions: [
      n('button', {
        label: params.theme === 'dark'
          ? (isRu ? 'Тема: тёмная' : 'Theme: dark')
          : (isRu ? 'Тема: светлая' : 'Theme: light'),
        variant: 'secondary',
        size: 'sm',
        on_click: { action: 'call', function: 'demo.theme.toggle' },
      }),
      n('button', {
        label: isRu ? 'Обновить' : 'Refresh',
        variant: 'primary',
        size: 'sm',
        on_click: { action: 'call', function: 'demo.refresh' },
      }),
    ],
  });

  const leftRail = n('stack', {
    direction: 'column',
    gap: 3,
    children: [
      n('text', {
        content: isRu ? 'Разговоры' : 'Conversations',
        variant: 'caption',
      }),
      n('list', {
        items: [
          {
            id: 'conv-1',
            title: isRu ? 'Оболочка и вкладки' : 'Shell and tabs',
            subtitle: isRu ? 'Терминал · 14 сообщений' : 'Terminal · 14 messages',
            selected: true,
          },
          {
            id: 'conv-2',
            title: isRu ? 'Контраст светлой темы' : 'Light theme contrast',
            subtitle: isRu ? 'Панель · 8 сообщений' : 'Panel · 8 messages',
          },
          {
            id: 'conv-3',
            title: isRu ? 'Холст v2 · нагрузка' : 'Canvas v2 · load test',
            subtitle: isRu ? 'Ожидает осмотра' : 'Awaiting review',
          },
        ],
      }),
    ],
  });

  const centerContent = n('stack', {
    direction: 'column',
    gap: 4,
    children: [
      n('alert', {
        type: 'info',
        title: isRu ? `Активный вид: ${params.activeView}` : `Active view: ${params.activeView}`,
        message: isRu
          ? 'Оболочка рендерит единый каркас DWorkspaceShell с шапкой DHeader, пристыкованной панелью DSlideOver и однострочными вкладками DTabs.'
          : 'Shell renders unified DWorkspaceShell with DHeader, docked DSlideOver inspector, and single-row DTabs.',
      }),
      n('grid', {
        columns: 3,
        children: [
          n('stat', { label: isRu ? 'В работе' : 'Working', value: '2', trend: '+1' }),
          n('stat', { label: isRu ? 'Ждёт тебя' : 'Waiting for you', value: '1' }),
          n('stat', { label: isRu ? 'Спокоен' : 'Idle', value: '3' }),
        ],
      }),
      n('card', {
        title: isRu ? 'Проверка адаптивности и сворачивания' : 'Responsive & overflow check',
        subtitle: isRu ? '375px / 768px / 1440px · тёмная и светлая темы' : '375px / 768px / 1440px · dark & light themes',
        border: true,
        children: [
          n('text', {
            content: isRu
              ? 'На 1440px правая панель пристыкована рядом с центром (mode="docked"), а 5 вкладок внутри ширины 320px не переносятся на вторую строку — лишние уходят в кнопку «Ещё». На 768px и 375px панель открывается как модальный лист (mode="modal").'
              : 'At 1440px the right panel is docked beside center (mode="docked"), and 5 tabs inside 320px stay on one row with overflow collapsed into "More". At 768px and 375px it becomes a modal sheet.',
          }),
        ],
      }),
    ],
  });

  const rightDock = n('slideover', {
    title: isRu ? 'Инспектор пространства' : 'Space inspector',
    subtitle: 'feat/ui-kit-next-part1',
    mode: 'docked',
    width: 'md',
    ...(params.dockOpen !== undefined ? { open: params.dockOpen } : {}),
    on_close: { action: 'call', function: 'workspace.dock.toggle', params: { open: false } },
    children: [
      n('tabs', {
        active_tab: params.activeRightTab,
        overflow: 'collapse',
        on_change: { action: 'call', function: 'demo.right_tab.change' },
        tabs: [
          {
            id: 'details',
            label: isRu ? 'Детали' : 'Details',
            dot_tone: 'success',
            content: n('stack', {
              direction: 'column',
              gap: 3,
              children: [
                n('keyvalue', {
                  items: [
                    { key: isRu ? 'Режим панели' : 'Panel mode', value: 'docked (<1024px: modal)' },
                    { key: isRu ? 'Вкладки' : 'Tabs', value: isRu ? '1 строка + Ещё' : '1 row + More' },
                    { key: isRu ? 'Контраст' : 'Contrast', value: 'WCAG AA (120/120)' },
                  ],
                }),
              ],
            }),
          },
          {
            id: 'tasks',
            label: isRu ? 'Задачи' : 'Tasks',
            badge: 4,
            dot_tone: 'info',
            content: n('text', { content: isRu ? '4 активных шага по ветке.' : '4 active branch steps.' }),
          },
          {
            id: 'gates',
            label: isRu ? 'Ворота' : 'Gates',
            badge: 1,
            dot_tone: 'warning',
            content: n('text', { content: isRu ? '1 карточка ожидает подтверждения.' : '1 card awaiting approval.' }),
          },
          {
            id: 'files',
            label: isRu ? 'Файлы' : 'Files',
            badge: 6,
            content: n('text', { content: isRu ? '6 изменённых файлов кита.' : '6 changed kit files.' }),
          },
          {
            id: 'members',
            label: isRu ? 'Участники' : 'Members',
            badge: 3,
            content: n('text', { content: isRu ? 'Владелец, Webbee, Claude.' : 'Owner, Webbee, Claude.' }),
          },
        ],
      }),
    ],
  });

  return n('workspaceshell', {
    active_view: params.activeView,
    views: [
      { id: 'talk', label: isRu ? 'Разговор' : 'Talk', badge: 2 },
      { id: 'canvas', label: isRu ? 'Холст' : 'Canvas', badge: 6 },
      { id: 'timeline', label: isRu ? 'Лента' : 'Timeline' },
      { id: 'files', label: isRu ? 'Файлы' : 'Files', disabled: true },
    ],
    header: headerNode,
    left_rail: leftRail,
    center: centerContent,
    right_dock: rightDock,
    ...(params.dockOpen !== undefined ? { right_dock_open: params.dockOpen } : {}),
    command_bar: {
      placeholder: isRu ? 'Найти действие или вид…' : 'Search action or view…',
      items: [
        { id: 'go-talk', label: isRu ? 'Перейти в Разговор' : 'Switch to Talk', group: isRu ? 'Виды' : 'Views', shortcut: 'G T', action: { action: 'call', function: 'workspace.view.change', params: { view: 'talk' } } },
        { id: 'go-canvas', label: isRu ? 'Перейти в Холст' : 'Switch to Canvas', group: isRu ? 'Виды' : 'Views', shortcut: 'G C', action: { action: 'call', function: 'workspace.view.change', params: { view: 'canvas' } } },
        { id: 'toggle-theme', label: isRu ? 'Переключить тему' : 'Toggle theme', group: isRu ? 'Оформление' : 'Appearance', shortcut: 'T', action: { action: 'call', function: 'demo.theme.toggle' } },
      ],
    },
    on_view_change: { action: 'call', function: 'workspace.view.change' },
    on_toggle_right_dock: { action: 'call', function: 'workspace.dock.toggle' },
  });
}

function buildComponentsTree(params: {
  activeWideTab: string;
  activeNarrowTab: string;
  theme: 'dark' | 'light';
  locale: 'ru' | 'en';
}): UINode {
  const isRu = params.locale === 'ru';
  return n('page', {
    title: isRu ? 'Шаг 2.2 · Изолированные истории компонентов' : 'Step 2.2 · Isolated Component Stories',
    subtitle: isRu ? 'DHeader · DTabs (1 строка + Ещё + trailing_action) · DSlideOver (docked)' : 'DHeader · DTabs (1 row + More + trailing_action) · DSlideOver (docked)',
    children: [
      n('section', {
        title: '1. DHeader (icon + badges + status_summary + actions)',
        children: [
          n('card', {
            border: true,
            children: [
              n('header', {
                text: isRu ? 'Комната координации' : 'Coordination Room',
                level: 1,
                subtitle: isRu ? 'Статусы ядра отображаются человеческими словами' : 'Kernel states mapped to human words',
                icon: 'sparkles',
                badges: [
                  { label: 'v0.3-dev', tone: 'info' },
                  { label: isRu ? 'контраст AA' : 'AA contrast', tone: 'success' },
                  { label: isRu ? '1 ждёт' : '1 waiting', tone: 'warning' },
                ],
                status_summary: { work: 3, wait: 1, idle: 4, fail: 1 },
                actions: [
                  n('button', {
                    label: params.theme === 'dark' ? (isRu ? 'Тема: тёмная' : 'Theme: dark') : (isRu ? 'Тема: светлая' : 'Theme: light'),
                    variant: 'secondary',
                    size: 'sm',
                    on_click: { action: 'call', function: 'demo.theme.toggle' },
                  }),
                  n('button', { label: isRu ? 'Новая доска' : 'New board', variant: 'primary', size: 'sm' }),
                ],
              }),
            ],
          }),
        ],
      }),
      n('section', {
        title: '2. DTabs — широкая панель с trailing_action (все 5 вкладок в 1 строку)',
        children: [
          n('card', {
            border: true,
            children: [
              n('tabs', {
                active_tab: params.activeWideTab,
                overflow: 'collapse',
                on_change: { action: 'call', function: 'demo.wide_tab.change' },
                trailing_action: n('button', { label: isRu ? '+ Новая доска' : '+ New board', variant: 'secondary', size: 'sm' }),
                tabs: [
                  { id: 'overview', label: isRu ? 'Обзор' : 'Overview', dot_tone: 'success', content: n('text', { content: isRu ? 'Содержимое вкладки «Обзор».' : 'Overview tab content.' }) },
                  { id: 'threads', label: isRu ? 'Нити' : 'Threads', badge: 5, dot_tone: 'info', content: n('text', { content: isRu ? '5 открытых нитей.' : '5 open threads.' }) },
                  { id: 'gates', label: isRu ? 'Ворота' : 'Gates', badge: 2, dot_tone: 'warning', content: n('text', { content: isRu ? '2 карточки ожидают.' : '2 pending gates.' }) },
                  { id: 'events', label: isRu ? 'События' : 'Events', badge: 12, content: n('text', { content: isRu ? '12 событий за час.' : '12 events in last hour.' }) },
                  { id: 'participants', label: isRu ? 'Участники' : 'Participants', badge: 4, content: n('text', { content: isRu ? '4 участника.' : '4 participants.' }) },
                ],
              }),
            ],
          }),
        ],
      }),
      n('section', {
        title: '3. DTabs внутри DSlideOver mode="docked" (ширина 320px — коллапс в «Ещё»)',
        children: [
          n('card', {
            border: true,
            children: [
              n('slideover', {
                title: isRu ? 'Правая панель (docked)' : 'Right inspector (docked)',
                subtitle: 'width="md" · 320px',
                mode: 'docked',
                width: 'md',
                open: true,
                children: [
                  n('tabs', {
                    active_tab: params.activeNarrowTab,
                    overflow: 'collapse',
                    on_change: { action: 'call', function: 'demo.narrow_tab.change' },
                    tabs: [
                      { id: 'info', label: isRu ? 'Детали' : 'Details', dot_tone: 'success', content: n('text', { content: isRu ? 'Первые вкладки видны, остальные свернулись в «Ещё».' : 'First tabs visible, overflow collapsed into More.' }) },
                      { id: 'tasks', label: isRu ? 'Задачи' : 'Tasks', badge: 4, dot_tone: 'info', content: n('text', { content: isRu ? 'Список задач.' : 'Task list.' }) },
                      { id: 'gates', label: isRu ? 'Ворота' : 'Gates', badge: 1, dot_tone: 'warning', content: n('text', { content: isRu ? 'Карточка ворот.' : 'Gate card.' }) },
                      { id: 'files', label: isRu ? 'Файлы' : 'Files', badge: 6, content: n('text', { content: isRu ? 'Файлы.' : 'Files.' }) },
                      { id: 'members', label: isRu ? 'Участники' : 'Members', badge: 3, content: n('text', { content: isRu ? 'Участники.' : 'Members.' }) },
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function App() {
  const qs = new URLSearchParams(window.location.search);
  const initialStory = (qs.get('story') === 'components' ? 'components' : 'shell') as StoryId;
  const initialTheme = (qs.get('theme') === 'light' ? 'light' : 'dark') as 'dark' | 'light';
  const initialLocale = (qs.get('locale') === 'en' ? 'en' : 'ru') as 'ru' | 'en';
  const initialDockParam = qs.get('dock');
  const initialDock: boolean | undefined =
    initialDockParam === 'open' ? true : initialDockParam === 'closed' ? false : undefined;

  const [story, setStory] = useState<StoryId>(initialStory);
  const [theme, setTheme] = useState<'dark' | 'light'>(initialTheme);
  const [locale, setLocale] = useState<'ru' | 'en'>(initialLocale);
  const [activeView, setActiveView] = useState<'talk' | 'canvas' | 'timeline' | 'files'>('talk');
  const [dockOpen, setDockOpen] = useState<boolean | undefined>(initialDock);
  const [activeRightTab, setActiveRightTab] = useState<string>('details');
  const [activeWideTab, setActiveWideTab] = useState<string>('overview');
  const [activeNarrowTab, setActiveNarrowTab] = useState<string>('info');
  const [lastAction, setLastAction] = useState<string>('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const handleAction = (action: UIAction) => {
    setLastAction(JSON.stringify(action));
    if (action.function === 'demo.theme.toggle') {
      setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
      return;
    }
    if (action.function === 'workspace.view.change' && action.params?.view) {
      setActiveView(action.params.view as 'talk' | 'canvas' | 'timeline' | 'files');
      return;
    }
    if (action.function === 'workspace.dock.toggle') {
      setDockOpen((prev) => (typeof action.params?.open === 'boolean' ? action.params.open : !(prev ?? true)));
      return;
    }
    if (action.function === 'demo.right_tab.change' && action.params?.tab_id) {
      setActiveRightTab(String(action.params.tab_id));
      return;
    }
    if (action.function === 'demo.wide_tab.change' && action.params?.tab_id) {
      setActiveWideTab(String(action.params.tab_id));
      return;
    }
    if (action.function === 'demo.narrow_tab.change' && action.params?.tab_id) {
      setActiveNarrowTab(String(action.params.tab_id));
      return;
    }
  };

  const tree = story === 'shell'
    ? buildShellTree({ activeView, activeRightTab, dockOpen, locale, theme })
    : buildComponentsTree({ activeWideTab, activeNarrowTab, theme, locale });

  return (
    <ImperalUIRoot theme={theme} locale={locale} onAction={handleAction}>
      <div
        className="min-h-screen bg-app text-body flex flex-col"
        data-story={story}
        data-active-theme={theme}
        data-last-action={lastAction}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hair bg-panel px-4 py-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-body">@imperal/ui-kit · Step 2.2 Stories</span>
            <button
              type="button"
              data-testid="story-switch-shell"
              onClick={() => setStory('shell')}
              className={`rounded-md px-2.5 py-1 border ${story === 'shell' ? 'bg-primary border-primary' : 'bg-card border-hair text-muted'}`}
            >
              Оболочка (DWorkspaceShell)
            </button>
            <button
              type="button"
              data-testid="story-switch-components"
              onClick={() => setStory('components')}
              className={`rounded-md px-2.5 py-1 border ${story === 'components' ? 'bg-primary border-primary' : 'bg-card border-hair text-muted'}`}
            >
              Компоненты (Header / Tabs / SlideOver)
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="story-toggle-theme"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="rounded-md border border-hair bg-card px-2.5 py-1 text-body"
            >
              {theme === 'dark' ? 'Тема: тёмная' : 'Тема: светлая'}
            </button>
            <button
              type="button"
              data-testid="story-toggle-locale"
              onClick={() => setLocale((l) => (l === 'ru' ? 'en' : 'ru'))}
              className="rounded-md border border-hair bg-card px-2.5 py-1 text-muted"
            >
              {locale.toUpperCase()}
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <DeclarativeRenderer node={tree} root={false} onAction={handleAction} />
        </div>
      </div>
    </ImperalUIRoot>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(<App />);
}
