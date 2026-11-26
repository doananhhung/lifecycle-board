import { act, fireEvent, render, screen } from '@testing-library/react';
import { Position, ReactFlowProvider } from '@xyflow/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LifecycleStage, NodeMetadata, StackId } from '../../../types/architecture';
import { ArchitectureCanvas, FlowEdge } from '../index';
import { FLOW_STEP_INTERVAL_MS } from '../types';

const FIXTURE_NODE_CATALOG: Readonly<Record<string, NodeMetadata>> = {
  browser: {
    id: 'browser',
    label: 'Browser Client',
    layer: 'client',
    firstStage: 1,
    role: 'Gửi yêu cầu HTTP từ trình duyệt người dùng.',
    problemSolved: 'Điểm khởi phát tương tác người dùng cuối.',
    stackLabels: {
      node: 'Web Browser',
      python: 'Web Browser',
      go: 'Web Browser',
    },
    snippets: {
      node: { filename: 'fetch.ts', language: 'ts', code: 'fetch("/api/items");' },
      python: { filename: 'fetch.ts', language: 'ts', code: 'fetch("/api/items");' },
      go: { filename: 'fetch.ts', language: 'ts', code: 'fetch("/api/items");' },
    },
  },
  'backend-api': {
    id: 'backend-api',
    label: 'Backend API',
    layer: 'app',
    firstStage: 2,
    role: 'Xử lý nghiệp vụ và điều phối đọc/ghi dữ liệu.',
    problemSolved: 'Tách biệt logic bảo mật khỏi frontend.',
    stackLabels: {
      node: 'Node.js / Express',
      python: 'Python / FastAPI',
      go: 'Go / Gin',
    },
    snippets: {
      node: { filename: 'server.ts', language: 'ts', code: 'app.get("/api", handler);' },
      python: { filename: 'main.py', language: 'python', code: '@app.get("/api")' },
      go: { filename: 'main.go', language: 'go', code: 'r.GET("/api", handler)' },
    },
  },
  'redis-cache': {
    id: 'redis-cache',
    label: 'Redis Cache',
    layer: 'cache',
    firstStage: 3,
    role: 'Lưu kết quả truy vấn nóng trên RAM.',
    problemSolved: 'Giảm tải DB và hạ độ trễ phản hồi.',
    stackLabels: {
      node: 'Redis 7 (ioredis)',
      python: 'Redis 7 (redis-py)',
      go: 'Redis 7 (go-redis)',
    },
    snippets: {
      node: { filename: 'cache.ts', language: 'ts', code: 'await redis.get(key);' },
      python: { filename: 'cache.py', language: 'python', code: 'await redis.get(key)' },
      go: { filename: 'cache.go', language: 'go', code: 'rdb.Get(ctx, key)' },
    },
  },
  postgres: {
    id: 'postgres',
    label: 'PostgreSQL DB',
    layer: 'data',
    firstStage: 2,
    role: 'Lưu trữ dữ liệu quan hệ bền vững.',
    problemSolved: 'Đảm bảo toàn vẹn giao dịch cho nhiều người dùng.',
    stackLabels: {
      node: 'PostgreSQL 16',
      python: 'PostgreSQL 16',
      go: 'PostgreSQL 16',
    },
    snippets: {
      node: { filename: 'schema.sql', language: 'sql', code: 'SELECT 1;' },
      python: { filename: 'schema.sql', language: 'sql', code: 'SELECT 1;' },
      go: { filename: 'schema.sql', language: 'sql', code: 'SELECT 1;' },
    },
  },
};

