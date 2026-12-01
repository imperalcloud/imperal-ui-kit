import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DeclarativeRenderer, ImperalUIProvider, type UIAction, type UINode } from '../index';

afterEach(cleanup);

function renderNode(
  node: UINode,
  onAction?: (action: UIAction) => Promise<void> | void,
  locale: 'ru' | 'en' = 'ru',
) {
  return render(
    <ImperalUIProvider locale={locale} onAction={onAction ?? vi.fn()}>
      <DeclarativeRenderer node={node} onAction={onAction} />
    </ImperalUIProvider>,
  );
}

describe('Step 2.6 extensions (stage, morphingstate, agentpresence, timeline, button)', () => {
  it('renders stage registered inside registerAllComponents with both props.children and node.children', () => {
    const { rerender } = render(
      <ImperalUIProvider locale="ru" onAction={vi.fn()}>
        <DeclarativeRenderer
          node={{
            type: 'stage',
            props: {
              id: 'stage-props',
              title: 'Поток проверки',
              command: 'kit check',
              status: 'active',
              children: [{ type: 'text', props: { content: 'Из props.children' } }],
            },
          }}
        />
      </ImperalUIProvider>,
    );

    expect(screen.getByText('Поток проверки')).toBeTruthy();
    expect(screen.getByText('Из props.children')).toBeTruthy();

    rerender(
      <ImperalUIProvider locale="ru" onAction={vi.fn()}>
        <DeclarativeRenderer
          node={{
            type: 'stage',
            props: {
              id: 'stage-legacy',
              title: 'Legacy Stage',
              command: 'legacy',
              status: 'active',
            },
            children: [{ type: 'text', props: { content: 'Из node.children' } }],
          } as UINode}
        />
      </ImperalUIProvider>,
    );

    expect(screen.getByText('Legacy Stage')).toBeTruthy();
    expect(screen.getByText('Из node.children')).toBeTruthy();
  });

  it('renders morphingstate via DeclarativeRenderer with RU locale and confirm_label', () => {
    renderNode(
      {
        type: 'morphingstate',
        props: {
          context: 'release_tag',
          summary: 'Выпустить тег ui-kit',
          urgency: 'elevated',
          risk: 'destructive',
          affordances: [
            {
              id: 'tag_now',
              label: 'Создать тег',
              risk: 'destructive',
              requires_confirmation: true,
            },
          ],
        },
      },
      vi.fn(),
      'ru',
    );

    fireEvent.click(screen.getByText('Создать тег'));
    expect(screen.getByText(/Подтвердить: Создать тег/)).toBeTruthy();
  });

  it('renders agentpresence with canonical kernel states, Russian human labels, need and needs count', () => {
    renderNode(
      {
        type: 'agentpresence',
        props: {
          status: 'wait',
          action: 'Ждёт решения',
          need: 'Подтвердить выпуск тега',
          needs: 2,
          progress: 65,
        },
      },
      undefined,
      'ru',
    );

    const badge = screen.getByTestId('agent-presence');
    expect(badge.getAttribute('data-state')).toBe('wait');
    expect(screen.getByTestId('agent-presence-status').textContent).toBe('Ждёт тебя');
    expect(screen.getByTestId('agent-presence-need').textContent).toContain('Подтвердить выпуск тега');
    expect(screen.getByTestId('agent-presence-needs').textContent).toBe('2');
    expect(badge.textContent).toContain('65%');
  });

  it('renders timeline Ops mode (active_tasks, processes, turns) and dispatches task.cancel', () => {
    const onAction = vi.fn();
    renderNode(
      {
        type: 'timeline',
        props: {
          active_tasks: [
            {
              task_id: 'task-42',
              app_id: 'ui-kit',
              message_preview: 'Сборка и тест компонентов',
              status: 'running',
              progress: 50,
              progress_message: 'vitest run',
              created_at: 1764550000,
              completed_at: null,
              duration_ms: 1200,
              visible: true,
            },
          ],
          processes: [
            {
              name: 'tokens-watcher',
              app_id: 'design-tokens',
              status: 'running',
              last_run: '2026-12-01T01:00:00Z',
              interval: 'Every 60s',
              description: 'Синхронизация токенов',
            },
          ],
          turns: [
            {
              ref: 'turn-99',
              finished_at_ms: 1764550100000,
              failed_count: 1,
              duration_ms: 850,
              steps: [
                {
                  step_id: 'st-1',
                  app_id: 'kernel',
                  tool: 'read_file',
                  intent: 'read',
                  ok: true,
                  duration_ms: 120,
                  price: 0,
                },
                {
                  step_id: 'st-2',
                  app_id: 'kernel',
                  tool: 'bash',
                  intent: 'destructive',
                  ok: false,
                  duration_ms: 730,
                  price: 0.0012,
                },
              ],
            },
          ],
          on_cancel_task: { action: 'task.cancel', params: {} },
        },
      },
      onAction,
      'ru',
    );

    expect(screen.getByTestId('timeline').getAttribute('data-timeline-mode')).toBe('ops');
    expect(screen.getByTestId('timeline-task-task-42')).toBeTruthy();
    expect(screen.getByTestId('timeline-process-tokens-watcher')).toBeTruthy();
    expect(screen.getByTestId('timeline-turn-turn-99')).toBeTruthy();

    fireEvent.click(screen.getByTestId('timeline-cancel-task-task-42'));
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'task.cancel',
        params: expect.objectContaining({ task_id: 'task-42' }),
      }),
    );

    // Expand turn steps
    fireEvent.click(screen.getByTestId('timeline-turn-toggle-turn-99'));
    expect(screen.getByTestId('timeline-turn-steps-turn-99')).toBeTruthy();
    expect(screen.getByText('kernel.read_file')).toBeTruthy();
    expect(screen.getByText('kernel.bash')).toBeTruthy();
  });

  it('marks DButton with data-requires-panel-release when requires_panel_release=true', () => {
    renderNode(
      {
        type: 'button',
        props: {
          label: 'Оплатить счёт',
          variant: 'primary',
          requires_panel_release: true,
          on_click: { action: 'billing.pay' },
        },
      },
      vi.fn(),
      'ru',
    );

    const btn = screen.getByRole('button', { name: /Оплатить счёт/ });
    expect(btn.getAttribute('data-requires-panel-release')).toBe('true');
  });
});
