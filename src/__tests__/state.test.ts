import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STORAGE_KEYS,
  clampStage,
  isValidStackId,
  isValidThemeMode,
  resolveSelectedNodeOnStageChange,
  useBoardState,
} from '../state/useBoardState';
import type { LifecycleStage, StageNumber } from '../types/architecture';

function createMockStage(
  stage: StageNumber,
  nodes: LifecycleStage['nodes'],
): LifecycleStage {
  return {
    stage,
    title: `Stage ${stage}`,
    shortTitle: `S${stage}`,
    subtitle: `Subtitle ${stage}`,
    bottleneckSolved: `Bottleneck ${stage}`,
    diffSummary: `Diff ${stage}`,
    zones: [],
    nodes,
    edges: [],
    flows: [],
    metrics: {
      throughput: 50,
      reliability: 50,
      latencyScore: 50,
      opsComplexity: 25,
    },
  };
}

describe('pure state helpers', () => {
  it('clampStage clamps out-of-range, decimal, and NaN values into 1..8', () => {
    expect(clampStage(1)).toBe(1);
    expect(clampStage(4)).toBe(4);
    expect(clampStage(8)).toBe(8);
    expect(clampStage(0)).toBe(1);
    expect(clampStage(-10)).toBe(1);
    expect(clampStage(9)).toBe(8);
    expect(clampStage(999)).toBe(8);
    expect(clampStage(3.6)).toBe(4);
    expect(clampStage(Number.NaN)).toBe(1);
    expect(clampStage(Number.POSITIVE_INFINITY)).toBe(8);
    expect(clampStage(Number.NEGATIVE_INFINITY)).toBe(1);
  });

  it('isValidThemeMode validates only supported ThemeMode literals', () => {
    expect(isValidThemeMode('dark-telemetry')).toBe(true);
    expect(isValidThemeMode('swiss-blueprint')).toBe(true);
    expect(isValidThemeMode('light')).toBe(false);
    expect(isValidThemeMode('')).toBe(false);
    expect(isValidThemeMode(null)).toBe(false);
    expect(isValidThemeMode(undefined)).toBe(false);
    expect(isValidThemeMode(42)).toBe(false);
  });

  it('isValidStackId validates only supported StackId literals', () => {
    expect(isValidStackId('node')).toBe(true);
    expect(isValidStackId('python')).toBe(true);
    expect(isValidStackId('go')).toBe(true);
    expect(isValidStackId('rust')).toBe(false);
    expect(isValidStackId('')).toBe(false);
    expect(isValidStackId(null)).toBe(false);
    expect(isValidStackId(undefined)).toBe(false);
    expect(isValidStackId({ id: 'node' })).toBe(false);
  });

  it('resolveSelectedNodeOnStageChange keeps surviving node when present in next stage', () => {
    const stage2 = createMockStage(2, [
      { id: 'browser', x: 0, y: 0, status: 'base' },
      { id: 'backend-api', x: 200, y: 0, status: 'new' },
    ]);

    expect(resolveSelectedNodeOnStageChange('browser', stage2)).toBe('browser');
  });

  it('resolveSelectedNodeOnStageChange selects first new node when previous node disappears', () => {
    const stage3 = createMockStage(3, [
      { id: 'browser', x: 0, y: 0, status: 'base' },
      { id: 'backend-api', x: 200, y: 0, status: 'upgraded' },
      { id: 'redis-cache', x: 400, y: 0, status: 'new' },
      { id: 'extra-new', x: 600, y: 0, status: 'new' },
    ]);

    expect(resolveSelectedNodeOnStageChange('removed-node', stage3)).toBe('redis-cache');
    expect(resolveSelectedNodeOnStageChange(null, stage3)).toBe('redis-cache');
  });

  it('resolveSelectedNodeOnStageChange falls back to first node when no new node exists', () => {
    const stageWithNoNew = createMockStage(4, [
      { id: 'browser', x: 0, y: 0, status: 'base' },
      { id: 'backend-api', x: 200, y: 0, status: 'upgraded' },
    ]);

    expect(resolveSelectedNodeOnStageChange('missing-node', stageWithNoNew)).toBe('browser');
  });

  it('resolveSelectedNodeOnStageChange returns null for an empty stage', () => {
    const emptyStage = createMockStage(1, []);
    expect(resolveSelectedNodeOnStageChange('browser', emptyStage)).toBeNull();
    expect(resolveSelectedNodeOnStageChange(null, emptyStage)).toBeNull();
  });
});

