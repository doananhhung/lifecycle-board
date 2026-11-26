import { useBoardState } from './state/useBoardState';

export default function App() {
  const board = useBoardState();

  return (
    <div
      data-theme={board.theme}
      className="canvas-grid-bg min-h-screen w-full flex flex-col items-center justify-center p-6"
    >
      <main className="theme-panel w-full max-w-lg p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]">
              Stage 0{board.stage} · Stack: {board.stack}
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-[var(--ink-primary)] mt-1">
              Lifecycle Board
            </h1>
          </div>
          <span className="diff-badge diff-badge--new">Foundation Ready</span>
        </div>

        <p className="text-sm text-[var(--ink-muted)]">
          Tiến hóa kiến trúc từ Local đến Production. Foundation shell active on{' '}
          <code className="text-[var(--ink-primary)]">{board.theme}</code>.
        </p>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={board.toggleTheme}
            className="node-card-minimal px-3 py-1.5 text-xs font-mono cursor-pointer"
          >
            Toggle Theme ({board.theme})
          </button>
        </div>
      </main>
    </div>
  );
}
