import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { LifecycleStage, StageNumber } from '../../types/architecture';

export interface StageStepperProps {
  readonly stages: readonly LifecycleStage[];
  readonly activeStage: StageNumber;
  readonly onSelectStage: (stage: StageNumber) => void;
  readonly onPrevStage: () => void;
  readonly onNextStage: () => void;
  readonly newCount: number;
  readonly upgradedCount: number;
}

function formatStageIndex(stage: StageNumber): string {
  return String(stage).padStart(2, '0');
}

export function StageStepper({
  stages,
  activeStage,
  onSelectStage,
  onPrevStage,
  onNextStage,
  newCount,
  upgradedCount,
}: StageStepperProps) {
  const activeButtonRef = useRef<HTMLButtonElement | null>(null);
  const currentStage = stages.find((item) => item.stage === activeStage) ?? null;
  const isFirstStage = activeStage <= 1;
  const isLastStage = activeStage >= 8;

  useEffect(() => {
    const buttonEl = activeButtonRef.current;
    if (buttonEl !== null && typeof buttonEl.scrollIntoView === 'function') {
      buttonEl.scrollIntoView({
        behavior: 'smooth',
        inline: 'nearest',
        block: 'nearest',
      });
    }
  }, [activeStage]);

  return (
    <nav
      aria-label="Chọn vòng đời kiến trúc"
      className="w-full shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
    >
      {/* Top Row: Prev / 8-Stage Strip / Next */}
      <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
        <button
          type="button"
          onClick={onPrevStage}
          disabled={isFirstStage}
          aria-label="Vòng trước"
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[var(--border-subtle)]"
        >
          <ChevronLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Vòng trước</span>
        </button>

        <ol className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
          {stages.map((item) => {
            const isActive = item.stage === activeStage;
            const isCompleted = item.stage < activeStage;
            const stageCode = formatStageIndex(item.stage);

            return (
              <li key={item.stage} className="shrink-0 lg:flex-1">
                <button
                  ref={isActive ? activeButtonRef : undefined}
                  type="button"
                  onClick={() => onSelectStage(item.stage)}
                  aria-current={isActive ? 'step' : undefined}
                  title={`Vòng ${stageCode}: ${item.title}`}
                  className={[
                    'flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius)] border px-2.5 py-1.5 text-left text-xs transition-colors duration-150',
                    'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)]',
                    isActive
                      ? 'border-[var(--flow-accent)] bg-[var(--flow-accent-tint)] font-semibold text-[var(--ink-primary)]'
                      : isCompleted
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
                        : 'border-[var(--border-subtle)] bg-transparent text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'font-mono text-[11px] font-semibold tabular-nums',
                      isActive ? 'text-[var(--flow-accent)]' : 'text-[var(--ink-muted)]',
                    ].join(' ')}
                  >
                    {stageCode}
                  </span>
                  <span className="truncate">{item.shortTitle}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <button
          type="button"
          onClick={onNextStage}
          disabled={isLastStage}
          aria-label="Vòng sau"
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[var(--border-subtle)]"
        >
          <span className="hidden sm:inline">Vòng sau</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      {/* Compact Stage Context Strip: Bottleneck Solved + Diff Summary Badges */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 sm:px-4">
        <div className="flex min-w-0 flex-1 items-baseline gap-2">
          <span className="shrink-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--flow-accent)] tabular-nums">
            Vòng {formatStageIndex(activeStage)}
          </span>
          {currentStage !== null ? (
            <p className="min-w-0 truncate text-xs text-[var(--ink-muted)] sm:whitespace-normal">
              <span className="font-medium text-[var(--ink-primary)]">
                {currentStage.title}:
              </span>{' '}
              {currentStage.bottleneckSolved}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5" aria-label="Tóm tắt thay đổi vòng hiện tại">
          <span
            className={[
              'diff-badge tabular-nums',
              newCount > 0 ? 'diff-badge--new' : 'diff-badge--base',
            ].join(' ')}
          >
            +{newCount} MỚI
          </span>
          <span
            className={[
              'diff-badge tabular-nums',
              upgradedCount > 0 ? 'diff-badge--upgraded' : 'diff-badge--base',
            ].join(' ')}
          >
            ↑{upgradedCount} NÂNG CẤP
          </span>
        </div>
      </div>
    </nav>
  );
}
