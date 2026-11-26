import type { Edge, Node } from '@xyflow/react';
import type { DiffStatus, ThemeMode, ZoneKind } from '../../types/architecture';

export const DEFAULT_NODE_WIDTH = 176;
export const DEFAULT_NODE_HEIGHT = 58;
export const FLOW_STEP_INTERVAL_MS = 1500;

export interface MinimalNodeData extends Record<string, unknown> {
  readonly label: string;
  readonly techLabel: string;
  readonly status: DiffStatus;
  readonly diffOnly: boolean;
  readonly isSelected: boolean;
  readonly isFlowActive: boolean;
  readonly width: number;
  readonly height: number;
}

export interface ZoneNodeData extends Record<string, unknown> {
  readonly label: string;
  readonly kind: ZoneKind;
  readonly status: DiffStatus;
  readonly diffOnly: boolean;
}

export interface FlowEdgeData extends Record<string, unknown> {
  readonly status: DiffStatus;
  readonly diffOnly: boolean;
  readonly isActiveFlowEdge: boolean;
  readonly animatedByDefault: boolean;
  readonly edgeLabel?: string;
  readonly flowBadge?: string;
  readonly theme: ThemeMode;
}

export type MinimalFlowNode = Node<MinimalNodeData, 'minimalNode'>;
export type ZoneFlowNode = Node<ZoneNodeData, 'zoneNode'>;
export type CanvasNode = ZoneFlowNode | MinimalFlowNode;
export type ArchitectureFlowEdge = Edge<FlowEdgeData, 'flowEdge'>;
