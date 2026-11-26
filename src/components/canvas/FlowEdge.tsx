import { memo, useEffect, useState } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react';
import type { ArchitectureFlowEdge } from './types';

function readPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function usePrefersReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    readPrefersReducedMotion,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => {
        mediaQuery.removeEventListener('change', handleChange);
      };
    }

    mediaQuery.addListener(handleChange);
    return () => {
      mediaQuery.removeListener(handleChange);
    };
  }, []);

  return prefersReducedMotion;
}

function FlowEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  data,
}: EdgeProps<ArchitectureFlowEdge>) {
  const prefersReducedMotion = usePrefersReducedMotion();

  const status = data?.status ?? 'base';
  const diffOnly = data?.diffOnly ?? false;
  const isActiveFlowEdge = data?.isActiveFlowEdge ?? false;
  const animatedByDefault = data?.animatedByDefault ?? false;
  const edgeLabel = data?.edgeLabel;
  const flowBadge = data?.flowBadge;
  const theme = data?.theme ?? 'dark-telemetry';

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: theme === 'swiss-blueprint' ? 0 : 6,
  });

  const isDimmed = diffOnly && status === 'base' && !isActiveFlowEdge;
  const opacity = isDimmed ? 0.18 : 1;

  let strokeColor = 'var(--edge-color)';
  let strokeWidth = 1.4;
  let strokeDasharray: string | undefined;

  if (isActiveFlowEdge) {
    strokeColor = 'var(--flow-accent)';
    strokeWidth = prefersReducedMotion ? 2.5 : 2.2;
  } else if (status === 'new') {
    strokeColor = 'var(--diff-new-border)';
    strokeWidth = 1.75;
    strokeDasharray = '5 4';
  } else if (status === 'upgraded') {
    strokeColor = 'var(--diff-upgraded-border)';
    strokeWidth = 1.75;
  }

  const useAnimatedDash =
    !prefersReducedMotion && (isActiveFlowEdge || (animatedByDefault && !isDimmed));

  const pillText = isActiveFlowEdge && flowBadge ? flowBadge : edgeLabel;

  return (
    <g
      data-testid={`flow-edge-${id}`}
      data-active={isActiveFlowEdge ? 'true' : 'false'}
      data-dimmed={isDimmed ? 'true' : 'false'}
      style={{ opacity, transition: 'opacity 140ms ease' }}
    >
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        className={useAnimatedDash ? 'edge-flow-dash' : undefined}
        style={{
          stroke: strokeColor,
          strokeWidth,
          strokeDasharray: useAnimatedDash ? undefined : strokeDasharray,
          transition: 'stroke 140ms ease, stroke-width 140ms ease',
        }}
      />

      {isActiveFlowEdge && !prefersReducedMotion && (
        <circle
          r={4.5}
          fill="var(--flow-accent)"
          stroke="var(--bg-canvas)"
          strokeWidth={1.5}
          data-testid={`flow-packet-${id}`}
        >
          <animateMotion
            dur="1.15s"
            repeatCount="indefinite"
            path={edgePath}
            keyPoints="0;1"
            keyTimes="0;1"
            calcMode="linear"
          />
        </circle>
      )}

      {isActiveFlowEdge && prefersReducedMotion && (
        <circle
          cx={labelX}
          cy={labelY}
          r={4.5}
          fill="var(--flow-accent)"
          stroke="var(--bg-canvas)"
          strokeWidth={1.5}
          data-testid={`flow-packet-static-${id}`}
        />
      )}

      {pillText !== undefined && pillText.length > 0 && (
        <EdgeLabelRenderer>
          <div
            data-testid={`flow-edge-label-${id}`}
            className="nodrag nopan"
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              zIndex: isActiveFlowEdge ? 30 : status === 'new' ? 15 : 5,
              pointerEvents: 'none',
              opacity,
              backgroundColor: isActiveFlowEdge ? 'var(--flow-accent)' : 'var(--bg-surface)',
              color: isActiveFlowEdge ? '#FFFFFF' : 'var(--ink-muted)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: isActiveFlowEdge ? 'var(--flow-accent)' : 'var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              fontFamily: 'var(--font-mono)',
              fontSize: '9.5px',
              fontWeight: isActiveFlowEdge ? 600 : 500,
              lineHeight: '1.25',
              padding: '1px 4px',
              whiteSpace: 'nowrap',
              transition: 'opacity 140ms ease, background-color 140ms ease, border-color 140ms ease',
            }}
          >
            {pillText}
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  );
}

export const FlowEdge = memo(FlowEdgeComponent);
FlowEdge.displayName = 'FlowEdge';
