import { memo } from 'react';
import type { NodeProps } from '@xyflow/react';
import type { ZoneKind } from '../../types/architecture';
import type { ZoneFlowNode } from './types';

interface ZoneThemeTokens {
  readonly border: string;
  readonly background: string;
}

const ZONE_TOKENS: Readonly<Record<ZoneKind, ZoneThemeTokens>> = {
  'build-time': {
    border: 'var(--zone-build-border)',
    background: 'var(--zone-build-bg)',
  },
  runtime: {
    border: 'var(--zone-runtime-border)',
    background: 'var(--zone-runtime-bg)',
  },
  edge: {
    border: 'var(--zone-edge-border)',
    background: 'var(--zone-edge-bg)',
  },
  observability: {
    border: 'var(--zone-ops-border)',
    background: 'var(--zone-ops-bg)',
  },
};

function ZoneNodeComponent({ id, data }: NodeProps<ZoneFlowNode>) {
  const tokens = ZONE_TOKENS[data.kind];
  const isDimmed = data.diffOnly && data.status === 'base';

  return (
    <div
      data-testid={`zone-node-${id}`}
      data-zone-kind={data.kind}
      data-status={data.status}
      className="w-full h-full relative select-none"
      style={{
        pointerEvents: 'none',
        borderWidth: '1px',
        borderStyle: 'dashed',
        borderColor: tokens.border,
        backgroundColor: tokens.background,
        borderRadius: 'var(--radius)',
        opacity: isDimmed ? 0.42 : 1,
        transition: 'opacity 140ms ease, border-color 140ms ease',
      }}
    >
      <div
        className="inline-flex items-center gap-1.5 px-2.5 max-w-full"
        style={{
          height: '24px',
          maxHeight: '28px',
          pointerEvents: 'none',
        }}
      >
        <span
          className="truncate uppercase font-semibold tracking-[0.08em]"
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '10px',
            lineHeight: '24px',
            color: tokens.border,
          }}
        >
          {data.label}
        </span>

        {data.status === 'new' && (
          <span
            data-testid={`zone-badge-${id}`}
            className="diff-badge diff-badge--new shrink-0 !px-1 !py-0 !text-[9px] leading-[15px]"
          >
            MỚI
          </span>
        )}
      </div>
    </div>
  );
}

export const ZoneNode = memo(ZoneNodeComponent);
ZoneNode.displayName = 'ZoneNode';
