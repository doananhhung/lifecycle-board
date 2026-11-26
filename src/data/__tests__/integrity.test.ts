import { describe, expect, it } from 'vitest';
import {
  LIFECYCLE_STAGES,
  NODE_CATALOG,
  STACK_PRESETS,
  STACK_PRESETS_BY_ID,
  STAGES_BY_NUMBER,
  getStageDiffCounts,
} from '../index';
import {
  STACK_IDS,
  STAGE_NUMBERS,
  type StageNodePlacement,
  type StageZone,
} from '../../types/architecture';

const DEFAULT_NODE_WIDTH = 176;
const DEFAULT_NODE_HEIGHT = 58;

interface Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function getAbsoluteNodeRect(
  placement: StageNodePlacement,
  zonesById: ReadonlyMap<string, StageZone>,
): Rect {
  const width = placement.width ?? DEFAULT_NODE_WIDTH;
  const height = placement.height ?? DEFAULT_NODE_HEIGHT;
  const parentZone =
    placement.parentZoneId !== undefined
      ? zonesById.get(placement.parentZoneId)
      : undefined;
  const left = (parentZone?.x ?? 0) + placement.x;
  const top = (parentZone?.y ?? 0) + placement.y;
  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
  };
}

describe('stack presets integrity', () => {
  it('defines all 3 stack presets in order and maps them by id', () => {
    expect(STACK_PRESETS).toHaveLength(STACK_IDS.length);
    expect(STACK_PRESETS.map((preset) => preset.id)).toEqual(STACK_IDS);

    for (const stackId of STACK_IDS) {
      const preset = STACK_PRESETS_BY_ID[stackId];
      expect(preset).toBeDefined();
      expect(preset.id).toBe(stackId);
      expect(preset.name.trim().length).toBeGreaterThan(0);
      expect(preset.shortLabel.trim().length).toBeGreaterThan(0);
      expect(preset.description.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('node catalog integrity', () => {
  it('defines complete Vietnamese metadata, stackLabels, and config snippets for all 3 stacks', () => {
    const entries = Object.entries(NODE_CATALOG);
    expect(entries.length).toBeGreaterThanOrEqual(19);

    for (const [catalogKey, node] of entries) {
      expect(node.id).toBe(catalogKey);
      expect(node.label.trim().length).toBeGreaterThan(0);
      expect(node.role.trim().length).toBeGreaterThan(10);
      expect(node.problemSolved.trim().length).toBeGreaterThan(10);
      expect(STAGE_NUMBERS).toContain(node.firstStage);

      for (const stackId of STACK_IDS) {
        const stackLabel = node.stackLabels[stackId];
        expect(stackLabel.trim().length).toBeGreaterThan(0);

        const snippet = node.snippets[stackId];
        expect(snippet.filename.trim().length).toBeGreaterThan(0);
        expect(snippet.language.trim().length).toBeGreaterThan(0);
        const lines = snippet.code.trim().split('\n');
        expect(lines.length).toBeGreaterThanOrEqual(6);
        expect(lines.length).toBeLessThanOrEqual(18);
      }
    }
  });

  it('references every NODE_CATALOG entry across the 8 lifecycle stages', () => {
    const usedIds = new Set<string>();
    for (const stage of LIFECYCLE_STAGES) {
      for (const placement of stage.nodes) {
        usedIds.add(placement.id);
      }
    }

    for (const catalogId of Object.keys(NODE_CATALOG)) {
      expect(usedIds.has(catalogId)).toBe(true);
    }
  });
});

describe('lifecycle stages graph & geometry integrity', () => {
  it('contains exact 8 stages numbered 1..8 with non-empty Vietnamese metadata and index map', () => {
    expect(LIFECYCLE_STAGES).toHaveLength(8);
    expect(LIFECYCLE_STAGES.map((stage) => stage.stage)).toEqual(STAGE_NUMBERS);

    for (const stage of LIFECYCLE_STAGES) {
      expect(STAGES_BY_NUMBER[stage.stage]).toBe(stage);
      expect(stage.title.trim().length).toBeGreaterThan(0);
      expect(stage.shortTitle.trim().length).toBeGreaterThan(0);
      expect(stage.subtitle.trim().length).toBeGreaterThan(0);
      expect(stage.bottleneckSolved.trim().length).toBeGreaterThan(10);
      expect(stage.diffSummary.trim().length).toBeGreaterThan(0);
    }
  });

  it('validates all nodes exist in NODE_CATALOG, have unique IDs per stage, and align with firstStage & upgradeNotes', () => {
    for (const stage of LIFECYCLE_STAGES) {
      const seenNodeIds = new Set<string>();

      for (const placement of stage.nodes) {
        expect(seenNodeIds.has(placement.id)).toBe(false);
        seenNodeIds.add(placement.id);

        const metadata = NODE_CATALOG[placement.id];
        expect(metadata).toBeDefined();

        if (placement.status === 'new') {
          expect(metadata.firstStage).toBe(stage.stage);
        }

        if (placement.status === 'upgraded') {
          const note = metadata.upgradeNotes?.[stage.stage];
          expect(typeof note).toBe('string');
          expect((note ?? '').trim().length).toBeGreaterThan(10);
        }
      }
    }
  });

  it('validates all edges connect existing nodes with unique edge IDs and no self-loops', () => {
    for (const stage of LIFECYCLE_STAGES) {
      const nodeIds = new Set(stage.nodes.map((node) => node.id));
      const edgeIds = new Set<string>();

      expect(stage.edges.length).toBeGreaterThanOrEqual(1);

      for (const edge of stage.edges) {
        expect(edgeIds.has(edge.id)).toBe(false);
        edgeIds.add(edge.id);
        expect(nodeIds.has(edge.source)).toBe(true);
        expect(nodeIds.has(edge.target)).toBe(true);
        expect(edge.source).not.toBe(edge.target);
      }
    }
  });

  it('validates all flow scenarios reference existing edges with matching forward source/target nodes', () => {
    for (const stage of LIFECYCLE_STAGES) {
      expect(stage.flows.length).toBeGreaterThanOrEqual(1);
      const edgesById = new Map(stage.edges.map((edge) => [edge.id, edge]));
      const flowIds = new Set<string>();

      for (const flow of stage.flows) {
        expect(flowIds.has(flow.id)).toBe(false);
        flowIds.add(flow.id);
        expect(flow.label.trim().length).toBeGreaterThan(0);
        expect(flow.description.trim().length).toBeGreaterThan(0);
        expect(flow.steps.length).toBeGreaterThanOrEqual(1);

        for (const step of flow.steps) {
          const edge = edgesById.get(step.edgeId);
          expect(edge).toBeDefined();
          expect(step.fromNodeId).toBe(edge?.source);
          expect(step.toNodeId).toBe(edge?.target);
          expect(step.narration.trim().length).toBeGreaterThan(10);
        }
      }
    }
  });

  it('validates parent zones, strict child padding bounds, zero overlapping nodes, and zero overlapping zones', () => {
    for (const stage of LIFECYCLE_STAGES) {
      const zonesById = new Map<string, StageZone>();
      for (const zone of stage.zones) {
        expect(zonesById.has(zone.id)).toBe(false);
        zonesById.set(zone.id, zone);
        expect(zone.label.trim().length).toBeGreaterThan(0);
        expect(zone.width).toBeGreaterThan(200);
        expect(zone.height).toBeGreaterThan(100);
      }

      // Zero overlapping zones
      for (let i = 0; i < stage.zones.length; i += 1) {
        for (let j = i + 1; j < stage.zones.length; j += 1) {
          const a = stage.zones[i];
          const b = stage.zones[j];
          expect(
            rectsOverlap(
              { left: a.x, top: a.y, right: a.x + a.width, bottom: a.y + a.height },
              { left: b.x, top: b.y, right: b.x + b.width, bottom: b.y + b.height },
            ),
          ).toBe(false);
        }
      }

      // Child padding strictly inside parent zone & standalone nodes outside all zones
      for (const placement of stage.nodes) {
        const width = placement.width ?? DEFAULT_NODE_WIDTH;
        const height = placement.height ?? DEFAULT_NODE_HEIGHT;

        if (placement.parentZoneId !== undefined) {
          const parentZone = zonesById.get(placement.parentZoneId);
          expect(parentZone).toBeDefined();
          if (parentZone !== undefined) {
            expect(placement.x).toBeGreaterThanOrEqual(20);
            expect(placement.y).toBeGreaterThanOrEqual(42);
            expect(placement.x + width).toBeLessThanOrEqual(parentZone.width - 20);
            expect(placement.y + height).toBeLessThanOrEqual(parentZone.height - 20);
          }
        } else {
          const standaloneRect: Rect = {
            left: placement.x,
            top: placement.y,
            right: placement.x + width,
            bottom: placement.y + height,
          };
          for (const zone of stage.zones) {
            expect(
              rectsOverlap(standaloneRect, {
                left: zone.x,
                top: zone.y,
                right: zone.x + zone.width,
                bottom: zone.y + zone.height,
              }),
            ).toBe(false);
          }
        }
      }

      // Zero overlapping nodes & minimum breathing room (h-gap >= 64px, v-gap >= 32px)
      for (let i = 0; i < stage.nodes.length; i += 1) {
        for (let j = i + 1; j < stage.nodes.length; j += 1) {
          const aRect = getAbsoluteNodeRect(stage.nodes[i], zonesById);
          const bRect = getAbsoluteNodeRect(stage.nodes[j], zonesById);
          expect(rectsOverlap(aRect, bRect)).toBe(false);

          const verticallyAligned = aRect.top < bRect.bottom && aRect.bottom > bRect.top;
          if (verticallyAligned) {
            const hGap = Math.max(bRect.left - aRect.right, aRect.left - bRect.right);
            expect(hGap).toBeGreaterThanOrEqual(64);
          }

          const horizontallyAligned = aRect.left < bRect.right && aRect.right > bRect.left;
          if (horizontallyAligned) {
            const vGap = Math.max(bRect.top - aRect.bottom, aRect.top - bRect.bottom);
            expect(vGap).toBeGreaterThanOrEqual(32);
          }
        }
      }
    }
  });

  it('ensures Stages 5..8 clearly separate build-time and runtime zones (and Stage 8 adds observability)', () => {
    for (const stageNumber of [5, 6, 7, 8] as const) {
      const stage = STAGES_BY_NUMBER[stageNumber];
      const zoneKinds = new Set(stage.zones.map((zone) => zone.kind));
      expect(zoneKinds.has('build-time')).toBe(true);
      expect(zoneKinds.has('runtime')).toBe(true);
    }

    const stage8Kinds = new Set(STAGES_BY_NUMBER[8].zones.map((zone) => zone.kind));
    expect(stage8Kinds.has('observability')).toBe(true);
    expect(stage8Kinds.has('edge')).toBe(true);
  });

  it('validates all stage metrics are integers in [0, 100] and opsComplexity strictly increases from Stage 1 to 8', () => {
    let previousOps = -1;

    for (const stage of LIFECYCLE_STAGES) {
      const values = [
        stage.metrics.throughput,
        stage.metrics.reliability,
        stage.metrics.latencyScore,
        stage.metrics.opsComplexity,
      ];

      for (const value of values) {
        expect(Number.isInteger(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      }

      expect(stage.metrics.opsComplexity).toBeGreaterThan(previousOps);
      previousOps = stage.metrics.opsComplexity;
    }
  });

  it('computes accurate diff counts via getStageDiffCounts across all stages', () => {
    const expectedCounts: Readonly<
      Record<number, { readonly newCount: number; readonly upgradedCount: number }>
    > = {
      1: { newCount: 2, upgradedCount: 0 },
      2: { newCount: 2, upgradedCount: 1 },
      3: { newCount: 1, upgradedCount: 1 },
      4: { newCount: 2, upgradedCount: 2 },
      5: { newCount: 3, upgradedCount: 1 },
      6: { newCount: 2, upgradedCount: 1 },
      7: { newCount: 3, upgradedCount: 2 },
      8: { newCount: 4, upgradedCount: 2 },
    };

    for (const stage of LIFECYCLE_STAGES) {
      expect(getStageDiffCounts(stage)).toEqual(expectedCounts[stage.stage]);
    }
  });
});