describe('useBoardState hook', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('initializes with default values and syncs dark-telemetry theme to documentElement', () => {
    const { result } = renderHook(() => useBoardState());

    expect(result.current.stage).toBe(1);
    expect(result.current.stack).toBe('node');
    expect(result.current.theme).toBe('dark-telemetry');
    expect(result.current.diffOnly).toBe(false);
    expect(result.current.selectedNodeId).toBeNull();
    expect(result.current.inspectorTab).toBe('role');
    expect(result.current.mobileInspectorOpen).toBe(false);
    expect(result.current.onboardingVisible).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('dark-telemetry');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark-telemetry');
  });

  it('persists theme and stack to localStorage and restores them on remount', () => {
    const { result, unmount } = renderHook(() => useBoardState());

    act(() => {
      result.current.toggleTheme();
      result.current.setStack('go');
    });

    expect(result.current.theme).toBe('swiss-blueprint');
    expect(document.documentElement.dataset.theme).toBe('swiss-blueprint');
    expect(window.localStorage.getItem(STORAGE_KEYS.theme)).toBe('swiss-blueprint');
    expect(window.localStorage.getItem(STORAGE_KEYS.stack)).toBe('go');

    unmount();

    const { result: restored } = renderHook(() => useBoardState());
    expect(restored.current.theme).toBe('swiss-blueprint');
    expect(restored.current.stack).toBe('go');
    expect(document.documentElement.dataset.theme).toBe('swiss-blueprint');
  });

  it('recovers gracefully from corrupted or invalid localStorage values', () => {
    window.localStorage.setItem(STORAGE_KEYS.theme, 'neon-cyberpunk');
    window.localStorage.setItem(STORAGE_KEYS.stack, 'cobol');
    window.localStorage.setItem(STORAGE_KEYS.onboardingDismissed, 'corrupted-bool');

    const { result } = renderHook(() => useBoardState());

    expect(result.current.theme).toBe('dark-telemetry');
    expect(result.current.stack).toBe('node');
    expect(result.current.onboardingVisible).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('dark-telemetry');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark-telemetry');
  });

  it('handles disabled or throwing localStorage without throwing errors', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Storage disabled', 'SecurityError');
    });

    const { result } = renderHook(() => useBoardState());
    expect(result.current.theme).toBe('dark-telemetry');
    expect(result.current.stack).toBe('node');
    expect(result.current.onboardingVisible).toBe(true);

    act(() => {
      result.current.toggleTheme();
      result.current.setStack('python');
      result.current.dismissOnboarding();
    });

    expect(result.current.theme).toBe('swiss-blueprint');
    expect(result.current.stack).toBe('python');
    expect(result.current.onboardingVisible).toBe(false);
    expect(document.documentElement.dataset.theme).toBe('swiss-blueprint');
  });

  it('handles missing localStorage (undefined) safely without throwing', () => {
    const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: undefined,
    });

    try {
      const { result } = renderHook(() => useBoardState());
      expect(result.current.theme).toBe('dark-telemetry');
      expect(result.current.stack).toBe('node');
      expect(result.current.onboardingVisible).toBe(true);

      act(() => {
        result.current.setTheme('swiss-blueprint');
        result.current.setStack('go');
        result.current.dismissOnboarding();
      });

      expect(result.current.theme).toBe('swiss-blueprint');
      expect(result.current.stack).toBe('go');
      expect(result.current.onboardingVisible).toBe(false);
    } finally {
      if (originalDescriptor !== undefined) {
        Object.defineProperty(window, 'localStorage', originalDescriptor);
      }
    }
  });

  it('dismissOnboarding persists dismissal and showOnboarding re-opens onboarding', () => {
    const { result, unmount } = renderHook(() => useBoardState());

    expect(result.current.onboardingVisible).toBe(true);

    act(() => {
      result.current.dismissOnboarding();
    });

    expect(result.current.onboardingVisible).toBe(false);
    expect(window.localStorage.getItem(STORAGE_KEYS.onboardingDismissed)).toBe('true');

    act(() => {
      result.current.showOnboarding();
    });

    expect(result.current.onboardingVisible).toBe(true);

    unmount();

    const { result: reloaded } = renderHook(() => useBoardState());
    expect(reloaded.current.onboardingVisible).toBe(false);
  });

  it('navigates stage bounds 1..8 and resolves selectedNodeId across stages', () => {
    const stagesByNumber: Record<StageNumber, LifecycleStage> = {
      1: createMockStage(1, [
        { id: 'browser', x: 0, y: 0, status: 'new' },
        { id: 'static-fe', x: 200, y: 0, status: 'new' },
      ]),
      2: createMockStage(2, [
        { id: 'browser', x: 0, y: 0, status: 'base' },
        { id: 'backend-api', x: 200, y: 0, status: 'new' },
      ]),
      3: createMockStage(3, [{ id: 'redis', x: 0, y: 0, status: 'new' }]),
      4: createMockStage(4, [{ id: 'worker', x: 0, y: 0, status: 'new' }]),
      5: createMockStage(5, [{ id: 'docker', x: 0, y: 0, status: 'new' }]),
      6: createMockStage(6, [{ id: 'nginx', x: 0, y: 0, status: 'new' }]),
      7: createMockStage(7, [{ id: 'ci-cd', x: 0, y: 0, status: 'new' }]),
      8: createMockStage(8, [{ id: 'grafana', x: 0, y: 0, status: 'new' }]),
    };

    const { result } = renderHook(() => useBoardState({ stagesByNumber }));

    expect(result.current.stage).toBe(1);
    expect(result.current.selectedNodeId).toBe('browser');

    act(() => {
      result.current.prevStage();
    });
    expect(result.current.stage).toBe(1);

    act(() => {
      result.current.setSelectedNodeId('static-fe');
    });
    expect(result.current.selectedNodeId).toBe('static-fe');

    act(() => {
      result.current.nextStage();
    });
    expect(result.current.stage).toBe(2);
    // static-fe does not exist in stage 2 -> switches to first new node (backend-api)
    expect(result.current.selectedNodeId).toBe('backend-api');

    act(() => {
      result.current.setStage(8);
    });
    expect(result.current.stage).toBe(8);
    expect(result.current.selectedNodeId).toBe('grafana');

    act(() => {
      result.current.nextStage();
    });
    expect(result.current.stage).toBe(8);

    act(() => {
      result.current.setStage(99);
    });
    expect(result.current.stage).toBe(8);

    act(() => {
      result.current.setStage(-3);
    });
    expect(result.current.stage).toBe(1);
    expect(result.current.selectedNodeId).toBe('browser');
  });

  it('toggles diffOnly, inspectorTab, and mobileInspectorOpen', () => {
    const { result } = renderHook(() => useBoardState());

    act(() => {
      result.current.toggleDiffOnly();
      result.current.setInspectorTab('config');
      result.current.setMobileInspectorOpen(true);
    });

    expect(result.current.diffOnly).toBe(true);
    expect(result.current.inspectorTab).toBe('config');
    expect(result.current.mobileInspectorOpen).toBe(true);

    act(() => {
      result.current.setDiffOnly(false);
      result.current.setMobileInspectorOpen(false);
    });

    expect(result.current.diffOnly).toBe(false);
    expect(result.current.mobileInspectorOpen).toBe(false);
  });
});
