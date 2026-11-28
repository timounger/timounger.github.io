/**
 * Segmented control: a few options in one frame, only the chosen one filled,
 * so it reads as "pick one" rather than separate actions. Built as a radio
 * group (arrow keys move the choice).
 *
 * @module
 */
"use client";

import { type ComponentType, type KeyboardEvent, type ReactElement } from "react";

/** One option of the {@link SegmentedSwitch}. */
interface SegmentedOption<T extends string> {
  /** Value the option stands for. */
  id: T;
  /** Visible label (also tooltip and name for screen readers). */
  label: string;
  /** Optional icon in front of the label. */
  icon?: ComponentType<{ size?: number }>;
}

/** Props for the {@link SegmentedSwitch} component. */
interface SegmentedSwitchProps<T extends string> {
  /** The options, in display order. */
  options: readonly SegmentedOption<T>[];
  /** The chosen option. */
  value: T;
  /** Picks another option. */
  onChange: (value: T) => void;
  /** Name of the whole group for screen readers. */
  label: string;
  /** Show only the icons on narrow screens (the label stays as tooltip). */
  compact?: boolean;
}

/** Renders the options as one segmented radio group. */
export function SegmentedSwitch<T extends string>({
  options,
  value,
  onChange,
  label,
  compact = false,
}: SegmentedSwitchProps<T>): ReactElement {
  /**
   * Moves the choice with the arrow keys, as expected from a radio group.
   *
   * @param event - the key press on the group
   */
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    let step = 0;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") step = 1;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") step = -1;
    if (step === 0) return;
    event.preventDefault();
    const current = options.findIndex((option) => option.id === value);
    const next = (current + step + options.length) % options.length;
    onChange(options[next].id);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
    >
      {options.map(({ id, label: optionLabel, icon: Icon }) => {
        const checked = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(id)}
            aria-label={optionLabel}
            title={optionLabel}
            className={`inline-flex items-center gap-2 rounded-md px-2.5 py-1 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:px-3.5 ${
              checked
                ? "bg-brand-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            }`}
          >
            {Icon && <Icon size={16} />}
            <span className={compact ? "hidden sm:inline" : undefined}>{optionLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
