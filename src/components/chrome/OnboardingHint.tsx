import { X } from 'lucide-react';

export interface OnboardingHintProps {
  readonly visible: boolean;
  readonly onDismiss: () => void;
}

export function OnboardingHint({ visible, onDismiss }: OnboardingHintProps) {
  if (!visible) {
    return null;
  }

  return (
    <aside
      role="region"
      aria-label="Gợi ý thao tác nhanh"
      className="w-full shrink-0 max-h-[30vh] overflow-y-auto border-b border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-[var(--ink-primary)] sm:px-4 md:max-h-none md:overflow-visible md:py-3"
    >
      <div className="flex flex-col gap-2 md:gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-[var(--radius-sm)] bg-[var(--flow-accent)]" aria-hidden="true" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
              Gợi ý thao tác nhanh
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDismiss}
              className="cursor-pointer rounded-[var(--radius)] border border-[var(--flow-accent)] bg-[var(--flow-accent-tint)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--node-border-active)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)]"
            >
              Đã hiểu
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Đóng gợi ý thao tác nhanh"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <ol className="grid grid-cols-1 gap-2 text-xs leading-relaxed text-[var(--ink-muted)] md:grid-cols-3 md:gap-3">
          <li className="flex items-start gap-2 rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2">
            <span className="mt-0.5 shrink-0 font-mono text-[11px] font-semibold text-[var(--flow-accent)] tabular-nums">
              01
            </span>
            <span>
              Chọn <strong className="font-semibold text-[var(--ink-primary)]">Vòng 1 → 8</strong>{' '}
              (hoặc phím{' '}
              <kbd className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-code)] px-1 py-0.5 font-mono text-[11px] text-[var(--ink-primary)]">
                ←
              </kbd>{' '}
              /{' '}
              <kbd className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-code)] px-1 py-0.5 font-mono text-[11px] text-[var(--ink-primary)]">
                →
              </kbd>
              ) để xem từng thành phần mới xuất hiện và nút cổ chai được giải quyết.
            </span>
          </li>

          <li className="flex items-start gap-2 rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2">
            <span className="mt-0.5 shrink-0 font-mono text-[11px] font-semibold text-[var(--flow-accent)] tabular-nums">
              02
            </span>
            <span>
              Đổi <strong className="font-semibold text-[var(--ink-primary)]">Tech Stack</strong>{' '}
              (<code className="text-[var(--ink-primary)]">Node.js / Python / Go</code>) để cập nhật
              nhãn công nghệ và xem mẫu{' '}
              <strong className="font-semibold text-[var(--ink-primary)]">Config</strong> tương ứng.
            </span>
          </li>

          <li className="flex items-start gap-2 rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2">
            <span className="mt-0.5 shrink-0 font-mono text-[11px] font-semibold text-[var(--flow-accent)] tabular-nums">
              03
            </span>
            <span>
              Bấm <strong className="font-semibold text-[var(--ink-primary)]">▶ Chạy luồng</strong>{' '}
              (hoặc phím{' '}
              <kbd className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-code)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ink-primary)]">
                Space
              </kbd>
              ) để xem gói tin đi qua từng tầng kiến trúc.
            </span>
          </li>
        </ol>
      </div>
    </aside>
  );
}