const FIXTURE_STAGE_3: LifecycleStage = {
  stage: 3,
  title: 'Tăng tốc với Cache',
  shortTitle: 'Cache',
  subtitle: 'Thêm tầng Redis Cache-Aside trước cơ sở dữ liệu.',
  bottleneckSolved: 'Truy vấn đọc lặp lại gây nghẽn DB.',
  diffSummary: '+1 MỚI · ↑1 NÂNG CẤP',
  zones: [
    {
      id: 'zone-runtime',
      label: 'DOCKER NETWORK',
      kind: 'runtime',
      x: 240,
      y: 20,
      width: 640,
      height: 260,
      status: 'new',
    },
  ],
  nodes: [
    { id: 'browser', x: 20, y: 120, status: 'base' },
    { id: 'backend-api', x: 30, y: 95, status: 'upgraded', parentZoneId: 'zone-runtime' },
    { id: 'redis-cache', x: 260, y: 48, status: 'new', parentZoneId: 'zone-runtime' },
    { id: 'postgres', x: 260, y: 158, status: 'base', parentZoneId: 'zone-runtime' },
  ],
  edges: [
    {
      id: 'e-browser-api',
      source: 'browser',
      target: 'backend-api',
      label: 'HTTPS',
      status: 'base',
    },
    {
      id: 'e-api-redis',
      source: 'backend-api',
      target: 'redis-cache',
      label: 'GET / SET',
      status: 'new',
      sourceHandle: 'right',
      targetHandle: 'left',
    },
    {
      id: 'e-api-db',
      source: 'backend-api',
      target: 'postgres',
      label: 'SQL',
      status: 'base',
      sourceHandle: 'bottom',
      targetHandle: 'left',
    },
  ],
  flows: [
    {
      id: 'cache-hit',
      label: 'Cache Hit',
      description: 'Dữ liệu có sẵn trong Redis nên không cần gọi DB.',
      steps: [
        {
          edgeId: 'e-browser-api',
          fromNodeId: 'browser',
          toNodeId: 'backend-api',
          narration: 'Trình duyệt gửi yêu cầu GET tới Backend API.',
          badge: 'GET',
        },
        {
          edgeId: 'e-api-redis',
          fromNodeId: 'backend-api',
          toNodeId: 'redis-cache',
          narration: 'Backend đọc trực tiếp từ Redis Cache và trả về ngay.',
          badge: 'HIT',
        },
      ],
    },
    {
      id: 'cache-miss',
      label: 'Cache Miss',
      description: 'Miss tại Redis nên Backend phải truy vấn PostgreSQL.',
      steps: [
        {
          edgeId: 'e-browser-api',
          fromNodeId: 'browser',
          toNodeId: 'backend-api',
          narration: 'Request đi vào Backend API để tra cứu dữ liệu.',
        },
        {
          edgeId: 'e-api-redis',
          fromNodeId: 'backend-api',
          toNodeId: 'redis-cache',
          narration: 'Kiểm tra Redis không thấy khóa (Cache Miss).',
          badge: 'MISS',
        },
        {
          edgeId: 'e-api-db',
          fromNodeId: 'backend-api',
          toNodeId: 'postgres',
          narration: 'Backend truy vấn PostgreSQL rồi nạp lại vào Redis.',
          badge: 'SQL',
        },
      ],
    },
  ],
  metrics: {
    throughput: 50,
    reliability: 48,
    latencyScore: 72,
    opsComplexity: 34,
  },
};

const FIXTURE_STAGE_4: LifecycleStage = {
  ...FIXTURE_STAGE_3,
  stage: 4,
  title: 'Xử lý bất đồng bộ',
  shortTitle: 'Async',
  flows: [
    {
      id: 'async-job',
      label: 'Async Background Job',
      description: 'Đẩy tác vụ nặng vào hàng đợi.',
      steps: [
        {
          edgeId: 'e-browser-api',
          fromNodeId: 'browser',
          toNodeId: 'backend-api',
          narration: 'Client gửi tác vụ xuất báo cáo và nhận HTTP 202.',
          badge: '202',
        },
      ],
    },
  ],
};

