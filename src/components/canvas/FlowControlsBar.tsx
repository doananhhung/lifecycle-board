import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { FlowScenario } from '../../types/architecture';

export interface FlowControlsBarProps {
  readonly flows: readonly FlowScenario[];
  readonly activeScenarioId: string | null;
  readonly isPlaying: boolean;
  readonly currentStepIndex: number;
  readonly onSelectScenario: (scenarioId: string) => void;
  readonly onTogglePlay: () => void;
  readonly onPrevStep: () => void;
  readonly onNextStep: () => void;
}

export function FlowControlsBar({
  flows,
  activeScenarioId,
  isPlaying,
  currentStepIndex,
  onSelectScenario,
  onTogglePlay,
  onPrevStep,
  onNextStep,
}: FlowControlsBarProps) {
  if (flows.length === 0) {
    return null;
  }

  const activeScenario =
    flows.find((scenario) => scenario.id === activeScenarioId) ?? flows[0] ?? null;

  if (activeScenario === null) {
    return null;
  }

  const totalSteps = activeScenario.steps.length;
  const currentStep =
    currentStepIndex >= 0 && currentStepIndex < totalSteps
      ? (activeScenario.steps[currentStepIndex] ?? null)
      : null;

  const hasSteps = totalSteps > 0;

  return (
    <div
      data-testid="flow-controls-bar"
      className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex justify-center"
    >
      <div
        className="pointer-events-auto w-full max-w-[760px] flex flex-col"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--border-strong)',
          borderRadius: 'var(--radius)',
        }}
      >
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-2.5 py-2">
          <div
            role="group"
            aria-label="Kịch bản luồng mô phỏng"
            className="flex items-center gap-1.5 overflow-x-auto min-w-0 flex-1 pb-0.5 sm:pb-0"
          >
            {flows.map((scenario) => {
              const isSelected = scenario.id === activeScenario.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectScenario(scenario.id)}
                  className="shrink-0 px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    borderRadius: 'var(--radius-sm)',
                    borderWidth: '1px',
                    borderStyle: 'solid',
                    borderColor: isSelected ? 'var(--flow-accent)' : 'var(--border-subtle)',
                    backgroundColor: isSelected ? 'var(--flow-accent-tint)' : 'transparent',
                    color: isSelected ? 'var(--ink-primary)' : 'var(--ink-muted)',
                  }}
                >
                  {scenario.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-label="Bước trước"
              title="Bước trước"
              disabled={!hasSteps}
              onClick={onPrevStep}
              className="inline-flex items-center justify-center h-7 w-7 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              style={{
                borderRadius: 'var(--radius-sm)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface-elevated)',
                color: 'var(--ink-primary)',
              }}
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="flow-play-toggle"
              disabled={!hasSteps}
              onClick={onTogglePlay}
              className="inline-flex items-center justify-center gap-1 h-7 px-2.5 text-[11px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              style={{
                fontFamily: 'var(--font-mono)',
                borderRadius: 'var(--radius-sm)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: isPlaying ? 'var(--ops-warn)' : 'var(--flow-accent)',
                backgroundColor: isPlaying ? 'var(--ops-warn-tint)' : 'var(--flow-accent)',
                color: isPlaying ? 'var(--ops-warn)' : '#FFFFFF',
              }}
            >
              {isPlaying ? '■ Dừng' : '▶ Chạy luồng'}
            </button>

            <button
              type="button"
              aria-label="Bước tiếp theo"
              title="Bước tiếp theo"
              disabled={!hasSteps}
              onClick={onNextStep}
              className="inline-flex items-center justify-center h-7 w-7 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              style={{
                borderRadius: 'var(--radius-sm)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface-elevated)',
                color: 'var(--ink-primary)',
              }}
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          data-testid="flow-narration-strip"
          aria-live="polite"
          className="flex items-center gap-2 px-2.5 py-1.5 min-h-[32px]"
          style={{
            borderTopWidth: '1px',
            borderTopStyle: 'solid',
            borderTopColor: 'var(--border-subtle)',
          }}
        >
          {currentStep !== null ? (
            <>
              <span
                data-testid="flow-step-progress"
                className="shrink-0 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums"
                style={{
                  fontFamily: 'var(--font-mono)',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--flow-accent-tint)',
                  color: 'var(--flow-accent)',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'var(--flow-accent)',
                }}
              >
                {currentStepIndex + 1}/{totalSteps}
              </span>

              {currentStep.badge !== undefined && currentStep.badge.length > 0 && (
                <span
                  className="shrink-0 px-1.5 py-0.5 text-[10px] font-medium"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-surface-elevated)',
                    color: 'var(--ink-primary)',
                    borderWidth: '1px',
                    borderStyle: 'solid',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {currentStep.badge}
                </span>
              )}

              <p
                data-testid="flow-step-narration"
                className="m-0 text-[12px] leading-snug truncate sm:whitespace-normal"
                style={{ color: 'var(--ink-primary)' }}
              >
                {currentStep.narration}
              </p>
            </>
          ) : (
            <>
              <span
                data-testid="flow-step-progress"
                className="shrink-0 px-1.5 py-0.5 text-[10px] font-medium tabular-nums"
                style={{
                  fontFamily: 'var(--font-mono)',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  color: 'var(--ink-muted)',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                0/{totalSteps}
              </span>

              <p
                data-testid="flow-step-narration"
                className="m-0 text-[11px] leading-snug truncate sm:whitespace-normal"
                style={{ color: 'var(--ink-muted)' }}
              >
                {activeScenario.description.length > 0
                  ? `${activeScenario.description} — Bấm ▶ Chạy luồng để xem từng bước.`
                  : 'Bấm ▶ Chạy luồng (hoặc Space) để mô phỏng gói tin đi qua từng tầng.'}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
