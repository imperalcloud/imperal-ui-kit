'use client';

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { AppIconRenderer } from './components/DAppIcon';
import type { ActionHandler, OnLoadDeferredFn, OnUploadFilesFn, UIAction } from './types';
import { useImperalScopeWarning } from './scopeCheck';
import { useEffectsDisabled, type ImperalEffectsMode } from './effects';

export type ImperalTheme = 'light' | 'dark' | 'system';
export type ImperalDirection = 'ltr' | 'rtl' | 'auto';
export type { ImperalEffectsMode };

export interface ImperalMessages {
  close: string;
  cancel: string;
  confirm: string;
  submit: string;
  submitting: string;
  retry: string;
  loading: string;
  noData: string;
  openMenu: string;
  imageUnavailable: string;
  sectionFailed: string;
  uploadFailed: string;
  more: string;
  statusWork: string;
  statusWait: string;
  statusIdle: string;
  statusFail: string;
  commandPlaceholder: string;
  noMatches: string;
  toggleSidebar: string;
  togglePanel: string;
  openCommandBar: string;
  buildingCanvas: string;
  loadMore: string;
  send: string;
  sending: string;
  attachFile: string;
  toolStep: string;
  noteItem: string;
  agentMessage: string;
  humanOnly: string;
  moneyGate: string;
  diffTruncated: string;
  confirmAction: string;
  zoomIn: string;
  zoomOut: string;
  fitView: string;
  autoLayout: string;
  removePair: string;
  automationKind: string;
  online: string;
  offline: string;
  emptyCanvas: string;
  offBoard: string;
  nodesCount: string;
  linksCount: string;
  pairGroup: string;
  dialog: string;
  selectedCount: string;
  clear: string;
  clearSearch: string;
  selectAllRows: string;
  selectRow: string;
  previousPage: string;
  nextPage: string;
  prev: string;
  next: string;
  page: string;
  of: string;
  rows: string;
  searchPlaceholder: string;
}

const EN_MESSAGES: ImperalMessages = {
  close: 'Close', cancel: 'Cancel', confirm: 'Confirm', submit: 'Submit', submitting: 'Submitting…',
  retry: 'Retry', loading: 'Loading…', noData: 'No data', openMenu: 'Open menu',
  imageUnavailable: 'Image unavailable', sectionFailed: 'This section failed to render.',
  uploadFailed: 'Upload failed. Try again.',
  more: 'More',
  statusWork: 'Working', statusWait: 'Waiting for you', statusIdle: 'Idle', statusFail: 'Failed',
  commandPlaceholder: 'Jump to view or action…',
  noMatches: 'No matches',
  toggleSidebar: 'Toggle sidebar',
  togglePanel: 'Toggle inspector',
  openCommandBar: 'Command menu',
  buildingCanvas: 'Building canvas…',
  loadMore: 'Load earlier messages',
  send: 'Send',
  sending: 'Sending…',
  attachFile: 'Attach file',
  toolStep: 'Tool step',
  noteItem: 'Note',
  agentMessage: 'Agent',
  humanOnly: 'Human only',
  moneyGate: 'Spends money · panel only',
  diffTruncated: 'Diff truncated',
  confirmAction: 'Confirm',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fitView: 'Fit view',
  autoLayout: 'Auto layout',
  removePair: 'Remove pair',
  automationKind: 'Automation',
  online: 'Online',
  offline: 'Offline',
  emptyCanvas: 'No agents on this canvas yet',
  offBoard: 'Off board',
  nodesCount: 'agents',
  linksCount: 'links',
  pairGroup: 'Pair',
  dialog: 'Dialog',
  selectedCount: 'selected',
  clear: 'Clear',
  clearSearch: 'Clear search',
  selectAllRows: 'Select all rows',
  selectRow: 'Select row',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  prev: 'Prev',
  next: 'Next',
  page: 'Page',
  of: 'of',
  rows: 'rows',
  searchPlaceholder: 'Search…',
};

