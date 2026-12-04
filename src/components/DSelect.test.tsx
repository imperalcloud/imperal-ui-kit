import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'jest-axe';
import { DeclarativeRenderer } from '../DeclarativeRenderer';

expect.extend({
  toHaveNoViolations(results: { violations: unknown[] }) {
    return { pass: results.violations.length === 0, message: () => JSON.stringify(results.violations, null, 2) };
  },
});

afterEach(cleanup);

const MODEL_OPTIONS = [
  {
    value: 'anthropic/claude-sonnet-4',
    label: 'Claude Sonnet 4',
    subtitle: '200k ctx · $3 / $15 per 1M',
    group: 'Anthropic',
    badges: [
      { label: 'Tools', tone: 'success' },
      { label: 'Reasoning', tone: 'primary' },
      { label: 'Structured', tone: 'info' },
    ],
    keywords: ['sonnet', 'anthropic'],
  },
  {
    value: 'openai/gpt-4.1',
    label: 'GPT-4.1',
    subtitle: '1M ctx · $2 / $8 per 1M',
    group: 'OpenAI',
    badges: ['Tools', { label: 'Structured', tone: 'info' }],
  },
  {
    value: 'legacy/no-structured',
    label: 'Legacy Chat',
    subtitle: 'No structured output',
    group: 'Other',
    disabled: true,
  },
];

describe('DSelect', () => {
  it('keeps native select behavior when searchable is false', () => {
    const onAction = vi.fn();
    render(
      <DeclarativeRenderer
        onAction={onAction}
        node={{
          type: 'Select',
          props: {
            label: 'Region',
            param_name: 'region',
            value: 'eu',
            options: [
              { value: 'eu', label: 'Europe' },
              { value: 'us', label: 'United States' },
            ],
            on_change: { type: 'action', action: 'set_region' },
          },
        }}
      />,
    );
    const select = screen.getByLabelText('Region') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    fireEvent.change(select, { target: { value: 'us' } });
    expect(select.value).toBe('us');
    expect(onAction).toHaveBeenCalledWith({ type: 'action', action: 'set_region', params: { region: 'us' } });
  });

  it('filters options, shows metadata/badges, and selects via click or keyboard when searchable', () => {
    const onAction = vi.fn();
    render(
      <DeclarativeRenderer
        onAction={onAction}
        node={{
          type: 'Select',
          props: {
            label: 'Main model',
            param_name: 'main_model',
            searchable: true,
            search_placeholder: 'Search models…',
            placeholder: 'Choose a model',
            options: MODEL_OPTIONS,
            on_change: { type: 'action', action: 'pick_model' },
          },
        }}
      />,
    );

    const trigger = screen.getByRole('combobox', { name: 'Main model' });
    expect(trigger.textContent).toContain('Choose a model');

    fireEvent.click(trigger);
    const search = screen.getByPlaceholderText('Search models…');
    expect(screen.getByText('Anthropic')).toBeTruthy();
    expect(screen.getByText('200k ctx · $3 / $15 per 1M')).toBeTruthy();
    expect(screen.getByText('Reasoning')).toBeTruthy();

    // Filter down to GPT-4.1
    fireEvent.change(search, { target: { value: 'gpt' } });
    expect(screen.queryByText('Claude Sonnet 4')).toBeNull();
    expect(screen.getByText('GPT-4.1')).toBeTruthy();

    // Select via Enter key
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(onAction).toHaveBeenCalledWith({
      type: 'action',
      action: 'pick_model',
      params: { main_model: 'openai/gpt-4.1' },
    });
    expect(trigger.textContent).toContain('GPT-4.1');
  });

  it('skips disabled options and shows empty state when search has no match', () => {
    const onAction = vi.fn();
    render(
      <DeclarativeRenderer
        onAction={onAction}
        node={{
          type: 'Select',
          props: {
            label: 'Answer checker',
            searchable: true,
            empty_message: 'No compatible models found',
            options: MODEL_OPTIONS,
            on_change: { type: 'action', action: 'pick_checker' },
          },
        }}
      />,
    );

    fireEvent.click(screen.getByRole('combobox', { name: 'Answer checker' }));
    fireEvent.click(screen.getByText('Legacy Chat'));
    expect(onAction).not.toHaveBeenCalled();

    const search = screen.getByPlaceholderText('Search…');
    fireEvent.change(search, { target: { value: 'nonexistent-xyz' } });
    expect(screen.getByText('No compatible models found')).toBeTruthy();
  });

  it('passes axe accessibility checks in searchable mode (closed and open)', async () => {
    const { container } = render(
      <DeclarativeRenderer
        node={{
          type: 'Select',
          props: {
            label: 'Main model',
            searchable: true,
            value: 'anthropic/claude-sonnet-4',
            options: MODEL_OPTIONS,
          },
        }}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
    fireEvent.click(screen.getByRole('combobox', { name: 'Main model' }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
