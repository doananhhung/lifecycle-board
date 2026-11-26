import type { StackId, StackPreset } from '../types/architecture';

export const STACK_PRESETS: readonly StackPreset[] = [
  {
    id: 'node',
    name: 'Node.js / TypeScript',
    shortLabel: 'Node.js',
    description:
      'Hệ sinh thái TypeScript đồng bộ từ React SPA đến Express API, Redis Cache-Aside và BullMQ Worker.',
  },
  {
    id: 'python',
    name: 'Python / FastAPI',
    shortLabel: 'Python',
    description:
      'API bất đồng bộ với FastAPI & Uvicorn, kết hợp Celery Worker xử lý tác vụ nền và Sentry giám sát lỗi.',
  },
  {
    id: 'go',
    name: 'Go / Gin',
    shortLabel: 'Go',
    description:
      'Binary biên dịch tĩnh hiệu năng cao với Gin HTTP, Asynq Worker và Distroless Docker Image tối giản.',
  },
] as const;

export const STACK_PRESETS_BY_ID: Readonly<Record<StackId, StackPreset>> = {
  node: STACK_PRESETS[0],
  python: STACK_PRESETS[1],
  go: STACK_PRESETS[2],
};
