import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CodeSnippetView, NodeInspector } from '..';
import type {
  ConfigSnippet,
  NodeMetadata,
  StageNodePlacement,
} from '../../../types/architecture';

const BACKEND_NODE_FIXTURE: NodeMetadata = {
  id: 'backend-api',
  label: 'Backend API',
  layer: 'app',
  firstStage: 2,
  role: 'Tiếp nhận HTTP request, xác thực người dùng và điều phối nghiệp vụ trung tâm.',
  problemSolved: 'Tách biệt logic nhạy cảm khỏi trình duyệt và chuẩn hóa truy cập dữ liệu.',
  stackLabels: {
    node: 'Node.js / Express',
    python: 'Python / FastAPI',
    go: 'Go / Gin',
  },
  snippets: {
    node: {
      filename: 'src/cache/redis-cache.ts',
      language: 'ts',
      code: 'export async function getCachedProfile(id: string) {\n  return redis.get(`profile:${id}`);\n}',
      caption: 'Mẫu Cache-Aside với Node.js & Redis client.',
    },
    python: {
      filename: 'app/cache/redis_cache.py',
      language: 'py',
      code: 'async def get_cached_profile(user_id: str):\n    return await redis.get(f"profile:{user_id}")',
      caption: 'Mẫu Cache-Aside với Python FastAPI & Redis.',
    },
    go: {
      filename: 'internal/cache/redis_cache.go',
      language: 'go',
      code: 'func GetCachedProfile(ctx context.Context, id string) (string, error) {\n\treturn rdb.Get(ctx, "profile:"+id).Result()\n}',
      caption: 'Mẫu Cache-Aside với Go Gin & go-redis.',
    },
  },
  upgradeNotes: {
    3: 'Tích hợp chiến lược Cache-Aside đọc Redis trước khi truy vấn PostgreSQL.',
    6: 'Nhân bản chạy song song nhiều replica phía sau Nginx Load Balancer.',
  },
};

const UPGRADED_PLACEMENT: StageNodePlacement = {
  id: 'backend-api',
  x: 240,
  y: 120,
  status: 'upgraded',
};

const NEW_PLACEMENT: StageNodePlacement = {
  id: 'backend-api',
  x: 240,
  y: 120,
  status: 'new',
};

const BASE_PLACEMENT: StageNodePlacement = {
  id: 'backend-api',
  x: 240,
  y: 120,
  status: 'base',
};

const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

function restoreClipboard(): void {
  if (originalClipboardDescriptor !== undefined) {
    Object.defineProperty(navigator, 'clipboard', originalClipboardDescriptor);
  } else {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
  }
}