describe('ArchitectureCanvas', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders minimal nodes with active stack labels and updates when stack changes (node -> python -> go)', () => {
    const onSelectNode = vi.fn();
    const { rerender } = render(
      <ArchitectureCanvas
        stage={FIXTURE_STAGE_3}
        nodeCatalog={FIXTURE_NODE_CATALOG}
        stack="node"
        theme="dark-telemetry"
        diffOnly={false}
        selectedNodeId="backend-api"
        onSelectNode={onSelectNode}
      />,
    );

    expect(screen.getByTestId('zone-node-zone-runtime')).toBeInTheDocument();
    expect(screen.getByText('DOCKER NETWORK')).toBeInTheDocument();
    expect(screen.getByTestId('zone-badge-zone-runtime')).toHaveTextContent('MỚI');

    expect(screen.getByTestId('node-tech-backend-api')).toHaveTextContent('Node.js / Express');
    expect(screen.getByTestId('node-tech-redis-cache')).toHaveTextContent('Redis 7 (ioredis)');

    const nextStacks: readonly [StackId, string, string][] = [
      ['python', 'Python / FastAPI', 'Redis 7 (redis-py)'],
      ['go', 'Go / Gin', 'Redis 7 (go-redis)'],
    ];

    for (const [nextStack, expectedApi, expectedRedis] of nextStacks) {
      rerender(
        <ArchitectureCanvas
          stage={FIXTURE_STAGE_3}
          nodeCatalog={FIXTURE_NODE_CATALOG}
          stack={nextStack}
          theme="swiss-blueprint"
          diffOnly={false}
          selectedNodeId="backend-api"
          onSelectNode={onSelectNode}
        />,
      );

      expect(screen.getByTestId('architecture-canvas')).toHaveAttribute(
        'data-theme',
        'swiss-blueprint',
      );
      expect(screen.getByTestId('node-tech-backend-api')).toHaveTextContent(expectedApi);
      expect(screen.getByTestId('node-tech-redis-cache')).toHaveTextContent(expectedRedis);
    }
  });

  it('renders MỚI and UP badges and dims base nodes when diffOnly is true', () => {
    const { rerender } = render(
      <ArchitectureCanvas
        stage={FIXTURE_STAGE_3}
        nodeCatalog={FIXTURE_NODE_CATALOG}
        stack="node"
        theme="dark-telemetry"
        diffOnly={true}
        selectedNodeId="redis-cache"
        onSelectNode={vi.fn()}
      />,
    );

    expect(screen.getByTestId('node-badge-redis-cache')).toHaveTextContent('+ MỚI');
    expect(screen.getByTestId('node-badge-backend-api')).toHaveTextContent('↑ UP');
    expect(screen.queryByTestId('node-badge-browser')).not.toBeInTheDocument();
    expect(screen.queryByTestId('node-badge-postgres')).not.toBeInTheDocument();

    expect(screen.getByTestId('minimal-node-browser')).toHaveAttribute('data-dimmed', 'true');
    expect(screen.getByTestId('minimal-node-postgres')).toHaveAttribute('data-dimmed', 'true');
    expect(screen.getByTestId('minimal-node-redis-cache')).toHaveAttribute('data-dimmed', 'false');
    expect(screen.getByTestId('minimal-node-backend-api')).toHaveAttribute('data-dimmed', 'false');
    expect(screen.getByTestId('minimal-node-redis-cache')).toHaveAttribute('data-selected', 'true');

    // Selecting a base node keeps it un-dimmed even when diffOnly is true.
    rerender(
      <ArchitectureCanvas
        stage={FIXTURE_STAGE_3}
        nodeCatalog={FIXTURE_NODE_CATALOG}
        stack="node"
        theme="dark-telemetry"
        diffOnly={true}
        selectedNodeId="browser"
        onSelectNode={vi.fn()}
      />,
    );

    expect(screen.getByTestId('minimal-node-browser')).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('minimal-node-browser')).toHaveAttribute('data-dimmed', 'false');
    expect(screen.getByTestId('minimal-node-postgres')).toHaveAttribute('data-dimmed', 'true');
  });

  it('triggers onSelectNode when a minimal node is clicked', () => {
    const onSelectNode = vi.fn();

    render(
      <ArchitectureCanvas
        stage={FIXTURE_STAGE_3}
        nodeCatalog={FIXTURE_NODE_CATALOG}
        stack="node"
        theme="dark-telemetry"
        diffOnly={false}
        selectedNodeId={null}
        onSelectNode={onSelectNode}
      />,
    );

    fireEvent.click(screen.getByTestId('minimal-node-redis-cache'));
    expect(onSelectNode).toHaveBeenCalledTimes(1);
    expect(onSelectNode).toHaveBeenCalledWith('redis-cache');
  });

  it('switches scenarios, advances through flow steps, and stops cleanly on stop or stage change', () => {
    vi.useFakeTimers();
    const onSelectNode = vi.fn();

    const { rerender } = render(
      <ArchitectureCanvas
        stage={FIXTURE_STAGE_3}
        nodeCatalog={FIXTURE_NODE_CATALOG}
        stack="node"
        theme="dark-telemetry"
        diffOnly={false}
        selectedNodeId="redis-cache"
        onSelectNode={onSelectNode}
      />,
    );

    // Default scenario is Cache Hit (0/2 idle)
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('0/2');

    // Switch to Cache Miss scenario (3 steps)
    fireEvent.click(screen.getByRole('button', { name: 'Cache Miss' }));
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('0/3');

    // Start flow playback -> immediately enters step 1/3
    fireEvent.click(screen.getByRole('button', { name: '▶ Chạy luồng' }));
    expect(screen.getByRole('button', { name: '■ Dừng' })).toBeInTheDocument();
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('1/3');
    expect(screen.getByTestId('flow-step-narration')).toHaveTextContent(
      'Request đi vào Backend API để tra cứu dữ liệu.',
    );
    expect(screen.getByTestId('minimal-node-browser')).toHaveAttribute('data-flow-active', 'true');
    expect(screen.getByTestId('minimal-node-backend-api')).toHaveAttribute(
      'data-flow-active',
      'true',
    );

    // Advance timer -> step 2/3
    act(() => {
      vi.advanceTimersByTime(FLOW_STEP_INTERVAL_MS);
    });
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('2/3');
    expect(screen.getByTestId('flow-step-narration')).toHaveTextContent(
      'Kiểm tra Redis không thấy khóa (Cache Miss).',
    );
    expect(screen.getByTestId('minimal-node-redis-cache')).toHaveAttribute(
      'data-flow-active',
      'true',
    );

    // Advance timer -> step 3/3
    act(() => {
      vi.advanceTimersByTime(FLOW_STEP_INTERVAL_MS);
    });
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('3/3');
    expect(screen.getByTestId('flow-step-narration')).toHaveTextContent(
      'Backend truy vấn PostgreSQL rồi nạp lại vào Redis.',
    );

    // Stop playback manually -> returns cleanly to idle 0/3
    fireEvent.click(screen.getByRole('button', { name: '■ Dừng' }));
    expect(screen.getByRole('button', { name: '▶ Chạy luồng' })).toBeInTheDocument();
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('0/3');
    expect(screen.getByTestId('minimal-node-postgres')).toHaveAttribute(
      'data-flow-active',
      'false',
    );

    // Play again via flowToggleSignal (Space key contract), then switch stage -> auto-resets cleanly
    rerender(
      <ArchitectureCanvas
        stage={FIXTURE_STAGE_3}
        nodeCatalog={FIXTURE_NODE_CATALOG}
        stack="node"
        theme="dark-telemetry"
        diffOnly={false}
        selectedNodeId="redis-cache"
        onSelectNode={onSelectNode}
        flowToggleSignal={1}
      />,
    );
    expect(screen.getByRole('button', { name: '■ Dừng' })).toBeInTheDocument();
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('1/3');

    rerender(
      <ArchitectureCanvas
        stage={FIXTURE_STAGE_4}
        nodeCatalog={FIXTURE_NODE_CATALOG}
        stack="node"
        theme="dark-telemetry"
        diffOnly={false}
        selectedNodeId="redis-cache"
        onSelectNode={onSelectNode}
        flowToggleSignal={1}
      />,
    );

    expect(screen.getByRole('button', { name: '▶ Chạy luồng' })).toBeInTheDocument();
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('0/1');

    // Flushing pending RAF and advancing interval duration confirms no leaked playback interval remains.
    act(() => {
      vi.advanceTimersByTime(FLOW_STEP_INTERVAL_MS * 2);
    });
    expect(screen.getByRole('button', { name: '▶ Chạy luồng' })).toBeInTheDocument();
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('0/1');
    expect(vi.getTimerCount()).toBe(0);

    // Returning to previous stage stays cleanly reset to stopped state.
    rerender(
      <ArchitectureCanvas
        stage={FIXTURE_STAGE_3}
        nodeCatalog={FIXTURE_NODE_CATALOG}
        stack="node"
        theme="dark-telemetry"
        diffOnly={false}
        selectedNodeId="redis-cache"
        onSelectNode={onSelectNode}
        flowToggleSignal={1}
      />,
    );
    expect(screen.getByRole('button', { name: '▶ Chạy luồng' })).toBeInTheDocument();
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('0/2');
  });

  it('cleans up active playback timers on unmount', () => {
    vi.useFakeTimers();

    const { unmount } = render(
      <ArchitectureCanvas
        stage={FIXTURE_STAGE_3}
        nodeCatalog={FIXTURE_NODE_CATALOG}
        stack="node"
        theme="dark-telemetry"
        diffOnly={false}
        selectedNodeId="redis-cache"
        onSelectNode={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '▶ Chạy luồng' }));
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('supports manual prev/next step controls and renders accessible Vietnamese zoom toolbar', () => {
    render(
      <ArchitectureCanvas
        stage={FIXTURE_STAGE_3}
        nodeCatalog={FIXTURE_NODE_CATALOG}
        stack="node"
        theme="dark-telemetry"
        diffOnly={false}
        selectedNodeId={null}
        onSelectNode={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Phóng to sơ đồ' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thu nhỏ sơ đồ' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Căn vừa khung hình' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Bước tiếp theo' }));
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('1/2');

    fireEvent.click(screen.getByRole('button', { name: 'Bước trước' }));
    expect(screen.getByTestId('flow-step-progress')).toHaveTextContent('2/2');
  });
});

