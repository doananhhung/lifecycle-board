export type ThemeMode = 'dark-telemetry' | 'swiss-blueprint';

export type StackId = 'node' | 'python' | 'go';

export type StageNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type DiffStatus = 'base' | 'new' | 'upgraded';

export type InspectorTab = 'role' | 'config';

export type ZoneKind = 'build-time' | 'runtime' | 'edge' | 'observability';

export type NodeLayer =
  | 'client'
  | 'edge'
  | 'app'
  | 'cache'
  | 'async'
  | 'data'
  | 'build'
  | 'ops';

export interface StackPreset {
  readonly id: StackId;
  readonly name: string;
  readonly shortLabel: string;
  readonly description: string;
}

export interface ConfigSnippet {
  readonly filename: string;
  readonly language: string;
  readonly code: string;
  readonly caption?: string;
}

export interface NodeMetadata {
  readonly id: string;
  readonly label: string;
  readonly layer: NodeLayer;
  readonly firstStage: StageNumber;
  readonly role: string;
  readonly problemSolved: string;
  readonly stackLabels: Readonly<Record<StackId, string>>;
  readonly snippets: Readonly<Record<StackId, ConfigSnippet>>;
  readonly upgradeNotes?: Readonly<Partial<Record<StageNumber, string>>>;
}

export interface StageZone {
  readonly id: string;
  readonly label: string;
  readonly kind: ZoneKind;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly status: DiffStatus;
}

export interface StageNodePlacement {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width?: number;
  readonly height?: number;
  readonly status: DiffStatus;
  readonly parentZoneId?: string;
}

export interface StageEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly label?: string;
  readonly status: DiffStatus;
  readonly animatedByDefault?: boolean;
  readonly sourceHandle?: string;
  readonly targetHandle?: string;
}

export interface FlowStep {
  readonly edgeId: string;
  readonly fromNodeId: string;
  readonly toNodeId: string;
  readonly narration: string;
  readonly badge?: string;
}

export interface FlowScenario {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly steps: readonly FlowStep[];
}

export interface StageMetrics {
  readonly throughput: number;
  readonly reliability: number;
  readonly latencyScore: number;
  readonly opsComplexity: number;
}

export interface LifecycleStage {
  readonly stage: StageNumber;
  readonly title: string;
  readonly shortTitle: string;
  readonly subtitle: string;
  readonly bottleneckSolved: string;
  readonly diffSummary: string;
  readonly zones: readonly StageZone[];
  readonly nodes: readonly StageNodePlacement[];
  readonly edges: readonly StageEdge[];
  readonly flows: readonly FlowScenario[];
  readonly metrics: StageMetrics;
}

export const STAGE_NUMBERS: readonly StageNumber[] = [1, 2, 3, 4, 5, 6, 7, 8];

export const STACK_IDS: readonly StackId[] = ['node', 'python', 'go'];

export const THEME_MODES: readonly ThemeMode[] = ['dark-telemetry', 'swiss-blueprint'];