const RU_MESSAGES: ImperalMessages = {
  close: 'Закрыть', cancel: 'Отмена', confirm: 'Подтвердить', submit: 'Отправить', submitting: 'Отправка…',
  retry: 'Повторить', loading: 'Загрузка…', noData: 'Нет данных', openMenu: 'Открыть меню',
  imageUnavailable: 'Изображение недоступно', sectionFailed: 'Не удалось отобразить этот раздел.',
  uploadFailed: 'Ошибка загрузки. Попробуйте снова.',
  more: 'Ещё',
  statusWork: 'В работе', statusWait: 'Ждёт тебя', statusIdle: 'Спокоен', statusFail: 'Ошибка',
  commandPlaceholder: 'Перейти к виду или действию…',
  noMatches: 'Ничего не найдено',
  toggleSidebar: 'Боковая панель',
  togglePanel: 'Панель деталей',
  openCommandBar: 'Команды',
  buildingCanvas: 'Холст строится…',
  loadMore: 'Загрузить ранние сообщения',
  send: 'Отправить',
  sending: 'Отправка…',
  attachFile: 'Прикрепить файл',
  toolStep: 'Шаг инструмента',
  noteItem: 'Заметка',
  agentMessage: 'Агент',
  humanOnly: 'Только человек',
  moneyGate: 'Тратит деньги · только панель',
  diffTruncated: 'Дифф обрезан',
  confirmAction: 'Подтвердить',
  zoomIn: 'Приблизить',
  zoomOut: 'Отдалить',
  fitView: 'По размеру',
  autoLayout: 'Выровнять',
  removePair: 'Удалить пару',
  automationKind: 'Автоматизация',
  online: 'В сети',
  offline: 'Не в сети',
  emptyCanvas: 'На этом холсте пока нет агентов',
  offBoard: 'Вне доски',
  nodesCount: 'агентов',
  linksCount: 'связей',
  pairGroup: 'Пара',
  dialog: 'Диалоговое окно',
  selectedCount: 'выбрано',
  clear: 'Сбросить',
  clearSearch: 'Очистить поиск',
  selectAllRows: 'Выбрать все строки',
  selectRow: 'Выбрать строку',
  previousPage: 'Предыдущая страница',
  nextPage: 'Следующая страница',
  prev: 'Назад',
  next: 'Далее',
  page: 'Страница',
  of: 'из',
  rows: 'строк',
  searchPlaceholder: 'Поиск…',
};

export interface ImperalUIConfig {
  theme?: ImperalTheme;
  locale: string;
  direction: ImperalDirection;
  /** Visual effects mode ('on' | 'off' | 'auto'). Undefined follows documentElement attributes. */
  effects?: ImperalEffectsMode;
  /** Resolved flag indicating whether visual effects (blur, glow, shadows, animations) are disabled. */
  effectsDisabled?: boolean;
  messages: ImperalMessages;
  onAction?: ActionHandler;
  onConfirm?: (message: string) => boolean | Promise<boolean>;
  onError?: (error: unknown, context: { nodeType?: string; action?: UIAction }) => void;
  onLoadDeferred?: OnLoadDeferredFn;
  onUploadFiles?: OnUploadFilesFn;
  appIconRenderer?: AppIconRenderer;
  /** Embedded previews keep focus semantics but must not lock the host document scroll. */
  contained?: boolean;
}

interface ActionState {
  pending: boolean;
  error: unknown | null;
  run: (action: UIAction) => Promise<boolean>;
  clearError: () => void;
}

const ImperalUIContext = createContext<ImperalUIConfig>({
  locale: 'en', direction: 'auto', effectsDisabled: false, messages: EN_MESSAGES,
});
const ImperalUIParentContext = createContext<ImperalUIConfig | null>(null);

export interface ImperalUIProviderProps {
  children: React.ReactNode;
  theme?: ImperalTheme;
  locale?: string;
  direction?: ImperalDirection;
  /** Visual effects mode: 'off' disables all blur/glow/shadows/animations; 'auto' detects weak hardware. */
  effects?: ImperalEffectsMode;
  messages?: Partial<ImperalMessages>;
  onAction?: ActionHandler;
  onConfirm?: ImperalUIConfig['onConfirm'];
  onError?: ImperalUIConfig['onError'];
  onLoadDeferred?: OnLoadDeferredFn;
  onUploadFiles?: OnUploadFilesFn;
  appIconRenderer?: AppIconRenderer;
  contained?: boolean;
  className?: string;
  asChild?: boolean;
}

