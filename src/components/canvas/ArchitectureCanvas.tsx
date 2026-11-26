import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MarkerType,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type EdgeTypes,
  type NodeMouseHandler,
  type NodeTypes,
  type OnNodesChange,
  type XYPosition,
} from '@xyflow/react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type {
  FlowStep,
  LifecycleStage,
  NodeMetadata,
  StackId,
  StageNumber,
  ThemeMode,
} from '../../types/architecture';
import { FlowControlsBar } from './FlowControlsBar';
import { FlowEdge } from './FlowEdge';
import { MinimalNode } from './MinimalNode';
import {
  DEFAULT_NODE_HEIGHT,
  DEFAULT_NODE_WIDTH,
  FLOW_STEP_INTERVAL_MS,
  type ArchitectureFlowEdge,
  type CanvasNode,
  type MinimalFlowNode,
  type ZoneFlowNode,
} from './types';
import { ZoneNode } from './ZoneNode';

export interface ArchitectureCanvasProps {
  readonly stage: LifecycleStage;
  readonly nodeCatalog: Readonly<Record<string, NodeMetadata>>;
  readonly stack: StackId;
  readonly theme: ThemeMode;
  readonly diffOnly: boolean;
  readonly selectedNodeId: string | null;
  readonly onSelectNode: (nodeId: string) => void;
  readonly flowToggleSignal?: number;
}

interface PlaybackState {
  readonly scenarioId: string | null;
  readonly isPlaying: boolean;
  readonly stepIndex: number;
}

interface NodeOverridesState {
  readonly stage: StageNumber;
  readonly positions: Readonly<Record<string, XYPosition>>;
  readonly measured: Readonly<Record<string, { readonly width?: number; readonly height?: number }>>;
  readonly dragging: Readonly<Record<string, boolean>>;
}

const NODE_TYPES: NodeTypes = {
  minimalNode: MinimalNode,
  zoneNode: ZoneNode,
};

const EDGE_TYPES: EdgeTypes = {
  flowEdge: FlowEdge,
};

const FIT_VIEW_OPTIONS = {
  padding: 0.14,
  duration: 240,
} as const;

const ZOOM_DURATION_MS = 180;
const RESIZE_FIT_DEBOUNCE_MS = 120;

function createInitialPlayback(stage: LifecycleStage): PlaybackState {
  return {
    scenarioId: stage.flows[0]?.id ?? null,
    isPlaying: false,
    stepIndex: -1,
  };
}

function createEmptyOverrides(stageNumber: StageNumber): NodeOverridesState {
  return {
    stage: stageNumber,
    positions: {},
    measured: {},
    dragging: {},
  };
}

function resolveMarkerColor(
  isActiveFlowEdge: boolean,
  status: 'base' | 'new' | 'upgraded',
): string {
  if (isActiveFlowEdge) {
    return 'var(--flow-accent)';
  }
  if (status === 'new') {
    return 'var(--diff-new-border)';
  }
  if (status === 'upgraded') {
    return 'var(--diff-upgraded-border)';
  }
  return 'var(--edge-color)';
}

