/**
 * Shared class strings. Components own their display/layout classes; callers
 * add spacing only, so utilities never fight over the same property.
 */

const buttonBase =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[3px] px-6 text-[0.9375rem] font-medium tracking-[0.005em] transition-colors duration-200 ease-[var(--ease-calm)] disabled:cursor-not-allowed disabled:opacity-60";

export const buttonPrimary = `${buttonBase} bg-ink text-paper hover:bg-walnut-deep`;
// The global focus ring is walnut, the same colour as this button; ink keeps it visible.
export const buttonAccent = `${buttonBase} bg-walnut text-white hover:bg-walnut-deep focus-visible:outline-ink`;
export const buttonQuiet = `${buttonBase} border border-ink/25 text-ink hover:border-ink`;

export const textLink =
  "underline decoration-stone decoration-1 underline-offset-[0.3em] transition-colors duration-200 hover:decoration-walnut hover:text-walnut-deep";

export const iconButton =
  "inline-flex size-11 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-ink/[0.06]";

export const fieldLabel = "text-sm text-ink-soft";
