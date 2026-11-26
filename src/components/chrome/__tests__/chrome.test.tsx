import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MetricsBar, OnboardingHint, StageStepper, TopBar } from '..';
import {
  STAGE_NUMBERS,
  type LifecycleStage,
  type StackPreset,
  type StageMetrics,
  type StageNumber,
} from '../../../types/architecture';

const STACK_FIXTURES: readonly StackPreset[] = [
  {
    id: 'node',
    name: 'Node.js / TypeScript',
    shortLabel: 'Node.js',
    description: 'React + Express + BullMQ',
  },
  {
    id: 'python',
    name: 'Python',
    shortLabel: 'Python',
    description: 'React + FastAPI + Celery',
  },
  {
    id: 'go',
    name: 'Go',
    shortLabel: 'Go',
    description: 'React + Gin + Asynq',
  },
];

const SHORT_TITLES: Readonly<Record<StageNumber, string>> = {
  1: 'Static FE',
  2: 'Fullstack',
  3: 'Cache',
  4: 'Async Queue',
  5: 'Container',
  6: 'Proxy & LB',
  7: 'Auto Deploy',
  8: 'Observability',
};

const STAGE_FIXTURES: readonly LifecycleStage[] = STAGE_NUMBERS.map((stage) => ({
  stage,
  title: `Vòng ${stage} — ${SHORT_TITLES[stage]}`,
  shortTitle: SHORT_TITLES[stage],
  subtitle: `Mô tả ngắn vòng ${stage}`,
  bottleneckSolved: `Giải quyết nút cổ chai số ${stage} của hệ thống web.`,
  diffSummary: `+${stage} MỚI`,
  zones: [],
  nodes: [],
  edges: [],
  flows: [],
  metrics: {
    throughput: 10 + stage * 10,
    reliability: 15 + stage * 10,
    latencyScore: 20 + stage * 9,
    opsComplexity: 5 + stage * 10,
  },
}));