describe('FlowEdge', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders animated packet dot on active flow edge and dims base edges in diffOnly mode', () => {
    const { rerender } = render(
      <ReactFlowProvider>
        <svg>
          <FlowEdge
            id="edge-active"
            source="browser"
            target="backend-api"
            sourceX={0}
            sourceY={40}
            targetX={200}
            targetY={40}
            sourcePosition={Position.Right}
            targetPosition={Position.Left}
            data={{
              status: 'base',
              diffOnly: true,
              isActiveFlowEdge: true,
              animatedByDefault: false,
              edgeLabel: 'HTTPS',
              flowBadge: 'GET',
              theme: 'dark-telemetry',
            }}
          />
        </svg>
      </ReactFlowProvider>,
    );

    const activeGroup = screen.getByTestId('flow-edge-edge-active');
    expect(activeGroup).toHaveAttribute('data-active', 'true');
    expect(activeGroup).toHaveAttribute('data-dimmed', 'false');
    expect(screen.getByTestId('flow-packet-edge-active')).toBeInTheDocument();
    expect(activeGroup.querySelector('animateMotion')).not.toBeNull();

    // Base non-active edge dims cleanly to opacity 0.18 when diffOnly is enabled.
    rerender(
      <ReactFlowProvider>
        <svg>
          <FlowEdge
            id="edge-dimmed"
            source="browser"
            target="backend-api"
            sourceX={0}
            sourceY={40}
            targetX={200}
            targetY={40}
            sourcePosition={Position.Right}
            targetPosition={Position.Left}
            data={{
              status: 'base',
              diffOnly: true,
              isActiveFlowEdge: false,
              animatedByDefault: false,
              edgeLabel: 'HTTPS',
              theme: 'dark-telemetry',
            }}
          />
        </svg>
      </ReactFlowProvider>,
    );

    const dimmedGroup = screen.getByTestId('flow-edge-edge-dimmed');
    expect(dimmedGroup).toHaveAttribute('data-dimmed', 'true');
    expect(dimmedGroup).toHaveStyle({ opacity: '0.18' });
    expect(screen.queryByTestId('flow-packet-edge-dimmed')).not.toBeInTheDocument();
  });

  it('respects prefers-reduced-motion by rendering a static highlight dot instead of animateMotion', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    }));

    render(
      <ReactFlowProvider>
        <svg>
          <FlowEdge
            id="edge-reduced"
            source="browser"
            target="backend-api"
            sourceX={0}
            sourceY={40}
            targetX={200}
            targetY={40}
            sourcePosition={Position.Right}
            targetPosition={Position.Left}
            data={{
              status: 'new',
              diffOnly: false,
              isActiveFlowEdge: true,
              animatedByDefault: false,
              edgeLabel: 'GET',
              theme: 'swiss-blueprint',
            }}
          />
        </svg>
      </ReactFlowProvider>,
    );

    const reducedGroup = screen.getByTestId('flow-edge-edge-reduced');
    expect(screen.getByTestId('flow-packet-static-edge-reduced')).toBeInTheDocument();
    expect(reducedGroup.querySelector('animateMotion')).toBeNull();
  });
});
