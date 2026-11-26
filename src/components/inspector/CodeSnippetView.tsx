import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, FileCode2 } from 'lucide-react';
import type { ConfigSnippet } from '../../types/architecture';

export interface CodeSnippetViewProps {
  readonly snippet: ConfigSnippet;
  readonly stackLabel: string;
}

const COPY_FEEDBACK_DURATION_MS = 1800;

interface CopyFeedbackState {
  readonly status: 'copied' | 'error';
  readonly targetCode: string;
  readonly errorDetail?: string;
}

export function CodeSnippetView({ snippet, stackLabel }: CodeSnippetViewProps) {
  const [feedback, setFeedback] = useState<CopyFeedbackState | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const isMountedRef = useRef<boolean>(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, []);

  const activeFeedback =
    feedback !== null && feedback.targetCode === snippet.code ? feedback : null;
  const isCopied = activeFeedback?.status === 'copied';
  const copyError = activeFeedback?.status === 'error' ? activeFeedback.errorDetail : null;

  const scheduleReset = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = window.setTimeout(() => {
      setFeedback(null);
      timeoutRef.current = null;
    }, COPY_FEEDBACK_DURATION_MS);
  };

  const handleCopy = async () => {
    if (
      typeof navigator === 'undefined' ||
      navigator.clipboard === undefined ||
      typeof navigator.clipboard.writeText !== 'function'
    ) {
      setFeedback({
        status: 'error',
        targetCode: snippet.code,
        errorDetail: 'Trình duyệt không hỗ trợ Clipboard API.',
      });
      return;
    }

    try {
      await navigator.clipboard.writeText(snippet.code);
      if (!isMountedRef.current) {
        return;
      }
      setFeedback({
        status: 'copied',
        targetCode: snippet.code,
      });
      scheduleReset();
    } catch (error: unknown) {
      if (!isMountedRef.current) {
        return;
      }
      const reason =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : 'Không thể ghi vào bộ nhớ tạm.';
      setFeedback({
        status: 'error',
        targetCode: snippet.code,
        errorDetail: reason,
      });
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      {/* Header Bar: Filename, Language, Stack, Copy */}
      <div className="overflow-hidden rounded-[var(--radius)] border border-[var(--border-subtle)] bg-[var(--bg-code)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <FileCode2
              className="h-3.5 w-3.5 shrink-0 text-[var(--flow-accent)]"
              aria-hidden="true"
            />
            <span
              className="truncate font-mono text-xs font-medium text-[var(--ink-primary)]"
              title={snippet.filename}
            >
              {snippet.filename}
            </span>
            <span className="shrink-0 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              {snippet.language}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
              {stackLabel}
            </span>

            <button
              type="button"
              onClick={() => {
                void handleCopy();
              }}
              className={[
                'inline-flex cursor-pointer items-center gap-1 rounded-[var(--radius-sm)] border px-2 py-1 font-mono text-[11px] font-medium transition-colors duration-150',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--flow-accent)]',
                isCopied
                  ? 'border-[var(--flow-accent)] bg-[var(--flow-accent-tint)] text-[var(--ink-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
              ].join(' ')}
            >
              {isCopied ? (
                <>
                  <Check className="h-3 w-3 shrink-0 text-[var(--flow-accent)]" aria-hidden="true" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Sao chép</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Code Viewer */}
        <pre className="m-0 overflow-x-auto bg-[var(--bg-code)] p-3 font-mono text-xs leading-relaxed text-[var(--ink-primary)]">
          <code>{snippet.code}</code>
        </pre>
      </div>

      {/* Explicit Clipboard Error Feedback */}
      {copyError !== null ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--radius)] border border-[var(--ops-warn)] bg-[var(--ops-warn-tint)] px-2.5 py-2 text-xs text-[var(--ops-warn)]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Không thể sao chép: {copyError}</span>
        </div>
      ) : null}

      {/* Optional Caption */}
      {snippet.caption !== undefined && snippet.caption.trim().length > 0 ? (
        <p className="text-xs leading-relaxed text-[var(--ink-muted)]">{snippet.caption}</p>
      ) : null}
    </div>
  );
}