describe('TopBar', () => {
  it('renders brand title, subtitle, stacks, and invokes stack/diff/theme/help callbacks', async () => {
    const user = userEvent.setup();
    const onSelectStack = vi.fn();
    const onToggleTheme = vi.fn();
    const onToggleDiffOnly = vi.fn();
    const onShowOnboarding = vi.fn();

    const { rerender } = render(
      <TopBar
        stacks={STACK_FIXTURES}
        activeStack="node"
        onSelectStack={onSelectStack}
        theme="dark-telemetry"
        onToggleTheme={onToggleTheme}
        diffOnly={false}
        onToggleDiffOnly={onToggleDiffOnly}
        onShowOnboarding={onShowOnboarding}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Lifecycle Board' })).toBeInTheDocument();
    expect(
      screen.getByText('Tiến hóa kiến trúc từ Local đến Production'),
    ).toBeInTheDocument();

    const nodeButton = screen.getByRole('button', { name: 'Node.js' });
    const pythonButton = screen.getByRole('button', { name: 'Python' });
    const goButton = screen.getByRole('button', { name: 'Go' });

    expect(nodeButton).toHaveAttribute('aria-pressed', 'true');
    expect(pythonButton).toHaveAttribute('aria-pressed', 'false');
    expect(goButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(pythonButton);
    expect(onSelectStack).toHaveBeenCalledWith('python');

    await user.click(goButton);
    expect(onSelectStack).toHaveBeenCalledWith('go');

    const diffToggle = screen.getByRole('button', { name: /Chỉ nổi bật MỚI/i });
    expect(diffToggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(diffToggle);
    expect(onToggleDiffOnly).toHaveBeenCalledTimes(1);

    const themeButton = screen.getByRole('button', { name: /Swiss Blueprint/i });
    expect(themeButton).toHaveTextContent('Dark Telemetry');
    await user.click(themeButton);
    expect(onToggleTheme).toHaveBeenCalledTimes(1);

    const helpButton = screen.getByRole('button', { name: /gợi ý thao tác nhanh/i });
    await user.click(helpButton);
    expect(onShowOnboarding).toHaveBeenCalledTimes(1);

    rerender(
      <TopBar
        stacks={STACK_FIXTURES}
        activeStack="go"
        onSelectStack={onSelectStack}
        theme="swiss-blueprint"
        onToggleTheme={onToggleTheme}
        diffOnly={true}
        onToggleDiffOnly={onToggleDiffOnly}
        onShowOnboarding={onShowOnboarding}
      />,
    );

    expect(screen.getByRole('button', { name: 'Go' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Chỉ nổi bật MỚI/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: /Dark Telemetry/i })).toHaveTextContent(
      'Swiss Blueprint',
    );
  });
});

describe('StageStepper', () => {
  it('renders all 8 stages, disables Prev at stage 1 and Next at stage 8, and displays bottleneck and diff badges', async () => {
    const user = userEvent.setup();
    const onSelectStage = vi.fn();
    const onPrevStage = vi.fn();
    const onNextStage = vi.fn();

    const { rerender } = render(
      <StageStepper
        stages={STAGE_FIXTURES}
        activeStage={1}
        onSelectStage={onSelectStage}
        onPrevStage={onPrevStage}
        onNextStage={onNextStage}
        newCount={2}
        upgradedCount={0}
      />,
    );

    for (const item of STAGE_FIXTURES) {
      const code = String(item.stage).padStart(2, '0');
      const btn = screen.getByRole('button', {
        name: new RegExp(`${code}\\s*${item.shortTitle}`, 'i'),
      });
      expect(btn).toBeInTheDocument();
    }

    const stage1Button = screen.getByRole('button', { name: /01\s*Static FE/i });
    expect(stage1Button).toHaveAttribute('aria-current', 'step');

    const prevButton = screen.getByRole('button', { name: 'Vòng trước' });
    const nextButton = screen.getByRole('button', { name: 'Vòng sau' });
    expect(prevButton).toBeDisabled();
    expect(nextButton).toBeEnabled();

    expect(
      screen.getByText(/Giải quyết nút cổ chai số 1 của hệ thống web\./i),
    ).toBeInTheDocument();
    expect(screen.getByText('+2 MỚI')).toBeInTheDocument();
    expect(screen.getByText('↑0 NÂNG CẤP')).toBeInTheDocument();

    await user.click(nextButton);
    expect(onNextStage).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /05\s*Container/i }));
    expect(onSelectStage).toHaveBeenCalledWith(5);

    rerender(
      <StageStepper
        stages={STAGE_FIXTURES}
        activeStage={8}
        onSelectStage={onSelectStage}
        onPrevStage={onPrevStage}
        onNextStage={onNextStage}
        newCount={4}
        upgradedCount={1}
      />,
    );

    expect(screen.getByRole('button', { name: 'Vòng trước' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Vòng sau' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /08\s*Observability/i })).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(
      screen.getByText(/Giải quyết nút cổ chai số 8 của hệ thống web\./i),
    ).toBeInTheDocument();
    expect(screen.getByText('+4 MỚI')).toBeInTheDocument();
    expect(screen.getByText('↑1 NÂNG CẤP')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Vòng trước' }));
    expect(onPrevStage).toHaveBeenCalledTimes(1);
  });
});

describe('MetricsBar', () => {
  it('renders 4 accessible progress bars with accurate percentage values and ops warning tone', () => {
    const metrics: StageMetrics = {
      throughput: 82,
      reliability: 84,
      latencyScore: 86,
      opsComplexity: 68,
    };

    render(<MetricsBar metrics={metrics} stage={6} />);

    const bars = screen.getAllByRole('progressbar');
    expect(bars).toHaveLength(4);

    const throughputBar = screen.getByRole('progressbar', { name: 'Chịu tải' });
    const reliabilityBar = screen.getByRole('progressbar', { name: 'Độ ổn định' });
    const latencyBar = screen.getByRole('progressbar', { name: 'Tốc độ phản hồi' });
    const opsBar = screen.getByRole('progressbar', { name: 'Độ phức tạp Ops' });

    expect(throughputBar).toHaveAttribute('aria-valuenow', '82');
    expect(throughputBar).toHaveAttribute('aria-valuemin', '0');
    expect(throughputBar).toHaveAttribute('aria-valuemax', '100');
    expect(throughputBar).toHaveAttribute('data-tone', 'flow-accent');

    expect(reliabilityBar).toHaveAttribute('aria-valuenow', '84');
    expect(latencyBar).toHaveAttribute('aria-valuenow', '86');

    expect(opsBar).toHaveAttribute('aria-valuenow', '68');
    expect(opsBar).toHaveAttribute('aria-valuemin', '0');
    expect(opsBar).toHaveAttribute('aria-valuemax', '100');
    expect(opsBar).toHaveAttribute('data-tone', 'ops-warn');

    expect(screen.getByText('82%')).toBeInTheDocument();
    expect(screen.getByText('84%')).toBeInTheDocument();
    expect(screen.getByText('86%')).toBeInTheDocument();
    expect(screen.getByText('68%')).toBeInTheDocument();
  });
});

describe('OnboardingHint', () => {
  it('hides when visible is false, renders 3 Vietnamese quick-start tips when visible, and dismisses via both buttons', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    const { rerender } = render(<OnboardingHint visible={false} onDismiss={onDismiss} />);
    expect(screen.queryByRole('region', { name: 'Gợi ý thao tác nhanh' })).not.toBeInTheDocument();

    rerender(<OnboardingHint visible={true} onDismiss={onDismiss} />);

    const region = screen.getByRole('region', { name: 'Gợi ý thao tác nhanh' });
    expect(region).toBeInTheDocument();

    const tips = within(region).getAllByRole('listitem');
    expect(tips).toHaveLength(3);
    expect(tips[0]).toHaveTextContent(/Vòng 1 → 8/i);
    expect(tips[1]).toHaveTextContent(/Tech Stack/i);
    expect(tips[2]).toHaveTextContent(/▶ Chạy luồng/i);

    await user.click(within(region).getByRole('button', { name: 'Đã hiểu' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    await user.click(within(region).getByRole('button', { name: 'Đóng gợi ý thao tác nhanh' }));
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });
});
