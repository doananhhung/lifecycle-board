import { memo, type CSSProperties } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { MinimalFlowNode } from './types';

const HIDDEN_HANDLE_STYLE: CSSProperties = {
  opacity: 0,
  pointerEvents: 'none',
  width: 4,
  height: 4,
  border: 'none',
  background: 'transparent',
};

function MinimalNodeComponent({ id, data, selected }: NodeProps<MinimalFlowNode>) {
  const isSelected = data.isSelected || selected;
  const isDimmed = data.diffOnly && data.status === 'base' && !isSelected && !data.isFlowActive;

  const cardStyle: CSSProperties = {
    width: data.width,
    minHeight: data.height,
    borderRadius: 'var(--radius)',
    backgroundColor: 'var(--node-fill)',
    color: 'var(--ink-primary)',
    opacity: isDimmed ? 0.28 : 1,
  };

  if (data.isFlowActive) {
    cardStyle.borderColor = 'var(--flow-accent)';
    cardStyle.outline = '1px solid var(--flow-accent)';
    cardStyle.outlineOffset = '0px';
  } else if (isSelected) {
    cardStyle.borderColor = 'var(--node-border-active)';
    cardStyle.outline = '1px solid var(--node-border-active)';
    cardStyle.outlineOffset = '0px';
  } else if (data.diffOnly && data.status === 'new') {
    cardStyle.borderColor = 'var(--diff-new-border)';
  } else if (data.diffOnly && data.status === 'upgraded') {
    cardStyle.borderColor = 'var(--diff-upgraded-border)';
  }

  return (
    <div
      data-testid={`minimal-node-${id}`}
      data-node-id={id}
      data-status={data.status}
      data-selected={isSelected ? 'true' : 'false'}
      data-dimmed={isDimmed ? 'true' : 'false'}
      data-flow-active={data.isFlowActive ? 'true' : 'false'}
      className={[
        'node-card-minimal relative flex flex-col justify-center px-2.5 py-2 cursor-pointer select-none',
        isSelected ? 'is-selected' : '',
        isDimmed ? 'is-dimmed' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={cardStyle}
    >
      {/* Primary cardinal handles (left target and right source appear first for default edge connections) */}
      <Handle
        id="left"
        type="target"
        position={Position.Left}
        isConnectable={false}
      />
      <Handle
        id="right"
        type="source"
        position={Position.Right}
        isConnectable={false}
      />
      <Handle
        id="top"
        type="target"
        position={Position.Top}
        isConnectable={false}
      />
      <Handle
        id="bottom"
        type="source"
        position={Position.Bottom}
        isConnectable={false}
      />

      {/* Paired non-visual handles so directional edges using any cardinal source/target id connect cleanly */}
      <Handle
        id="top"
        type="source"
        position={Position.Top}
        isConnectable={false}
        style={HIDDEN_HANDLE_STYLE}
      />
      <Handle
        id="left"
        type="source"
        position={Position.Left}
        isConnectable={false}
        style={HIDDEN_HANDLE_STYLE}
      />
      <Handle
        id="bottom"
        type="target"
        position={Position.Bottom}
        isConnectable={false}
        style={HIDDEN_HANDLE_STYLE}
      />
      <Handle
        id="right"
        type="target"
        position={Position.Right}
        isConnectable={false}
        style={HIDDEN_HANDLE_STYLE}
      />

      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <span
          className="text-[12px] font-semibold leading-tight tracking-[-0.01em] truncate"
          style={{ color: 'var(--ink-primary)' }}
          title={data.label}
        >
          {data.label}
        </span>

        {data.status === 'new' && (
          <span
            data-testid={`node-badge-${id}`}
            className="diff-badge diff-badge--new shrink-0 !px-1.5 !py-[1px] !text-[10px] leading-tight"
          >
            + MỚI
          </span>
        )}

        {data.status === 'upgraded' && (
          <span
            data-testid={`node-badge-${id}`}
            className="diff-badge diff-badge--upgraded shrink-0 !px-1.5 !py-[1px] !text-[10px] leading-tight"
          >
            ↑ UP
          </span>
        )}
      </div>

      <p
        data-testid={`node-tech-${id}`}
        className="mt-1 mb-0 truncate text-[11px] leading-tight"
        style={{
          fontFamily: 'var(--font-mono)',
          color: 'var(--ink-muted)',
        }}
        title={data.techLabel}
      >
        {data.techLabel}
      </p>
    </div>
  );
}

export const MinimalNode = memo(MinimalNodeComponent);
MinimalNode.displayName = 'MinimalNode';
