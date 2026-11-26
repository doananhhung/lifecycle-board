import { Layers, Moon, Sparkles, Sun } from 'lucide-react';
import type { StackId, StackPreset, ThemeMode } from '../../types/architecture';

export interface TopBarProps {
  readonly stacks: readonly StackPreset[];
  readonly activeStack: StackId;
  readonly onSelectStack: (stack: StackId) => void;
  readonly theme: ThemeMode;
  readonly onToggleTheme: () => void;
  readonly diffOnly: boolean;
  readonly onToggleDiffOnly: () => void;
  readonly onShowOnboarding: () => void;
}

export function TopBar({
  stacks,
  activeStack,
  onSelectStack,
  theme,
  onToggleTheme,
  diffOnly,
  onToggleDiffOnly,
  onShowOnboarding,
}: TopBarProps) {
  const isDark = theme === 'dark-telemetry';
  const currentThemeLabel = isDark ? 'Dark Telemetry' : 'Swiss Blueprint';
  const targetThemeLabel = isDark ? 'Swiss Blueprint' : 'Dark Telemetry';

  return (
    <header className="w-full shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5 sm:px-4">
        {/* Brand Identity */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] text-[var(--flow-accent)]"
            aria-hidden="true"
          >
            <Layers className="h-4 w-4" strokeWidth={1.9} />
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5">
              <h1 className="truncate [font-family:var(--font-display)] text-sm font-semibold tracking-tight text-[var(--ink-primary)] sm:text-base">
                Lifecycle Board
              </h1>
              <span
                className="hidden h-3 w-px bg-[var(--border-strong)] md:inline-block"
                aria-hidden="true"
              />
              <p className="hidden truncate text-xs text-[var(--ink-muted)] md:block">
                Tiến hóa kiến trúc từ Local đến Production
              </p>
            </div>
          </div>
        </div>

        {/* Control Cluster */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Segmented Tech Stack Selector */}
          <div
            role="group"
            aria-label="Chọn Tech Stack"
            className="inline-flex items-center rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5"
          >
            {stacks.map((preset) => {
              const isSelected = preset.id === activeStack;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  title={preset.description}
                  onClick={() => onSelectStack(preset.id)}
                  className={[
                    'cursor-pointer rounded-[var(--radius-sm)] px-2 py-1 font-mono text-[11px] font-medium transition-colors duration-150 sm:px-2.5 sm:text-xs',
                    'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)]',
                    isSelected
                      ? 'border border-[var(--flow-accent)] bg-[var(--flow-accent-tint)] text-[var(--ink-primary)]'
                      : 'border border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
                  ].join(' ')}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Diff Focus Mode Toggle */}
          <button
            type="button"
            aria-pressed={diffOnly}
            onClick={onToggleDiffOnly}
            className={[
              'inline-flex cursor-pointer items-center gap-1 rounded-[var(--radius)] border px-2 py-1.5 text-[11px] font-medium transition-colors duration-150 sm:gap-1.5 sm:px-2.5 sm:text-xs',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)]',
              diffOnly
                ? 'border-[var(--diff-new-border)] bg-[var(--diff-new-bg)] text-[var(--diff-new-ink)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
            ].join(' ')}
          >
            <Sparkles className="hidden h-3.5 w-3.5 shrink-0 sm:inline-block" aria-hidden="true" />
            <span className="whitespace-nowrap">Chỉ nổi bật MỚI</span>
          </button>

          {/* Dual-Theme Switcher */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Chuyển giao diện sang ${targetThemeLabel} (đang dùng ${currentThemeLabel})`}
            title={`Đang dùng ${currentThemeLabel} — Chuyển sang ${targetThemeLabel}`}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2 py-1.5 font-mono text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)] sm:px-2.5"
          >
            {isDark ? (
              <Moon className="h-3.5 w-3.5 shrink-0 text-[var(--flow-accent)]" aria-hidden="true" />
            ) : (
              <Sun className="h-3.5 w-3.5 shrink-0 text-[var(--flow-accent)]" aria-hidden="true" />
            )}
            <span className="hidden whitespace-nowrap sm:inline">{currentThemeLabel}</span>
          </button>

          {/* Onboarding Help Trigger */}
          <button
            type="button"
            onClick={onShowOnboarding}
            aria-label="Mở gợi ý thao tác nhanh (?)"
            title="Gợi ý thao tác nhanh"
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] font-mono text-xs font-semibold text-[var(--ink-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)] sm:h-8 sm:w-8"
          >
            ?
          </button>
        </div>
      </div>
    </header>
  );
}
