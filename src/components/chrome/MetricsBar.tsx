import type { StageMetrics, StageNumber } from '../../types/architecture';

export interface MetricsBarProps {
  readonly metrics: StageMetrics;
  readonly stage: StageNumber;
}

interface MetricItem {
  readonly id: keyof StageMetrics;
  readonly label: string;
  readonly value: number;
  readonly isOpsTradeoff: boolean;
}

function clampPercent(value: number): number {
  if (Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function MetricsBar({ metrics, stage }: MetricsBarProps) {
  const items: readonly MetricItem[] = [
    {
      id: 'throughput',
      label: 'Chịu tải',
      value: clampPercent(metrics.throughput),
      isOpsTradeoff: false,
    },
    {
      id: 'reliability',
      label: 'Độ ổn định',
      value: clampPercent(metrics.reliability),
      isOpsTradeoff: false,
    },
    {
      id: 'latencyScore',
      label: 'Tốc độ phản hồi',
      value: clampPercent(metrics.latencyScore),
      isOpsTradeoff: false,
    },
    {
      id: 'opsComplexity',
      label: 'Độ phức tạp Ops',
      value: clampPercent(metrics.opsComplexity),
      isOpsTradeoff: true,
    },
  ];

  const stageLabel = String(stage).padStart(2, '0');

  return (
    <section
      aria-label={`Chỉ số đánh đổi kiến trúc Vòng ${stageLabel}`}
      data-stage={stage}
      className="w-full shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-[var(--ink-primary)] sm:px-4"
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {items.map((item) => {
          const fillColor = item.isOpsTradeoff ? 'var(--ops-warn)' : 'var(--flow-accent)';
          const trackColor = item.isOpsTradeoff ? 'var(--ops-warn-tint)' : 'var(--bg-canvas)';

          return (
            <div key={item.id} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={[
                    'truncate text-xs font-medium',
                    item.isOpsTradeoff ? 'text-[var(--ops-warn)]' : 'text-[var(--ink-muted)]',
                  ].join(' ')}
                >
                  {item.label}
                </span>
                <span
                  className={[
                    'shrink-0 font-mono text-xs font-semibold tabular-nums',
                    item.isOpsTradeoff ? 'text-[var(--ops-warn)]' : 'text-[var(--ink-primary)]',
                  ].join(' ')}
                >
                  {item.value}%
                </span>
              </div>

              <div
                role="progressbar"
                aria-label={item.label}
                aria-valuenow={item.value}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuetext={`${item.value}%`}
                data-metric={item.id}
                data-tone={item.isOpsTradeoff ? 'ops-warn' : 'flow-accent'}
                className="h-1.5 w-full overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border-subtle)]"
                style={{ backgroundColor: trackColor }}
              >
                <div
                  className="h-full transition-[width] duration-300 ease-out"
                  style={{
                    width: `${item.value}%`,
                    backgroundColor: fillColor,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
