import { ArrowUpRight, ChevronUp, Code2, Crosshair, Info, X } from 'lucide-react';
import type {
  DiffStatus,
  InspectorTab,
  NodeMetadata,
  StackId,
  StageNodePlacement,
  StageNumber,
} from '../../types/architecture';
import { CodeSnippetView } from './CodeSnippetView';

export interface NodeInspectorProps {
  readonly node: NodeMetadata | null;
  readonly placement: StageNodePlacement | null;
  readonly stage: StageNumber;
  readonly stack: StackId;
  readonly stackName: string;
  readonly activeTab: InspectorTab;
  readonly onChangeTab: (tab: InspectorTab) => void;
  readonly mobileOpen: boolean;
  readonly onMobileOpenChange: (open: boolean) => void;
}

function getDiffBadgeMeta(status: DiffStatus): { readonly label: string; readonly className: string } | null {
  if (status === 'new') {
    return { label: 'MỚI', className: 'diff-badge diff-badge--new' };
  }
  if (status === 'upgraded') {
    return { label: 'NÂNG CẤP', className: 'diff-badge diff-badge--upgraded' };
  }
  return null;
}

export function NodeInspector({
  node,
  placement,
  stage,
  stack,
  stackName,
  activeTab,
  onChangeTab,
  mobileOpen,
  onMobileOpenChange,
}: NodeInspectorProps) {
  const diffBadge = placement !== null ? getDiffBadgeMeta(placement.status) : null;
  const upgradeNote = node?.upgradeNotes?.[stage];
  const hasUpgradeNote = upgradeNote !== undefined && upgradeNote.trim().length > 0;
  const firstStageFormatted = node !== null ? String(node.firstStage).padStart(2, '0') : '';

  return (
    <>
      {/* Mobile/Tablet Backdrop when Bottom Sheet is Open */}
      {mobileOpen ? (
        <div
          data-testid="inspector-mobile-backdrop"
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => onMobileOpenChange(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Mobile/Tablet Docked Trigger Bar when Bottom Sheet is Closed */}
      {!mobileOpen ? (
        <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 lg:hidden">
          <button
            type="button"
            onClick={() => onMobileOpenChange(true)}
            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-left text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--flow-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)]"
          >
            <span className="truncate font-semibold">
              {node !== null ? `Xem chi tiết: ${node.label}` : 'Xem chi tiết thành phần'}
            </span>
            <ChevronUp className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Inspector Panel: Right Sidebar on Desktop (lg+), Slide-up Bottom Sheet on Mobile/Tablet */}
      <aside
        aria-label="Bảng chi tiết thành phần kiến trúc"
        className={[
          'bg-[var(--bg-surface)] text-[var(--ink-primary)]',
          mobileOpen
            ? 'fixed inset-x-0 bottom-0 z-40 flex max-h-[72vh] flex-col border-t border-[var(--border-strong)] lg:static lg:z-auto lg:inset-auto lg:h-full lg:max-h-none lg:w-[340px] lg:shrink-0 lg:border-t-0 lg:border-l lg:border-[var(--border-subtle)] xl:w-[370px]'
            : 'hidden lg:flex lg:h-full lg:w-[340px] lg:shrink-0 lg:flex-col lg:border-l lg:border-[var(--border-subtle)] xl:w-[370px]',
        ].join(' ')}
      >
        {node === null ? (
          <div className="flex h-full flex-col">
            {mobileOpen ? (
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2.5 lg:hidden">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Chi tiết thành phần
                </span>
                <button
                  type="button"
                  onClick={() => onMobileOpenChange(false)}
                  aria-label="Đóng bảng chi tiết"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}

            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] text-[var(--ink-muted)]"
                aria-hidden="true"
              >
                <Crosshair className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div className="flex max-w-[26ch] flex-col gap-1">
                <h2 className="[font-family:var(--font-display)] text-sm font-semibold text-[var(--ink-primary)]">
                  Chưa chọn thành phần
                </h2>
                <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                  Chọn bất kỳ thành phần nào trên sơ đồ kiến trúc để xem vai trò, vấn đề giải quyết
                  và cấu hình tương ứng.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Inspector Header */}
            <div className="shrink-0 border-b border-[var(--border-subtle)] px-4 pt-3.5 pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="[font-family:var(--font-display)] text-base font-semibold tracking-tight text-[var(--ink-primary)]">
                      {node.label}
                    </h2>
                    {diffBadge !== null ? (
                      <span className={diffBadge.className}>{diffBadge.label}</span>
                    ) : null}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span
                      title={`Công nghệ trên stack ${stackName}`}
                      className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-code)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--ink-primary)]"
                    >
                      {node.stackLabels[stack]}
                    </span>
                  </div>
                </div>

                {mobileOpen ? (
                  <button
                    type="button"
                    onClick={() => onMobileOpenChange(false)}
                    aria-label="Đóng bảng chi tiết"
                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--ink-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)] lg:hidden"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              {/* 2-Tab Switcher: Vai trò / Config */}
              <div
                role="tablist"
                aria-label="Nội dung thành phần"
                className="mt-3 grid grid-cols-2 gap-1 rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5"
              >
                <button
                  id="inspector-tab-role"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'role'}
                  aria-controls="inspector-panel-role"
                  onClick={() => onChangeTab('role')}
                  className={[
                    'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium transition-colors duration-150',
                    'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)]',
                    activeTab === 'role'
                      ? 'border border-[var(--flow-accent)] bg-[var(--flow-accent-tint)] text-[var(--ink-primary)]'
                      : 'border border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
                  ].join(' ')}
                >
                  <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Vai trò</span>
                </button>

                <button
                  id="inspector-tab-config"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'config'}
                  aria-controls="inspector-panel-config"
                  onClick={() => onChangeTab('config')}
                  className={[
                    'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium transition-colors duration-150',
                    'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)]',
                    activeTab === 'config'
                      ? 'border border-[var(--flow-accent)] bg-[var(--flow-accent-tint)] text-[var(--ink-primary)]'
                      : 'border border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
                  ].join(' ')}
                >
                  <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Config</span>
                </button>
              </div>
            </div>

            {/* Scrollable Tab Panel Content */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
              {activeTab === 'role' ? (
                <div
                  id="inspector-panel-role"
                  role="tabpanel"
                  aria-labelledby="inspector-tab-role"
                  className="flex flex-col gap-4"
                >
                  <section className="flex flex-col gap-1.5">
                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Vai trò cốt lõi
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--ink-primary)]">{node.role}</p>
                  </section>

                  <section className="flex flex-col gap-1.5 border-t border-[var(--border-subtle)] pt-3.5">
                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Vấn đề giải quyết
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
                      {node.problemSolved}
                    </p>
                  </section>

                  <section className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5">
                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Vòng đời xuất hiện lần đầu
                    </h3>
                    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--ink-primary)] tabular-nums">
                      <span>Vòng {node.firstStage}</span>
                      <span className="text-[var(--ink-muted)]">({firstStageFormatted})</span>
                    </span>
                  </section>

                  {hasUpgradeNote ? (
                    <section
                      aria-label={`Nâng cấp tại Vòng ${stage}`}
                      className="flex flex-col gap-1.5 rounded-[var(--radius)] border border-[var(--diff-upgraded-border)] bg-[var(--diff-upgraded-bg)] p-3"
                    >
                      <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--diff-upgraded-ink)]">
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <h3>Nâng cấp tại Vòng {stage}</h3>
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--ink-primary)]">
                        {upgradeNote}
                      </p>
                    </section>
                  ) : null}
                </div>
              ) : (
                <div
                  id="inspector-panel-config"
                  role="tabpanel"
                  aria-labelledby="inspector-tab-config"
                >
                  <CodeSnippetView snippet={node.snippets[stack]} stackLabel={stackName} />
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
