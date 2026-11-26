import { useCallback, useEffect, useRef, useState } from 'react';
import {
  STACK_IDS,
  STAGE_NUMBERS,
  THEME_MODES,
  type InspectorTab,
  type LifecycleStage,
  type StackId,
  type StageNumber,
  type ThemeMode,
} from '../types/architecture';

export const STORAGE_KEYS = {
  theme: 'lifecycle-board:theme',
  stack: 'lifecycle-board:stack',
  onboardingDismissed: 'lifecycle-board:onboarding-dismissed',
} as const;

const DEFAULT_THEME: ThemeMode = 'dark-telemetry';
const DEFAULT_STACK: StackId = 'node';
const DEFAULT_STAGE: StageNumber = 1;

export function clampStage(stage: number): StageNumber {
  if (Number.isNaN(stage) || stage <= 1) {
    return 1;
  }
  if (stage >= 8) {
    return 8;
  }
  const rounded = Math.round(stage);
  const matched = STAGE_NUMBERS.find((candidate) => candidate === rounded);
  return matched ?? DEFAULT_STAGE;
}

export function isValidThemeMode(value: unknown): value is ThemeMode {
  return THEME_MODES.some((mode) => mode === value);
}

export function isValidStackId(value: unknown): value is StackId {
  return STACK_IDS.some((id) => id === value);
}

export function resolveSelectedNodeOnStageChange(
  currentSelectedId: string | null,
  nextStage: LifecycleStage,
): string | null {
  if (
    currentSelectedId !== null &&
    nextStage.nodes.some((placement) => placement.id === currentSelectedId)
  ) {
    return currentSelectedId;
  }

  const firstNewNode = nextStage.nodes.find((placement) => placement.status === 'new');
  if (firstNewNode !== undefined) {
    return firstNewNode.id;
  }

  return nextStage.nodes[0]?.id ?? null;
}

function getAvailableStorage(): Storage | null {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return null;
  }
  try {
    const storage = window.localStorage;
    if (
      storage === null ||
      storage === undefined ||
      typeof storage.getItem !== 'function' ||
      typeof storage.setItem !== 'function'
    ) {
      return null;
    }
    return storage;
  } catch (error: unknown) {
    // Accessing window.localStorage can throw SecurityError in restricted browser modes.
    if (error instanceof DOMException || error instanceof Error) {
      return null;
    }
    return null;
  }
}

function readStorageItem(key: string): string | null {
  const storage = getAvailableStorage();
  if (storage === null) {
    return null;
  }
  try {
    return storage.getItem(key);
  } catch (error: unknown) {
    if (error instanceof DOMException || error instanceof Error) {
      return null;
    }
    return null;
  }
}

function writeStorageItem(key: string, value: string): boolean {
  const storage = getAvailableStorage();
  if (storage === null) {
    return false;
  }
  try {
    storage.setItem(key, value);
    return true;
  } catch (error: unknown) {
    // QuotaExceededError or SecurityError in private browsing.
    if (error instanceof DOMException || error instanceof Error) {
      return false;
    }
    return false;
  }
}

function readInitialTheme(): ThemeMode {
  const stored = readStorageItem(STORAGE_KEYS.theme);
  return isValidThemeMode(stored) ? stored : DEFAULT_THEME;
}

function readInitialStack(): StackId {
  const stored = readStorageItem(STORAGE_KEYS.stack);
  return isValidStackId(stored) ? stored : DEFAULT_STACK;
}

function readInitialOnboardingVisible(): boolean {
  const stored = readStorageItem(STORAGE_KEYS.onboardingDismissed);
  return stored !== 'true';
}

export interface UseBoardStateOptions {
  readonly initialStage?: StageNumber;
  readonly stagesByNumber?: Readonly<Record<StageNumber, LifecycleStage>>;
}

export interface BoardState {
  readonly stage: StageNumber;
  readonly setStage: (nextStage: number) => void;
  readonly nextStage: () => void;
  readonly prevStage: () => void;
  readonly stack: StackId;
  readonly setStack: (nextStack: StackId) => void;
  readonly theme: ThemeMode;
  readonly setTheme: (nextTheme: ThemeMode) => void;
  readonly toggleTheme: () => void;
  readonly diffOnly: boolean;
  readonly toggleDiffOnly: () => void;
  readonly setDiffOnly: (value: boolean) => void;
  readonly selectedNodeId: string | null;
  readonly setSelectedNodeId: (nodeId: string | null) => void;
  readonly inspectorTab: InspectorTab;
  readonly setInspectorTab: (tab: InspectorTab) => void;
  readonly mobileInspectorOpen: boolean;
  readonly setMobileInspectorOpen: (open: boolean) => void;
  readonly onboardingVisible: boolean;
  readonly dismissOnboarding: () => void;
  readonly showOnboarding: () => void;
}

interface StageSelectionState {
  readonly stage: StageNumber;
  readonly selectedNodeId: string | null;
}

