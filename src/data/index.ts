import type { LifecycleStage } from '../types/architecture';

export { STACK_PRESETS, STACK_PRESETS_BY_ID } from './stacks';
export { NODE_CATALOG } from './nodes';
export { LIFECYCLE_STAGES, STAGES_BY_NUMBER } from './stages';

export interface StageDiffCounts {
  readonly newCount: number;
  readonly upgradedCount: number;
}

export function getStageDiffCounts(stage: LifecycleStage): StageDiffCounts {
  let newCount = 0;
  let upgradedCount = 0;

  for (const placement of stage.nodes) {
    if (placement.status === 'new') {
      newCount += 1;
    } else if (placement.status === 'upgraded') {
      upgradedCount += 1;
    }
  }

  return { newCount, upgradedCount };
}
