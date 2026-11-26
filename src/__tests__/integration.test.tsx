import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { LIFECYCLE_STAGES, STAGES_BY_NUMBER, getStageDiffCounts } from '../data';
import { STORAGE_KEYS } from '../state/useBoardState';

function resetBrowserState(): void {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: 1440,
  });
}

describe('Lifecycle Board full application integration', () => {
  beforeEach(() => {
    resetBrowserState();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    resetBrowserState();
  });

  it('renders Stage 1 by default with Lifecycle Board title, onboarding hint, and first new node selected', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Lifecycle Board' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Gợi ý thao tác nhanh' })).toBeInTheDocument();

    const canvas = screen.getByTestId('architecture-canvas');
    expect(canvas).toHaveAttribute('data-stage', '1');
    expect(canvas).toHaveAttribute('data-theme', 'dark-telemetry');
    expect(document.documentElement.dataset.theme).toBe('dark-telemetry');

    // Stage 1 first 'new' node ('client') is selected cleanly on mount
    const inspector = screen.getByRole('complementary', {
      name: 'Bảng chi tiết thành phần kiến trúc',
    });
    expect(within(inspector).getByRole('heading', { level: 2, name: 'Browser / Client' })).toBeInTheDocument();
    expect(screen.getByTestId('minimal-node-client')).toHaveAttribute('data-selected', 'true');
  });

  it('steps through Stages 1..8 via StageStepper clicks and ArrowRight/ArrowLeft shortcuts, updating title, diff counts, and 4 metrics', () => {
    render(<App />);

    const assertStageSynced = (stageNumber: (typeof LIFECYCLE_STAGES)[number]['stage']) => {
      const stageData = STAGES_BY_NUMBER[stageNumber];
      const { newCount, upgradedCount } = getStageDiffCounts(stageData);
      const nav = screen.getByRole('navigation', { name: 'Chọn vòng đời kiến trúc' });

      expect(screen.getByTestId('architecture-canvas')).toHaveAttribute(
        'data-stage',
        String(stageNumber),
      );
      expect(within(nav).getByText(`${stageData.title}:`)).toBeInTheDocument();
      expect(within(nav).getByText(`+${newCount} MỚI`)).toBeInTheDocument();
      expect(within(nav).getByText(`↑${upgradedCount} NÂNG CẤP`)).toBeInTheDocument();

      const metricsSection = screen.getByRole('region', {
        name: `Chỉ số đánh đổi kiến trúc Vòng ${String(stageNumber).padStart(2, '0')}`,
      });
      expect(within(metricsSection).getByRole('progressbar', { name: 'Chịu tải' })).toHaveAttribute(
        'aria-valuenow',
        String(stageData.metrics.throughput),
      );
      expect(within(metricsSection).getByRole('progressbar', { name: 'Độ ổn định' })).toHaveAttribute(
        'aria-valuenow',
        String(stageData.metrics.reliability),
      );
      expect(
        within(metricsSection).getByRole('progressbar', { name: 'Tốc độ phản hồi' }),
      ).toHaveAttribute('aria-valuenow', String(stageData.metrics.latencyScore));
      expect(
        within(metricsSection).getByRole('progressbar', { name: 'Độ phức tạp Ops' }),
      ).toHaveAttribute('aria-valuenow', String(stageData.metrics.opsComplexity));
    };

    // Click through Stages 1 -> 8 via StageStepper buttons
    for (const stageData of LIFECYCLE_STAGES) {
      const stageCode = String(stageData.stage).padStart(2, '0');
      const stepButton = screen.getByTitle(`Vòng ${stageCode}: ${stageData.title}`);
      fireEvent.click(stepButton);
      assertStageSynced(stageData.stage);
    }

    // Step backward with ArrowLeft (8 -> 7 -> 6) and forward with ArrowRight (6 -> 7)
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    assertStageSynced(7);

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    assertStageSynced(6);

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    assertStageSynced(7);

    // Keyboard shortcuts must be ignored when dispatched from an editable control
    const dummyInput = document.createElement('input');
    document.body.appendChild(dummyInput);
    fireEvent.keyDown(dummyInput, { key: 'ArrowLeft' });
    assertStageSynced(7);
    dummyInput.remove();
  });

  it('switches Tech Stack (Node.js -> Python -> Go) and updates node tech labels and Config Snippet filename/code', () => {
    render(<App />);

    // Navigate to Stage 2 and select Backend API node
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByTestId('architecture-canvas')).toHaveAttribute('data-stage', '2');

    fireEvent.click(screen.getByTestId('minimal-node-backend'));

    const inspector = screen.getByRole('complementary', {
      name: 'Bảng chi tiết thành phần kiến trúc',
    });
    expect(within(inspector).getByRole('heading', { level: 2, name: 'Backend API' })).toBeInTheDocument();

    // Switch Inspector to Config tab
    fireEvent.click(within(inspector).getByRole('tab', { name: 'Config' }));

    // Default stack: Node.js
    expect(screen.getByTestId('node-tech-backend')).toHaveTextContent('Node.js / Express');
    expect(within(inspector).getByText('src/server.ts')).toBeInTheDocument();
    expect(within(inspector).getByText(/import express from 'express';/)).toBeInTheDocument();

    // Switch to Python
    const stackGroup = screen.getByRole('group', { name: 'Chọn Tech Stack' });
    fireEvent.click(within(stackGroup).getByRole('button', { name: 'Python' }));

    expect(screen.getByTestId('node-tech-backend')).toHaveTextContent('Python / FastAPI');
    expect(within(inspector).getByText('app/main.py')).toBeInTheDocument();
    expect(within(inspector).getByText(/from fastapi import FastAPI/)).toBeInTheDocument();

    // Switch to Go
    fireEvent.click(within(stackGroup).getByRole('button', { name: 'Go' }));

    expect(screen.getByTestId('node-tech-backend')).toHaveTextContent('Go / Gin');
    expect(within(inspector).getByText('cmd/api/main.go')).toBeInTheDocument();
    expect(within(inspector).getByText(/github\.com\/gin-gonic\/gin/)).toBeInTheDocument();
  });

  it('toggles Diff Focus mode and switches Dark Telemetry <-> Swiss Blueprint theme', () => {
    render(<App />);

    // Move to Stage 2 where 'client' is base and 'backend'/'postgres' are new; select 'backend'
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.click(screen.getByTestId('minimal-node-backend'));

    const diffButton = screen.getByRole('button', { name: 'Chỉ nổi bật MỚI' });
    expect(diffButton).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('minimal-node-client')).toHaveAttribute('data-dimmed', 'false');

    fireEvent.click(diffButton);
    expect(diffButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('minimal-node-client')).toHaveAttribute('data-dimmed', 'true');
    expect(screen.getByTestId('minimal-node-backend')).toHaveAttribute('data-dimmed', 'false');
    expect(screen.getByTestId('minimal-node-postgres')).toHaveAttribute('data-dimmed', 'false');

    // Toggle theme Dark Telemetry -> Swiss Blueprint -> Dark Telemetry
    expect(document.documentElement.dataset.theme).toBe('dark-telemetry');
    const toLightButton = screen.getByRole('button', {
      name: /Chuyển giao diện sang Swiss Blueprint/,
    });
    fireEvent.click(toLightButton);

    expect(document.documentElement.dataset.theme).toBe('swiss-blueprint');
    expect(screen.getByTestId('architecture-canvas')).toHaveAttribute(
      'data-theme',
      'swiss-blueprint',
    );
    expect(window.localStorage.getItem(STORAGE_KEYS.theme)).toBe('swiss-blueprint');

    const toDarkButton = screen.getByRole('button', {
      name: /Chuyển giao diện sang Dark Telemetry/,
    });
    fireEvent.click(toDarkButton);
    expect(document.documentElement.dataset.theme).toBe('dark-telemetry');
    expect(window.localStorage.getItem(STORAGE_KEYS.theme)).toBe('dark-telemetry');
  });

  it('triggers Flow playback via button and Space key and displays live step narration', () => {
    vi.useFakeTimers();
    render(<App />);

    // Move to Stage 2 (3-step flow scenario)
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    const stage2Flow = STAGES_BY_NUMBER[2].flows[0];
    expect(stage2Flow).toBeDefined();

    const playToggle = screen.getByTestId('flow-play-toggle');
    expect(playToggle).toHaveTextContent('▶ Chạy luồng');
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('0/3');

    // Start via button click
    fireEvent.click(playToggle);
    expect(playToggle).toHaveTextContent('■ Dừng');
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('1/3');
    expect(screen.getByTestId('flow-step-narration')).toHaveTextContent(
      stage2Flow.steps[0].narration,
    );

    // Advance timer to step 2
    act(() => {
      vi.advanceTimersByTime(1750);
    });
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('2/3');
    expect(screen.getByTestId('flow-step-narration')).toHaveTextContent(
      stage2Flow.steps[1].narration,
    );

    // Stop via Space key
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    expect(playToggle).toHaveTextContent('▶ Chạy luồng');
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('0/3');

    // Restart via Space key
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    expect(playToggle).toHaveTextContent('■ Dừng');
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('1/3');
  });

  it('dismisses Onboarding hint, persists across remount, and handles Escape for mobile sheet and onboarding', () => {
    const firstRender = render(<App />);

    expect(screen.getByRole('region', { name: 'Gợi ý thao tác nhanh' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Đã hiểu' }));
    expect(screen.queryByRole('region', { name: 'Gợi ý thao tác nhanh' })).not.toBeInTheDocument();
    expect(window.localStorage.getItem(STORAGE_KEYS.onboardingDismissed)).toBe('true');

    // Unmount and remount — dismissal must persist
    firstRender.unmount();
    render(<App />);
    expect(screen.queryByRole('region', { name: 'Gợi ý thao tác nhanh' })).not.toBeInTheDocument();

    // Reopen via '?' help button, then dismiss via Escape
    fireEvent.click(screen.getByRole('button', { name: 'Mở gợi ý thao tác nhanh (?)' }));
    expect(screen.getByRole('region', { name: 'Gợi ý thao tác nhanh' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('region', { name: 'Gợi ý thao tác nhanh' })).not.toBeInTheDocument();

    // Mobile viewport (< 1024px): clicking a canvas node opens mobile sheet; Escape closes it
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 390,
    });
    fireEvent.click(screen.getByTestId('minimal-node-frontend'));
    expect(screen.getByTestId('inspector-mobile-backdrop')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('inspector-mobile-backdrop')).not.toBeInTheDocument();
  });
});