export function useBoardState(options?: UseBoardStateOptions): BoardState {
  const stagesByNumber = options?.stagesByNumber;

  const [stageSelection, setStageSelection] = useState<StageSelectionState>(() => {
    const initialStage = clampStage(options?.initialStage ?? DEFAULT_STAGE);
    const initialStageData = stagesByNumber?.[initialStage];
    const initialSelectedNodeId =
      initialStageData !== undefined
        ? resolveSelectedNodeOnStageChange(null, initialStageData)
        : null;
    return {
      stage: initialStage,
      selectedNodeId: initialSelectedNodeId,
    };
  });

  const [stack, setStackState] = useState<StackId>(readInitialStack);
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);
  const [diffOnly, setDiffOnlyState] = useState<boolean>(false);
  const [inspectorTab, setInspectorTabState] = useState<InspectorTab>('role');
  const [mobileInspectorOpen, setMobileInspectorOpenState] = useState<boolean>(false);
  const [onboardingVisible, setOnboardingVisible] = useState<boolean>(
    readInitialOnboardingVisible,
  );

  const lastPersistedThemeRef = useRef<ThemeMode>(theme);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = theme;
    }
    if (lastPersistedThemeRef.current !== theme) {
      lastPersistedThemeRef.current = theme;
      writeStorageItem(STORAGE_KEYS.theme, theme);
    }
  }, [theme]);

  const setStage = useCallback(
    (nextStageValue: number) => {
      const clamped = clampStage(nextStageValue);
      setStageSelection((prev) => {
        if (clamped === prev.stage) {
          return prev;
        }
        const targetStage = stagesByNumber?.[clamped];
        const nextSelected =
          targetStage !== undefined
            ? resolveSelectedNodeOnStageChange(prev.selectedNodeId, targetStage)
            : prev.selectedNodeId;
        return {
          stage: clamped,
          selectedNodeId: nextSelected,
        };
      });
    },
    [stagesByNumber],
  );

  const nextStage = useCallback(() => {
    setStageSelection((prev) => {
      const clamped = clampStage(prev.stage + 1);
      if (clamped === prev.stage) {
        return prev;
      }
      const targetStage = stagesByNumber?.[clamped];
      const nextSelected =
        targetStage !== undefined
          ? resolveSelectedNodeOnStageChange(prev.selectedNodeId, targetStage)
          : prev.selectedNodeId;
      return {
        stage: clamped,
        selectedNodeId: nextSelected,
      };
    });
  }, [stagesByNumber]);

  const prevStage = useCallback(() => {
    setStageSelection((prev) => {
      const clamped = clampStage(prev.stage - 1);
      if (clamped === prev.stage) {
        return prev;
      }
      const targetStage = stagesByNumber?.[clamped];
      const nextSelected =
        targetStage !== undefined
          ? resolveSelectedNodeOnStageChange(prev.selectedNodeId, targetStage)
          : prev.selectedNodeId;
      return {
        stage: clamped,
        selectedNodeId: nextSelected,
      };
    });
  }, [stagesByNumber]);

  const setSelectedNodeId = useCallback((nodeId: string | null) => {
    setStageSelection((prev) =>
      prev.selectedNodeId === nodeId ? prev : { ...prev, selectedNodeId: nodeId },
    );
  }, []);

  const setStack = useCallback((nextStack: StackId) => {
    if (!isValidStackId(nextStack)) {
      return;
    }
    setStackState(nextStack);
    writeStorageItem(STORAGE_KEYS.stack, nextStack);
  }, []);

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    if (!isValidThemeMode(nextTheme)) {
      return;
    }
    lastPersistedThemeRef.current = nextTheme;
    setThemeState(nextTheme);
    writeStorageItem(STORAGE_KEYS.theme, nextTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) =>
      prev === 'dark-telemetry' ? 'swiss-blueprint' : 'dark-telemetry',
    );
  }, []);

  const toggleDiffOnly = useCallback(() => {
    setDiffOnlyState((prev) => !prev);
  }, []);

  const setDiffOnly = useCallback((value: boolean) => {
    setDiffOnlyState(value);
  }, []);

  const setInspectorTab = useCallback((tab: InspectorTab) => {
    setInspectorTabState(tab);
  }, []);

  const setMobileInspectorOpen = useCallback((open: boolean) => {
    setMobileInspectorOpenState(open);
  }, []);

  const dismissOnboarding = useCallback(() => {
    setOnboardingVisible(false);
    writeStorageItem(STORAGE_KEYS.onboardingDismissed, 'true');
  }, []);

  const showOnboarding = useCallback(() => {
    setOnboardingVisible(true);
  }, []);

  return {
    stage: stageSelection.stage,
    setStage,
    nextStage,
    prevStage,
    stack,
    setStack,
    theme,
    setTheme,
    toggleTheme,
    diffOnly,
    toggleDiffOnly,
    setDiffOnly,
    selectedNodeId: stageSelection.selectedNodeId,
    setSelectedNodeId,
    inspectorTab,
    setInspectorTab,
    mobileInspectorOpen,
    setMobileInspectorOpen,
    onboardingVisible,
    dismissOnboarding,
    showOnboarding,
  };
}