function ArchitectureCanvasInner({
  stage,
  nodeCatalog,
  stack,
  theme,
  diffOnly,
  selectedNodeId,
  onSelectNode,
  flowToggleSignal,
}: ArchitectureCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reactFlow = useReactFlow<CanvasNode, ArchitectureFlowEdge>();

  const [prevStageNumber, setPrevStageNumber] = useState<StageNumber>(stage.stage);
  const [prevToggleSignal, setPrevToggleSignal] = useState<number | undefined>(flowToggleSignal);
  const [playback, setPlayback] = useState<PlaybackState>(() => createInitialPlayback(stage));
  const [nodeOverrides, setNodeOverrides] = useState<NodeOverridesState>(() =>
    createEmptyOverrides(stage.stage),
  );

  // Synchronously reset playback and drag overrides when stage changes (avoids stale-frame flash).
  if (prevStageNumber !== stage.stage) {
    setPrevStageNumber(stage.stage);
    setPrevToggleSignal(flowToggleSignal);
    setPlayback(createInitialPlayback(stage));
    setNodeOverrides(createEmptyOverrides(stage.stage));
  } else if (prevToggleSignal !== flowToggleSignal) {
    setPrevToggleSignal(flowToggleSignal);
    if (flowToggleSignal !== undefined) {
      const targetScenario =
        stage.flows.find((flow) => flow.id === playback.scenarioId) ?? stage.flows[0] ?? null;
      if (targetScenario !== null && targetScenario.steps.length > 0) {
        setPlayback((prev) =>
          prev.isPlaying
            ? {
                scenarioId: targetScenario.id,
                isPlaying: false,
                stepIndex: -1,
              }
            : {
                scenarioId: targetScenario.id,
                isPlaying: true,
                stepIndex:
                  prev.stepIndex >= 0 && prev.stepIndex < targetScenario.steps.length
                    ? prev.stepIndex
                    : 0,
              },
        );
      }
    }
  }

  const activeScenario = useMemo(
    () =>
      stage.flows.find((scenario) => scenario.id === playback.scenarioId) ??
      stage.flows[0] ??
      null,
    [stage.flows, playback.scenarioId],
  );

  const activeScenarioId = activeScenario?.id ?? null;
  const activeScenarioStepCount = activeScenario?.steps.length ?? 0;

  const activeStep: FlowStep | null = useMemo(() => {
    if (
      activeScenario === null ||
      playback.stepIndex < 0 ||
      playback.stepIndex >= activeScenario.steps.length
    ) {
      return null;
    }
    return activeScenario.steps[playback.stepIndex] ?? null;
  }, [activeScenario, playback.stepIndex]);

  // Advance flow steps automatically while playing; always clean up interval on stop, stage change, or unmount.
  useEffect(() => {
    if (!playback.isPlaying || activeScenarioStepCount === 0) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setPlayback((prev) => {
        if (!prev.isPlaying) {
          return prev;
        }
        const nextIndex = prev.stepIndex < 0 ? 0 : (prev.stepIndex + 1) % activeScenarioStepCount;
        return {
          ...prev,
          stepIndex: nextIndex,
        };
      });
    }, FLOW_STEP_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [playback.isPlaying, activeScenarioId, activeScenarioStepCount, stage.stage]);

  const runSafeFitView = useCallback(() => {
    const container = containerRef.current;
    if (container === null) {
      return;
    }
    if (container.clientWidth === 0 || container.clientHeight === 0) {
      return;
    }
    if (typeof reactFlow.fitView !== 'function') {
      return;
    }
    void reactFlow.fitView(FIT_VIEW_OPTIONS);
  }, [reactFlow]);

  // Smooth fitView on stage transition (guarded cleanly for jsdom tests).
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      runSafeFitView();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [stage.stage, runSafeFitView]);

  // Smooth fitView on container resize with debounce and proper observer cleanup.
  useEffect(() => {
    const container = containerRef.current;
    if (container === null || typeof ResizeObserver === 'undefined') {
      return;
    }

    let debounceTimer: number | null = null;
    let lastWidth = container.clientWidth;
    let lastHeight = container.clientHeight;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry === undefined) {
        return;
      }
      const nextWidth = Math.round(entry.contentRect.width);
      const nextHeight = Math.round(entry.contentRect.height);
      if (nextWidth <= 0 || nextHeight <= 0) {
        return;
      }
      if (nextWidth === lastWidth && nextHeight === lastHeight) {
        return;
      }
      lastWidth = nextWidth;
      lastHeight = nextHeight;

      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
      }
      debounceTimer = window.setTimeout(() => {
        runSafeFitView();
      }, RESIZE_FIT_DEBOUNCE_MS);
    });

    observer.observe(container);

    return () => {
      observer.disconnect();
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
      }
    };
  }, [runSafeFitView]);

  const handleSelectScenario = useCallback((scenarioId: string) => {
    setPlayback({
      scenarioId,
      isPlaying: false,
      stepIndex: -1,
    });
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (activeScenario === null || activeScenario.steps.length === 0) {
      return;
    }
    setPlayback((prev) =>
      prev.isPlaying
        ? {
            scenarioId: activeScenario.id,
            isPlaying: false,
            stepIndex: -1,
          }
        : {
            scenarioId: activeScenario.id,
            isPlaying: true,
            stepIndex:
              prev.stepIndex >= 0 && prev.stepIndex < activeScenario.steps.length
                ? prev.stepIndex
                : 0,
          },
    );
  }, [activeScenario]);

  const handlePrevStep = useCallback(() => {
    if (activeScenario === null || activeScenario.steps.length === 0) {
      return;
    }
    const total = activeScenario.steps.length;
    setPlayback((prev) => ({
      scenarioId: activeScenario.id,
      isPlaying: false,
      stepIndex: prev.stepIndex <= 0 ? total - 1 : prev.stepIndex - 1,
    }));
  }, [activeScenario]);

  const handleNextStep = useCallback(() => {
    if (activeScenario === null || activeScenario.steps.length === 0) {
      return;
    }
    const total = activeScenario.steps.length;
    setPlayback((prev) => ({
      scenarioId: activeScenario.id,
      isPlaying: false,
      stepIndex: prev.stepIndex < 0 ? 0 : (prev.stepIndex + 1) % total,
    }));
  }, [activeScenario]);

  const onNodesChange: OnNodesChange<CanvasNode> = useCallback(
    (changes) => {
      const positionChanges = changes.getByType('position');
      const dimensionChanges = changes.getByType('dimensions');

      if (positionChanges.length === 0 && dimensionChanges.length === 0) {
        return;
      }

      setNodeOverrides((prev) => {
        const base = prev.stage === stage.stage ? prev : createEmptyOverrides(stage.stage);
        let nextPositions = base.positions;
        let nextDragging = base.dragging;
        let nextMeasured = base.measured;
        let changed = prev.stage !== stage.stage;

        for (const change of positionChanges) {
          if (change.position !== undefined) {
            const existing = nextPositions[change.id];
            if (
              existing === undefined ||
              existing.x !== change.position.x ||
              existing.y !== change.position.y
            ) {
              nextPositions = {
                ...nextPositions,
                [change.id]: change.position,
              };
              changed = true;
            }
          }
          if (change.dragging !== undefined && nextDragging[change.id] !== change.dragging) {
            nextDragging = {
              ...nextDragging,
              [change.id]: change.dragging,
            };
            changed = true;
          }
        }

        for (const change of dimensionChanges) {
          if (change.dimensions !== undefined) {
            const existing = nextMeasured[change.id];
            if (
              existing === undefined ||
              existing.width !== change.dimensions.width ||
              existing.height !== change.dimensions.height
            ) {
              nextMeasured = {
                ...nextMeasured,
                [change.id]: {
                  width: change.dimensions.width,
                  height: change.dimensions.height,
                },
              };
              changed = true;
            }
          }
        }

        if (!changed) {
          return prev;
        }

        return {
          stage: stage.stage,
          positions: nextPositions,
          measured: nextMeasured,
          dragging: nextDragging,
        };
      });
    },
    [stage.stage],
  );

  const nodes: CanvasNode[] = useMemo(() => {
    const activeOverrides =
      nodeOverrides.stage === stage.stage ? nodeOverrides : createEmptyOverrides(stage.stage);

    // Parent zone nodes MUST precede child minimal nodes in React Flow's nodes array.
    const zoneNodes: ZoneFlowNode[] = stage.zones.map((zone) => ({
      id: zone.id,
      type: 'zoneNode',
      position: { x: zone.x, y: zone.y },
      initialWidth: zone.width,
      initialHeight: zone.height,
      selectable: false,
      draggable: false,
      focusable: false,
      connectable: false,
      deletable: false,
      zIndex: -1,
      style: {
        width: zone.width,
        height: zone.height,
        pointerEvents: 'none',
        background: 'transparent',
        border: 'none',
        padding: 0,
      },
      data: {
        label: zone.label,
        kind: zone.kind,
        status: zone.status,
        diffOnly,
      },
    }));

    const minimalNodes: MinimalFlowNode[] = stage.nodes.map((placement) => {
      const metadata = nodeCatalog[placement.id];
      const label = metadata?.label ?? placement.id;
      const techLabel = metadata?.stackLabels[stack] ?? '—';
      const width = placement.width ?? DEFAULT_NODE_WIDTH;
      const height = placement.height ?? DEFAULT_NODE_HEIGHT;
      const isSelected = selectedNodeId === placement.id;
      const isFlowActive =
        activeStep !== null &&
        (activeStep.fromNodeId === placement.id || activeStep.toNodeId === placement.id);

      const position = activeOverrides.positions[placement.id] ?? {
        x: placement.x,
        y: placement.y,
      };
      const measured = activeOverrides.measured[placement.id];
      const dragging = activeOverrides.dragging[placement.id] ?? false;

      return {
        id: placement.id,
        type: 'minimalNode',
        position,
        initialWidth: width,
        initialHeight: height,
        measured,
        dragging,
        parentId: placement.parentZoneId,
        extent: placement.parentZoneId !== undefined ? 'parent' : undefined,
        selected: isSelected,
        draggable: true,
        selectable: true,
        connectable: false,
        deletable: false,
        zIndex: isSelected || isFlowActive ? 12 : 2,
        ariaLabel: `${label} (${techLabel})`,
        data: {
          label,
          techLabel,
          status: placement.status,
          diffOnly,
          isSelected,
          isFlowActive,
          width,
          height,
        },
      };
    });

    return [...zoneNodes, ...minimalNodes];
  }, [stage, nodeCatalog, stack, diffOnly, selectedNodeId, activeStep, nodeOverrides]);

  const edges: ArchitectureFlowEdge[] = useMemo(
    () =>
      stage.edges.map((edge) => {
        const isActiveFlowEdge = activeStep !== null && activeStep.edgeId === edge.id;
        const markerColor = resolveMarkerColor(isActiveFlowEdge, edge.status);

        return {
          id: edge.id,
          type: 'flowEdge',
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle,
          targetHandle: edge.targetHandle,
          selectable: false,
          deletable: false,
          focusable: false,
          zIndex: isActiveFlowEdge ? 20 : edge.status === 'new' ? 10 : 1,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 14,
            height: 14,
            color: markerColor,
          },
          data: {
            status: edge.status,
            diffOnly,
            isActiveFlowEdge,
            animatedByDefault: edge.animatedByDefault ?? false,
            edgeLabel: edge.label,
            flowBadge: isActiveFlowEdge ? activeStep?.badge : undefined,
            theme,
          },
        };
      }),
    [stage.edges, activeStep, diffOnly, theme],
  );

  const handleNodeClick: NodeMouseHandler<CanvasNode> = useCallback(
    (_event, node) => {
      if (node.type === 'minimalNode') {
        onSelectNode(node.id);
      }
    },
    [onSelectNode],
  );

  const handleZoomIn = useCallback(() => {
    if (typeof reactFlow.zoomIn === 'function') {
      void reactFlow.zoomIn({ duration: ZOOM_DURATION_MS });
    }
  }, [reactFlow]);

  const handleZoomOut = useCallback(() => {
    if (typeof reactFlow.zoomOut === 'function') {
      void reactFlow.zoomOut({ duration: ZOOM_DURATION_MS });
    }
  }, [reactFlow]);

  const handleFitViewClick = useCallback(() => {
    if (typeof reactFlow.fitView === 'function') {
      void reactFlow.fitView(FIT_VIEW_OPTIONS);
    }
  }, [reactFlow]);

  return (
    <div
      ref={containerRef}
      data-testid="architecture-canvas"
      data-theme={theme}
      data-stage={stage.stage}
      className="canvas-grid-bg relative w-full h-full min-h-0 overflow-hidden"
    >
      <div className="w-full h-full pb-[88px]">
        <ReactFlow<CanvasNode, ArchitectureFlowEdge>
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onNodeClick={handleNodeClick}
        fitView
        fitViewOptions={FIT_VIEW_OPTIONS}
        minZoom={0.2}
        maxZoom={1.75}
        nodesDraggable
        nodesConnectable={false}
        edgesReconnectable={false}
        elementsSelectable
        deleteKeyCode={null}
        panActivationKeyCode={null}
        proOptions={{ hideAttribution: true }}
      >
        <Panel position="top-right" className="m-3">
          <div
            role="toolbar"
            aria-label="Điều khiển thu phóng sơ đồ"
            className="flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--border-strong)',
              borderRadius: 'var(--radius)',
            }}
          >
            <button
              type="button"
              aria-label="Phóng to sơ đồ"
              title="Phóng to sơ đồ"
              onClick={handleZoomIn}
              className="inline-flex items-center justify-center w-8 h-8 cursor-pointer transition-colors hover:text-[var(--flow-accent)]"
              style={{
                color: 'var(--ink-primary)',
                borderBottomWidth: '1px',
                borderBottomStyle: 'solid',
                borderBottomColor: 'var(--border-subtle)',
              }}
            >
              <ZoomIn size={15} aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Thu nhỏ sơ đồ"
              title="Thu nhỏ sơ đồ"
              onClick={handleZoomOut}
              className="inline-flex items-center justify-center w-8 h-8 cursor-pointer transition-colors hover:text-[var(--flow-accent)]"
              style={{
                color: 'var(--ink-primary)',
                borderBottomWidth: '1px',
                borderBottomStyle: 'solid',
                borderBottomColor: 'var(--border-subtle)',
              }}
            >
              <ZoomOut size={15} aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Căn vừa khung hình"
              title="Căn vừa khung hình"
              onClick={handleFitViewClick}
              className="inline-flex items-center justify-center w-8 h-8 cursor-pointer transition-colors hover:text-[var(--flow-accent)]"
              style={{
                color: 'var(--ink-primary)',
              }}
            >
              <Maximize2 size={14} aria-hidden="true" />
            </button>
          </div>
        </Panel>
      </ReactFlow>
      </div>

      <FlowControlsBar
        flows={stage.flows}
        activeScenarioId={activeScenarioId}
        isPlaying={playback.isPlaying}
        currentStepIndex={playback.stepIndex}
        onSelectScenario={handleSelectScenario}
        onTogglePlay={handleTogglePlay}
        onPrevStep={handlePrevStep}
        onNextStep={handleNextStep}
      />
    </div>
  );
}

export function ArchitectureCanvas(props: ArchitectureCanvasProps) {
  return (
    <ReactFlowProvider>
      <ArchitectureCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