describe('NodeInspector', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    restoreClipboard();
  });

  it('renders focused role view, diff badges, first stage, and conditional upgrade notes', () => {
    const onChangeTab = vi.fn();
    const onMobileOpenChange = vi.fn();

    const { rerender } = render(
      <NodeInspector
        node={BACKEND_NODE_FIXTURE}
        placement={UPGRADED_PLACEMENT}
        stage={3}
        stack="node"
        stackName="Node.js / TS"
        activeTab="role"
        onChangeTab={onChangeTab}
        mobileOpen={false}
        onMobileOpenChange={onMobileOpenChange}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Backend API' })).toBeInTheDocument();
    expect(screen.getByText('Node.js / Express')).toBeInTheDocument();
    expect(screen.getByText('NÂNG CẤP')).toBeInTheDocument();
    expect(screen.getByText('Vai trò cốt lõi')).toBeInTheDocument();
    expect(screen.getByText(BACKEND_NODE_FIXTURE.role)).toBeInTheDocument();
    expect(screen.getByText('Vấn đề giải quyết')).toBeInTheDocument();
    expect(screen.getByText(BACKEND_NODE_FIXTURE.problemSolved)).toBeInTheDocument();
    expect(screen.getByText('Vòng 2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Nâng cấp tại Vòng 3' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Tích hợp chiến lược Cache-Aside đọc Redis trước khi truy vấn PostgreSQL.',
      ),
    ).toBeInTheDocument();

    // Stage 2 with NEW status & no upgrade note for stage 2
    rerender(
      <NodeInspector
        node={BACKEND_NODE_FIXTURE}
        placement={NEW_PLACEMENT}
        stage={2}
        stack="node"
        stackName="Node.js / TS"
        activeTab="role"
        onChangeTab={onChangeTab}
        mobileOpen={false}
        onMobileOpenChange={onMobileOpenChange}
      />,
    );

    expect(screen.getByText('MỚI')).toBeInTheDocument();
    expect(screen.queryByText(/Nâng cấp tại Vòng/i)).not.toBeInTheDocument();

    // Stage 4 with BASE status hides diff badge
    rerender(
      <NodeInspector
        node={BACKEND_NODE_FIXTURE}
        placement={BASE_PLACEMENT}
        stage={4}
        stack="node"
        stackName="Node.js / TS"
        activeTab="role"
        onChangeTab={onChangeTab}
        mobileOpen={false}
        onMobileOpenChange={onMobileOpenChange}
      />,
    );

    expect(screen.queryByText('MỚI')).not.toBeInTheDocument();
    expect(screen.queryByText('NÂNG CẤP')).not.toBeInTheDocument();
  });

  it('switches between Vai trò and Config tabs and updates snippet + tech pill when stack changes', async () => {
    const user = userEvent.setup();
    const onChangeTab = vi.fn();
    const onMobileOpenChange = vi.fn();

    const { rerender } = render(
      <NodeInspector
        node={BACKEND_NODE_FIXTURE}
        placement={UPGRADED_PLACEMENT}
        stage={3}
        stack="node"
        stackName="Node.js / TS"
        activeTab="role"
        onChangeTab={onChangeTab}
        mobileOpen={false}
        onMobileOpenChange={onMobileOpenChange}
      />,
    );

    const configTab = screen.getByRole('tab', { name: 'Config' });
    await user.click(configTab);
    expect(onChangeTab).toHaveBeenCalledWith('config');

    rerender(
      <NodeInspector
        node={BACKEND_NODE_FIXTURE}
        placement={UPGRADED_PLACEMENT}
        stage={3}
        stack="node"
        stackName="Node.js / TS"
        activeTab="config"
        onChangeTab={onChangeTab}
        mobileOpen={false}
        onMobileOpenChange={onMobileOpenChange}
      />,
    );

    expect(screen.getByText('src/cache/redis-cache.ts')).toBeInTheDocument();
    expect(screen.getByText(/getCachedProfile/)).toBeInTheDocument();
    expect(screen.getByText('Node.js / TS')).toBeInTheDocument();

    // Switch stack to Python
    rerender(
      <NodeInspector
        node={BACKEND_NODE_FIXTURE}
        placement={UPGRADED_PLACEMENT}
        stage={3}
        stack="python"
        stackName="Python"
        activeTab="config"
        onChangeTab={onChangeTab}
        mobileOpen={false}
        onMobileOpenChange={onMobileOpenChange}
      />,
    );

    expect(screen.getByText('Python / FastAPI')).toBeInTheDocument();
    expect(screen.getByText('app/cache/redis_cache.py')).toBeInTheDocument();
    expect(screen.getByText(/get_cached_profile/)).toBeInTheDocument();
    expect(screen.getByText('Python')).toBeInTheDocument();

    // Switch stack to Go
    rerender(
      <NodeInspector
        node={BACKEND_NODE_FIXTURE}
        placement={UPGRADED_PLACEMENT}
        stage={3}
        stack="go"
        stackName="Go"
        activeTab="config"
        onChangeTab={onChangeTab}
        mobileOpen={false}
        onMobileOpenChange={onMobileOpenChange}
      />,
    );

    expect(screen.getByText('Go / Gin')).toBeInTheDocument();
    expect(screen.getByText('internal/cache/redis_cache.go')).toBeInTheDocument();
    expect(screen.getByText(/GetCachedProfile/)).toBeInTheDocument();
    expect(screen.getByText('Go')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Vai trò' }));
    expect(onChangeTab).toHaveBeenCalledWith('role');
  });

  it('renders concise Vietnamese empty state when node is null', () => {
    render(
      <NodeInspector
        node={null}
        placement={null}
        stage={1}
        stack="node"
        stackName="Node.js / TS"
        activeTab="role"
        onChangeTab={vi.fn()}
        mobileOpen={false}
        onMobileOpenChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Chưa chọn thành phần' })).toBeInTheDocument();
    expect(screen.getByText(/Chọn bất kỳ thành phần nào trên sơ đồ kiến trúc/i)).toBeInTheDocument();
  });

  it('toggles mobile bottom sheet via floating trigger bar, close button, and backdrop', async () => {
    const user = userEvent.setup();
    const onMobileOpenChange = vi.fn();

    const { rerender } = render(
      <NodeInspector
        node={BACKEND_NODE_FIXTURE}
        placement={NEW_PLACEMENT}
        stage={2}
        stack="node"
        stackName="Node.js / TS"
        activeTab="role"
        onChangeTab={vi.fn()}
        mobileOpen={false}
        onMobileOpenChange={onMobileOpenChange}
      />,
    );

    const openTrigger = screen.getByRole('button', { name: /Xem chi tiết: Backend API/i });
    await user.click(openTrigger);
    expect(onMobileOpenChange).toHaveBeenCalledWith(true);

    rerender(
      <NodeInspector
        node={BACKEND_NODE_FIXTURE}
        placement={NEW_PLACEMENT}
        stage={2}
        stack="node"
        stackName="Node.js / TS"
        activeTab="role"
        onChangeTab={vi.fn()}
        mobileOpen={true}
        onMobileOpenChange={onMobileOpenChange}
      />,
    );

    expect(screen.queryByRole('button', { name: /Xem chi tiết: Backend API/i })).not.toBeInTheDocument();

    const closeButton = screen.getByRole('button', { name: 'Đóng bảng chi tiết' });
    await user.click(closeButton);
    expect(onMobileOpenChange).toHaveBeenCalledWith(false);

    const backdrop = screen.getByTestId('inspector-mobile-backdrop');
    await user.click(backdrop);
    expect(onMobileOpenChange).toHaveBeenLastCalledWith(false);
    expect(onMobileOpenChange).toHaveBeenCalledTimes(3);
  });
});

describe('CodeSnippetView', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    restoreClipboard();
  });

  const SNIPPET_FIXTURE: ConfigSnippet = {
    filename: 'Dockerfile',
    language: 'dockerfile',
    code: 'FROM node:20-alpine AS builder\nWORKDIR /app\nCOPY . .\nRUN npm run build',
    caption: 'Multi-stage Dockerfile giảm kích thước image sản phẩm.',
  };

  it('copies snippet code via navigator.clipboard.writeText and shows "Đã sao chép" for 1.8s', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const { unmount } = render(
      <CodeSnippetView snippet={SNIPPET_FIXTURE} stackLabel="Node.js / TS" />,
    );

    expect(screen.getByText('Dockerfile')).toBeInTheDocument();
    expect(screen.getByText('dockerfile')).toBeInTheDocument();
    expect(screen.getByText(SNIPPET_FIXTURE.caption ?? '')).toBeInTheDocument();

    const copyButton = screen.getByRole('button', { name: 'Sao chép' });
    await act(async () => {
      fireEvent.click(copyButton);
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledWith(SNIPPET_FIXTURE.code);
    expect(screen.getByRole('button', { name: 'Đã sao chép' })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1799);
    });
    expect(screen.getByRole('button', { name: 'Đã sao chép' })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByRole('button', { name: 'Sao chép' })).toBeInTheDocument();

    // Verify unmount cleans up pending timer cleanly
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sao chép' }));
      await Promise.resolve();
    });
    expect(screen.getByRole('button', { name: 'Đã sao chép' })).toBeInTheDocument();
    unmount();
    expect(() => {
      vi.advanceTimersByTime(2000);
    }).not.toThrow();
  });

  it('displays explicit error feedback when Clipboard API is unavailable or rejects', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });

    const { rerender } = render(
      <CodeSnippetView snippet={SNIPPET_FIXTURE} stackLabel="Node.js / TS" />,
    );

    await user.click(screen.getByRole('button', { name: 'Sao chép' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Không thể sao chép/i);

    const failingWrite = vi
      .fn<(text: string) => Promise<void>>()
      .mockRejectedValue(new Error('Permission denied'));
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: failingWrite },
    });

    rerender(
      <CodeSnippetView
        snippet={{ ...SNIPPET_FIXTURE, code: 'FROM python:3.12-slim' }}
        stackLabel="Python"
      />,
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sao chép' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Permission denied/i);
  });
});