export function ImperalUIProvider({
  children, theme, locale, direction, effects, messages,
  onAction, onConfirm, onError, onLoadDeferred, onUploadFiles, appIconRenderer, contained, className = '', asChild = false,
}: ImperalUIProviderProps) {
  const parent = useContext(ImperalUIParentContext);
  const scopeRef = useRef<HTMLDivElement>(null);
  // asChild renders no scope of its own: in development, say so once when the page has none either
  useImperalScopeWarning(scopeRef);
  const resolvedTheme: ImperalTheme = theme ?? parent?.theme ?? 'system';
  const resolvedLocale = locale ?? parent?.locale ?? 'en';
  const resolvedDirection = direction ?? parent?.direction ?? 'auto';
  const resolvedEffects = effects ?? parent?.effects;
  const effectsDisabled = useEffectsDisabled(resolvedEffects);
  const resolvedOnAction = onAction ?? parent?.onAction;
  const resolvedOnConfirm = onConfirm ?? parent?.onConfirm;
  const resolvedOnError = onError ?? parent?.onError;
  const resolvedOnLoadDeferred = onLoadDeferred ?? parent?.onLoadDeferred;
  const resolvedOnUploadFiles = onUploadFiles ?? parent?.onUploadFiles;
  const resolvedAppIconRenderer = appIconRenderer ?? parent?.appIconRenderer;
  const resolvedContained = contained ?? parent?.contained ?? false;

  const value = useMemo<ImperalUIConfig>(() => {
    const baseMessages = !locale && parent
      ? parent.messages
      : (resolvedLocale.toLowerCase().startsWith('ru') ? RU_MESSAGES : EN_MESSAGES);
    return {
      theme: resolvedTheme,
      locale: resolvedLocale,
      direction: resolvedDirection,
      effects: resolvedEffects,
      effectsDisabled,
      messages: messages ? { ...baseMessages, ...messages } : baseMessages,
      onAction: resolvedOnAction,
      onConfirm: resolvedOnConfirm,
      onError: resolvedOnError,
      onLoadDeferred: resolvedOnLoadDeferred,
      onUploadFiles: resolvedOnUploadFiles,
      appIconRenderer: resolvedAppIconRenderer,
      contained: resolvedContained,
    };
  }, [
    locale,
    parent,
    resolvedTheme,
    resolvedLocale,
    resolvedDirection,
    resolvedEffects,
    effectsDisabled,
    messages,
    resolvedOnAction,
    resolvedOnConfirm,
    resolvedOnError,
    resolvedOnLoadDeferred,
    resolvedOnUploadFiles,
    resolvedAppIconRenderer,
    resolvedContained,
  ]);

  const content = (
    <ImperalUIParentContext.Provider value={value}>
      <ImperalUIContext.Provider value={value}>{children}</ImperalUIContext.Provider>
    </ImperalUIParentContext.Provider>
  );
  if (asChild) return content;
  return (
    <div
      ref={scopeRef}
      className={`imperal-ui ${className}`.trim()}
      data-theme={resolvedTheme === 'system' ? undefined : resolvedTheme}
      data-effects={effectsDisabled ? 'off' : resolvedEffects === 'on' ? 'on' : undefined}
      data-reduce-effects={effectsDisabled ? 'true' : undefined}
      lang={resolvedLocale}
      dir={resolvedDirection}
    >
      {content}
    </div>
  );
}

export function ImperalUIRoot(props: ImperalUIProviderProps) {
  return <ImperalUIProvider {...props} />;
}

export function useImperalUI(): ImperalUIConfig {
  return useContext(ImperalUIContext);
}

export function useUIAction(localHandler?: ActionHandler): ActionState {
  const config = useImperalUI();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown | null>(null);
  const run = useCallback(async (action: UIAction) => {
    if (pending) return false;
    const handler = localHandler ?? config.onAction;
    if (!handler) return false;
    setPending(true);
    setError(null);
    try {
      await Promise.resolve(handler(action));
      return true;
    } catch (caught) {
      setError(caught);
      config.onError?.(caught, { action });
      return false;
    } finally {
      setPending(false);
    }
  }, [pending, localHandler, config]);
  return { pending, error, run, clearError: () => setError(null) };
}
