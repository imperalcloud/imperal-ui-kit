'use client';

import React, { useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import type { UIAction, UIComponent } from '../types';
import { nodeIdentity, useSyncedState } from '../hooks';
import { useUIAction } from '../ImperalUIProvider';
import { FormContext } from './DForm';
import { Field } from './primitives';

export type SelectOptionBadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export interface SelectOptionBadge {
  label: string;
  tone?: SelectOptionBadgeTone;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  subtitle?: string;
  badges?: Array<string | SelectOptionBadge>;
  group?: string;
  keywords?: string[];
}

interface SelectProps {
  options?: SelectOption[];
  value?: string;
  placeholder?: string;
  on_change?: UIAction;
  param_name?: string;
  label?: string;
  description?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  searchable?: boolean;
  search_placeholder?: string;
  empty_message?: string;
}

function normalizeBadge(badge: string | SelectOptionBadge): SelectOptionBadge {
  return typeof badge === 'string' ? { label: badge, tone: 'neutral' } : { label: badge.label, tone: badge.tone ?? 'neutral' };
}

function badgeToneClass(tone: SelectOptionBadgeTone = 'neutral'): string {
  switch (tone) {
    case 'primary':
      return 'bg-primary/15 text-primary';
    case 'success':
      return 'bg-success/15 text-success';
    case 'warning':
      return 'bg-warning/15 text-warning';
    case 'danger':
      return 'bg-danger/15 text-danger';
    case 'info':
      return 'bg-info/15 text-info';
    default:
      return 'bg-raised text-muted';
  }
}

function matchesQuery(option: SelectOption, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystacks: string[] = [option.label, option.value];
  if (option.subtitle) haystacks.push(option.subtitle);
  if (option.group) haystacks.push(option.group);
  if (option.keywords) haystacks.push(...option.keywords);
  if (option.badges) {
    for (const b of option.badges) haystacks.push(typeof b === 'string' ? b : b.label);
  }
  return haystacks.some(part => part.toLowerCase().includes(needle));
}

export const DSelect: UIComponent = ({ node, onAction }) => {
  const form = useContext(FormContext);
  const action = useUIAction(onAction);
  const {
    options = [],
    value: initial = '',
    placeholder = 'Select…',
    on_change,
    param_name = 'value',
    label,
    description,
    error,
    required = false,
    disabled = false,
    searchable = false,
    search_placeholder = 'Search…',
    empty_message = 'No matching options',
  } = node.props as SelectProps;

  const [local, setLocal] = useSyncedState(initial, nodeIdentity(node));
  useEffect(() => {
    if (form && form.values[param_name] === undefined) form.setField(param_name, initial);
  }, [form, initial, param_name]);

  const value = String(form ? (form.values[param_name] ?? initial) : local);
  const resolvedError = error ?? (action.error instanceof Error ? action.error.message : undefined);
  const isDisabled = disabled || action.pending;

  const commitValue = (next: string) => {
    if (form) form.setField(param_name, next);
    else setLocal(next);
    if (on_change) void action.run({ ...on_change, params: { ...(on_change.params ?? {}), [param_name]: next } });
  };

  // Searchable combobox state (hooks stay unconditional for Rules of Hooks)
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const searchInputId = useId();

  const filteredOptions = useMemo(
    () => (searchable ? options.filter(opt => matchesQuery(opt, query)) : options),
    [options, query, searchable],
  );

  const groupedOptions = useMemo(() => {
    if (!searchable) return [] as Array<{ group: string | null; items: Array<{ option: SelectOption; flatIndex: number }> }>;
    const order: Array<string | null> = [];
    const map = new Map<string | null, Array<{ option: SelectOption; flatIndex: number }>>();
    filteredOptions.forEach((option, flatIndex) => {
      const key = option.group?.trim() ? option.group.trim() : null;
      if (!map.has(key)) {
        map.set(key, []);
        order.push(key);
      }
      map.get(key)!.push({ option, flatIndex });
    });
    return order.map(group => ({ group, items: map.get(group)! }));
  }, [filteredOptions, searchable]);

  const selectedOption = useMemo(() => options.find(opt => opt.value === value), [options, value]);

  useEffect(() => {
    if (!open) return;
    searchInputRef.current?.focus();
    const selectedIdx = filteredOptions.findIndex(opt => opt.value === value && !opt.disabled);
    const firstEnabled = filteredOptions.findIndex(opt => !opt.disabled);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : firstEnabled);
  }, [open, filteredOptions, value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        setQuery('');
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!searchable) {
    return (
      <Field label={label} description={description} error={resolvedError} required={required}>
        {ids => (
          <select
            id={ids.id}
            aria-describedby={[ids.descriptionId, ids.errorId].filter(Boolean).join(' ') || undefined}
            aria-invalid={Boolean(resolvedError)}
            required={required}
            disabled={isDisabled}
            value={value}
            onChange={event => commitValue(event.target.value)}
            className={`control-base appearance-none ${resolvedError ? 'control-error' : ''}`}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map(option => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </select>
        )}
      </Field>
    );
  }

  const moveActive = (delta: 1 | -1) => {
    if (!filteredOptions.length) return;
    let next = activeIndex;
    for (let step = 0; step < filteredOptions.length; step++) {
      next = (next + delta + filteredOptions.length) % filteredOptions.length;
      if (!filteredOptions[next]?.disabled) {
        setActiveIndex(next);
        return;
      }
    }
  };

  const selectOption = (option: SelectOption) => {
    if (option.disabled) return;
    commitValue(option.value);
    setOpen(false);
    setQuery('');
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (isDisabled) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setOpen(true);
    }
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      const first = filteredOptions.findIndex(o => !o.disabled);
      if (first >= 0) setActiveIndex(first);
    } else if (event.key === 'End') {
      event.preventDefault();
      for (let i = filteredOptions.length - 1; i >= 0; i--) {
        if (!filteredOptions[i]?.disabled) {
          setActiveIndex(i);
          break;
        }
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const candidate = activeIndex >= 0 ? filteredOptions[activeIndex] : undefined;
      if (candidate && !candidate.disabled) selectOption(candidate);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      setQuery('');
      triggerRef.current?.focus();
    }
  };

  const activeOptionId = activeIndex >= 0 && filteredOptions[activeIndex] ? `${listboxId}-opt-${activeIndex}` : undefined;

  return (
    <Field label={label} description={description} error={resolvedError} required={required}>
      {ids => (
        <div ref={rootRef} className="relative w-full">
          <button
            ref={triggerRef}
            id={ids.id}
            type="button"
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-describedby={[ids.descriptionId, ids.errorId].filter(Boolean).join(' ') || undefined}
            aria-invalid={Boolean(resolvedError)}
            aria-required={required || undefined}
            disabled={isDisabled}
            onClick={() => {
              if (open) {
                setOpen(false);
                setQuery('');
              } else {
                setOpen(true);
              }
            }}
            onKeyDown={handleTriggerKeyDown}
            className={`control-base flex items-center justify-between gap-2 text-left ${resolvedError ? 'control-error' : ''}`}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              {selectedOption ? (
                <>
                  <span className="truncate text-body">{selectedOption.label}</span>
                  {selectedOption.subtitle && <span className="hidden truncate text-xs text-muted sm:inline">{selectedOption.subtitle}</span>}
                </>
              ) : (
                <span className="truncate text-muted">{placeholder}</span>
              )}
            </span>
            <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div className="surface-overlay imp-d-overlay absolute left-0 right-0 z-[var(--imp-z-popover)] mt-1 overflow-hidden">
              <div className="flex items-center gap-2 border-b imp-d-bd px-2.5 py-2">
                <Search aria-hidden="true" className="size-4 shrink-0 imp-d-tx-m" />
                <input
                  ref={searchInputRef}
                  id={searchInputId}
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={search_placeholder}
                  aria-label={search_placeholder}
                  aria-autocomplete="list"
                  aria-controls={listboxId}
                  aria-activedescendant={activeOptionId}
                  className="min-w-0 flex-1 bg-transparent text-sm imp-d-tx placeholder:text-subtle focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery('');
                      searchInputRef.current?.focus();
                    }}
                    className="imp-touch-icon relative grid size-7 place-items-center rounded imp-d-tx-m imp-d-hv-bg imp-d-hv-tx focus-ring before:content-[''] before:absolute before:-inset-2"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                )}
              </div>

              <div
                id={listboxId}
                role="listbox"
                aria-label={typeof label === 'string' && label.trim() ? label : placeholder}
                className="max-h-64 overflow-y-auto overscroll-contain py-1"
              >
                {filteredOptions.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs imp-d-tx-m">{empty_message}</p>
                ) : (
                  groupedOptions.map(({ group, items }) => {
                    const renderItem = ({ option, flatIndex }: { option: SelectOption; flatIndex: number }) => {
                      const isSelected = option.value === value;
                      const isActive = flatIndex === activeIndex;
                      const badges = (option.badges ?? []).map(normalizeBadge);
                      return (
                        <div
                          key={option.value}
                          id={`${listboxId}-opt-${flatIndex}`}
                          role="option"
                          tabIndex={-1}
                          aria-selected={isSelected}
                          aria-disabled={option.disabled || undefined}
                          onMouseEnter={() => {
                            if (!option.disabled) setActiveIndex(flatIndex);
                          }}
                          onMouseDown={event => event.preventDefault()}
                          onClick={() => selectOption(option)}
                          onKeyDown={event => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              selectOption(option);
                            }
                          }}
                          className={`imp-touch-target flex min-h-9 cursor-pointer items-start gap-2 px-3 py-2 text-sm transition-colors ${
                            option.disabled
                              ? 'cursor-not-allowed opacity-50'
                              : isActive
                                ? 'imp-d-bg-h imp-d-tx'
                                : 'imp-d-tx imp-d-hv-bg'
                          }`}
                        >
                          <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
                            {isSelected && <Check aria-hidden="true" className="size-4 text-primary" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate font-medium text-body">{option.label}</span>
                              {badges.map((badge, idx) => (
                                <span
                                  key={`${badge.label}-${idx}`}
                                  className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-none ${badgeToneClass(badge.tone)}`}
                                >
                                  {badge.label}
                                </span>
                              ))}
                            </span>
                            {option.subtitle && <span className="mt-0.5 block truncate text-xs text-muted">{option.subtitle}</span>}
                          </span>
                        </div>
                      );
                    };

                    if (!group) return <React.Fragment key="__ungrouped__">{items.map(renderItem)}</React.Fragment>;
                    return (
                      <div key={group} role="group" aria-label={group}>
                        <div role="presentation" className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                          {group}
                        </div>
                        {items.map(renderItem)}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Field>
  );
};
