import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArchitectureCanvas } from './components/canvas';
import { MetricsBar, OnboardingHint, StageStepper, TopBar } from './components/chrome';
import { NodeInspector } from './components/inspector';
import {
  LIFECYCLE_STAGES,
  NODE_CATALOG,
  STACK_PRESETS,
  STACK_PRESETS_BY_ID,
  STAGES_BY_NUMBER,
  getStageDiffCounts,
} from './data';
import { useBoardState } from './state/useBoardState';
import type { StageNumber } from './types/architecture';

const MOBILE_INSPECTOR_BREAKPOINT_PX = 1024;

function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable || target.contentEditable === 'true') {
    return true;
  }
  const tagName = target.tagName;
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT';
}

export default function App() {
  const board = useBoardState({ stagesByNumber: STAGES_BY_NUMBER });
  const {
    stage,
    setStage,
    nextStage,
    prevStage,
    stack,
    setStack,
    theme,
    toggleTheme,
    diffOnly,
    toggleDiffOnly,
    selectedNodeId,
    setSelectedNodeId,
    inspectorTab,
    setInspectorTab,
    mobileInspectorOpen,
    setMobileInspectorOpen,
    onboardingVisible,
    dismissOnboarding,
    showOnboarding,
  } = board;

  const [flowToggleSignal, setFlowToggleSignal] = useState<number>(0);

  const currentStage = STAGES_BY_NUMBER[stage];
  const diffCounts = useMemo(() => getStageDiffCounts(currentStage), [currentStage]);
  const activeStackPreset = STACK_PRESETS_BY_ID[stack];

  const selectedPlacement = useMemo(
    () =>
      selectedNodeId === null
        ? null
        : (currentStage.nodes.find((placement) => placement.id === selectedNodeId) ?? null),
    [selectedNodeId, currentStage.nodes],
  );

  const selectedNode = useMemo(
    () => (selectedNodeId === null ? null : (NODE_CATALOG[selectedNodeId] ?? null)),
    [selectedNodeId],
  );

  const handleSelectStage = useCallback(
    (targetStage: StageNumber) => {
      setStage(targetStage);
    },
    [setStage],
  );

  const handleSelectNode = useCallback(
    (nodeId: string) => {
      setSelectedNodeId(nodeId);
      if (typeof window !== 'undefined' && window.innerWidth < MOBILE_INSPECTOR_BREAKPOINT_PX) {
        setMobileInspectorOpen(true);
      }
    },
    [setSelectedNodeId, setMobileInspectorOpen],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isEditableEventTarget(event.target)) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        prevStage();
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        nextStage();
        return;
      }

      if (event.key === ' ' || event.code === 'Space') {
        event.preventDefault();
        setFlowToggleSignal((prev) => prev + 1);
        return;
      }

      if (event.key === 'Escape') {
        if (mobileInspectorOpen) {
          event.preventDefault();
          setMobileInspectorOpen(false);
        } else if (onboardingVisible) {
          event.preventDefault();
          dismissOnboarding();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    prevStage,
    nextStage,
    mobileInspectorOpen,
    setMobileInspectorOpen,
    onboardingVisible,
    dismissOnboarding,
  ]);

  return (
    <div
      data-theme={theme}
      className="h-dvh w-full flex flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--ink-primary)]"
    >
      <TopBar
        stacks={STACK_PRESETS}
        activeStack={stack}
        onSelectStack={setStack}
        theme={theme}
        onToggleTheme={toggleTheme}
        diffOnly={diffOnly}
        onToggleDiffOnly={toggleDiffOnly}
        onShowOnboarding={showOnboarding}
      />

      <StageStepper
        stages={LIFECYCLE_STAGES}
        activeStage={stage}
        onSelectStage={handleSelectStage}
        onPrevStage={prevStage}
        onNextStage={nextStage}
        newCount={diffCounts.newCount}
        upgradedCount={diffCounts.upgradedCount}
      />

      <OnboardingHint visible={onboardingVisible} onDismiss={dismissOnboarding} />

      <main className="flex-1 min-h-0 flex flex-col lg:flex-row relative overflow-hidden">
        <div className="flex-1 min-w-0 min-h-0 h-full">
          <ArchitectureCanvas
            stage={currentStage}
            nodeCatalog={NODE_CATALOG}
            stack={stack}
            theme={theme}
            diffOnly={diffOnly}
            selectedNodeId={selectedNodeId}
            onSelectNode={handleSelectNode}
            flowToggleSignal={flowToggleSignal}
          />
        </div>

        <NodeInspector
          node={selectedNode}
          placement={selectedPlacement}
          stage={stage}
          stack={stack}
          stackName={activeStackPreset.name}
          activeTab={inspectorTab}
          onChangeTab={setInspectorTab}
          mobileOpen={mobileInspectorOpen}
          onMobileOpenChange={setMobileInspectorOpen}
        />
      </main>

      <MetricsBar metrics={currentStage.metrics} stage={stage} />
    </div>
  );
}
