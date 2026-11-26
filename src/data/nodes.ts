import type { NodeMetadata } from '../types/architecture';

export const NODE_CATALOG: Readonly<Record<string, NodeMetadata>> = {
  client: {
    id: 'client',
    label: 'Browser / Client',
    layer: 'client',
    firstStage: 1,
    role: 'Trình duyệt của người dùng cuối — tải giao diện, gửi yêu cầu HTTP/HTTPS và hiển thị dữ liệu phản hồi.',
    problemSolved:
      'Cung cấp điểm tương tác trực tiếp với ứng dụng web qua chuẩn HTTP mà không cần cài đặt phần mềm riêng.',
    stackLabels: {
      node: 'Chrome / Fetch API',
      python: 'Chrome / Fetch API',
      go: 'Chrome / Fetch API',
    },
    snippets: {
      node: {
        filename: 'src/api/client.ts',
        language: 'typescript',
        caption: 'Gọi API từ trình duyệt có timeout và header JSON chuẩn.',
        code: `export async function fetchItems(signal?: AbortSignal) {
  const res = await fetch('/api/v1/items', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!res.ok) {
    throw new Error(\`API error: \${res.status}\`);
  }
  return res.json();
}`,
      },
      python: {
        filename: 'src/api/client.ts',
        language: 'typescript',
        caption: 'Browser SPA gọi FastAPI endpoint qua chuẩn OpenAPI JSON.',
        code: `export async function fetchItems(signal?: AbortSignal) {
  const res = await fetch('/api/v1/items', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!res.ok) {
    throw new Error(\`FastAPI error: \${res.status}\`);
  }
  return res.json();
}`,
      },
      go: {
        filename: 'src/api/client.ts',
        language: 'typescript',
        caption: 'Browser SPA gọi Go/Gin endpoint với AbortSignal chống leak request.',
        code: `export async function fetchItems(signal?: AbortSignal) {
  const res = await fetch('/api/v1/items', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!res.ok) {
    throw new Error(\`Gin API error: \${res.status}\`);
  }
  return res.json();
}`,
      },
    },
  },

  frontend: {
    id: 'frontend',
    label: 'Static Frontend',
    layer: 'client',
    firstStage: 1,
    role: 'Ứng dụng Single Page Application (HTML/CSS/JS tĩnh) đảm nhiệm UI, routing phía client và gọi API về Backend.',
    problemSolved:
      'Tách lớp hiển thị khỏi máy chủ nghiệp vụ, cho phép đóng gói bundle tĩnh gọn nhẹ và tải nhanh.',
    stackLabels: {
      node: 'React + Vite SPA',
      python: 'React + Vite SPA',
      go: 'React + Vite SPA',
    },
    upgradeNotes: {
      2: 'Chuyển từ hiển thị dữ liệu tĩnh cục bộ sang gọi REST API tập trung từ Backend.',
      5: 'Đóng gói bản build dist/ thành static Container độc lập trong Docker Compose Network.',
      8: 'Phân phối toàn bộ JS/CSS/image bundle qua Edge CDN & S3 để giảm độ trễ toàn cầu.',
    },
    snippets: {
      node: {
        filename: 'vite.config.ts',
        language: 'typescript',
        caption: 'Cấu hình Vite dev proxy tới Node.js / Express ở port 3000.',
        code: `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  build: { outDir: 'dist', sourcemap: false },
});`,
      },
      python: {
        filename: 'vite.config.ts',
        language: 'typescript',
        caption: 'Cấu hình Vite dev proxy tới Python / FastAPI (Uvicorn) ở port 8000.',
        code: `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
  build: { outDir: 'dist', sourcemap: false },
});`,
      },
      go: {
        filename: 'vite.config.ts',
        language: 'typescript',
        caption: 'Cấu hình Vite dev proxy tới Go / Gin API ở port 8080.',
        code: `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  build: { outDir: 'dist', sourcemap: false },
});`,
      },
    },
  },

  backend: {
    id: 'backend',
    label: 'Backend API',
    layer: 'app',
    firstStage: 2,
    role: 'Máy chủ ứng dụng xử lý nghiệp vụ cốt lõi, xác thực, kiểm tra đầu vào và điều phối Cache, Queue, Database.',
    problemSolved:
      'Bảo vệ bí mật hệ thống (API keys, DB credentials) và tập trung quy tắc nghiệp vụ thay vì để logic lộ trên trình duyệt.',
    stackLabels: {
      node: 'Node.js / Express',
      python: 'Python / FastAPI',
      go: 'Go / Gin',
    },
    upgradeNotes: {
      3: 'Tích hợp mẫu Cache-Aside: tra cứu Redis trước khi query PostgreSQL và ghi ngược cache kèm TTL.',
      4: 'Đẩy tác vụ nặng vào Message Queue và trả ngay HTTP 202 Accepted để tránh timeout request.',
      5: 'Chạy bên trong Container từ Docker Image bất biến, kết nối dịch vụ qua DNS nội bộ của Docker Network.',
      6: 'Thiết kế Stateless (không lưu session trong RAM cục bộ) để cân bằng tải song song cùng Replica #2.',
      8: 'Expose endpoint /metrics cho Prometheus và xuất JSON structured logs cho Centralized Logging.',
    },
    snippets: {
      node: {
        filename: 'src/server.ts',
        language: 'typescript',
        caption: 'Express REST API tối giản với healthcheck phục vụ Load Balancer.',
        code: `import express from 'express';
import { pool } from './db/pool';

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', runtime: 'node' });
});

app.get('/api/v1/items', async (_req, res) => {
  const { rows } = await pool.query('SELECT id, name FROM items LIMIT 50');
  res.json({ items: rows });
});

app.listen(3000, () => console.log('API listening on :3000'));`,
      },
      python: {
        filename: 'app/main.py',
        language: 'python',
        caption: 'FastAPI async service kèm endpoint /health cho container readiness.',
        code: `from fastapi import FastAPI, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db

app = FastAPI(title="Lifecycle API")

@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "runtime": "python"}

@app.get("/api/v1/items")
async def list_items(db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    result = await db.execute(text("SELECT id, name FROM items LIMIT 50"))
    return {"items": [dict(row._mapping) for row in result]}`,
      },
      go: {
        filename: 'cmd/api/main.go',
        language: 'go',
        caption: 'Go / Gin HTTP server gọn nhẹ sẵn sàng cho multi-stage binary.',
        code: `package main

import (
	"net/http"
	"github.com/gin-gonic/gin"
)

func main() {
	r := gin.New()
	r.Use(gin.Recovery())

	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok", "runtime": "go"})
	})
	r.GET("/api/v1/items", listItemsHandler)
	_ = r.Run(":8080")
}`,
      },
    },
  },

  postgres: {
    id: 'postgres',
    label: 'PostgreSQL DB',
    layer: 'data',
    firstStage: 2,
    role: 'Hệ quản trị cơ sở dữ liệu quan hệ lưu trữ dữ liệu lõi bền vững theo chuẩn giao dịch ACID.',
    problemSolved:
      'Đảm bảo toàn vẹn dữ liệu cho nhiều người dùng truy cập đồng thời và không mất trạng thái khi khởi động lại server.',
    stackLabels: {
      node: 'PostgreSQL 16 (pg)',
      python: 'PostgreSQL 16 (asyncpg)',
      go: 'PostgreSQL 16 (pgxpool)',
    },
    upgradeNotes: {
      5: 'Gắn Named Volume (pgdata) trong Docker Compose để giữ dữ liệu khi recreate container.',
      8: 'Kích hoạt Automated Backup định kỳ lên S3 và theo dõi connection pool qua Prometheus.',
    },
    snippets: {
      node: {
        filename: 'src/db/pool.ts',
        language: 'typescript',
        caption: 'Connection Pool với thư viện pg tránh mở kết nối mới trên mỗi request.',
        code: `import { Pool } from 'pg';

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 3_000,
});

export async function checkDb(): Promise<boolean> {
  const res = await pool.query('SELECT 1 AS ok');
  return res.rows[0]?.ok === 1;
}`,
      },
      python: {
        filename: 'app/db/session.py',
        language: 'python',
        caption: 'SQLAlchemy AsyncEngine kết nối PostgreSQL qua driver asyncpg.',
        code: `import os
from collections.abc import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

engine = create_async_engine(
    os.environ["DATABASE_URL"],
    pool_size=20,
    max_overflow=10,
    pool_pre_ping=True,
)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with SessionLocal() as session:
        yield session`,
      },
      go: {
        filename: 'internal/db/pool.go',
        language: 'go',
        caption: 'Khởi tạo pgxpool.Pool giới hạn max connections cho Go backend.',
        code: `package db

import (
	"context"
	"os"
	"time"
	"github.com/jackc/pgx/v5/pgxpool"
)

func NewPool(ctx context.Context) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(os.Getenv("DATABASE_URL"))
	if err != nil {
		return nil, err
	}
	cfg.MaxConns = 20
	cfg.MaxConnIdleTime = 30 * time.Second
	return pgxpool.NewWithConfig(ctx, cfg)
}`,
      },
    },
  },

  redis: {
    id: 'redis',
    label: 'Redis Cache',
    layer: 'cache',
    firstStage: 3,
    role: 'Kho lưu trữ key-value trên RAM tốc độ dưới mili-giây, giữ kết quả truy vấn nóng kèm thời gian hết hạn TTL.',
    problemSolved:
      'Chặn các lượt đọc lặp lại đổ thẳng xuống PostgreSQL, giảm mạnh độ trễ API và giải phóng I/O đĩa cho DB.',
    stackLabels: {
      node: 'Redis 7 (ioredis)',
      python: 'Redis 7 (redis-py)',
      go: 'Redis 7 (go-redis)',
    },
    upgradeNotes: {
      4: 'Đảm nhiệm thêm vai trò Message Broker lưu trữ trạng thái hàng đợi cho Background Worker.',
    },
    snippets: {
      node: {
        filename: 'src/cache/redisCache.ts',
        language: 'typescript',
        caption: 'Mẫu Cache-Aside với ioredis: đọc RAM trước, miss mới query DB.',
        code: `import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL ?? 'redis://redis:6379');

export async function getOrSetCache<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
): Promise<T> {
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached) as T;

  const fresh = await loader();
  await redis.set(key, JSON.stringify(fresh), 'EX', ttlSeconds);
  return fresh;
}`,
      },
      python: {
        filename: 'app/cache/redis_cache.py',
        language: 'python',
        caption: 'Mẫu Cache-Aside bất đồng bộ với redis.asyncio và TTL cố định.',
        code: `import json
import os
from collections.abc import Awaitable, Callable
import redis.asyncio as redis

client = redis.from_url(os.environ["REDIS_URL"], decode_responses=True)

async def get_or_set_cache(
    key: str, ttl: int, loader: Callable[[], Awaitable[dict[str, object]]]
) -> dict[str, object]:
    cached = await client.get(key)
    if cached is not None:
        return json.loads(cached)

    fresh = await loader()
    await client.setex(key, ttl, json.dumps(fresh))
    return fresh`,
      },
      go: {
        filename: 'internal/cache/redis.go',
        language: 'go',
        caption: 'Cache-Aside dùng go-redis trả dữ liệu nhanh khi Cache Hit.',
        code: `package cache

import (
	"context"
	"time"
	"github.com/redis/go-redis/v9"
)

func GetOrSet(ctx context.Context, rdb *redis.Client, key string, ttl time.Duration, load func() (string, error)) (string, error) {
	if val, err := rdb.Get(ctx, key).Result(); err == nil {
		return val, nil
	}
	fresh, err := load()
	if err != nil { return "", err }
	_ = rdb.Set(ctx, key, fresh, ttl).Err()
	return fresh, nil
}`,
      },
    },
  },

  queue: {
    id: 'queue',
    label: 'Message Queue',
    layer: 'async',
    firstStage: 4,
    role: 'Hàng đợi thông điệp trung gian tách rời bên tạo việc (Backend API) khỏi bên thực thi (Background Worker).',
    problemSolved:
      'Hấp thụ lượng job tăng đột biến (traffic spike) và giữ bền vững tác vụ cần retry thay vì làm treo HTTP request.',
    stackLabels: {
      node: 'BullMQ Queue',
      python: 'Celery Broker',
      go: 'Asynq Queue',
    },
    snippets: {
      node: {
        filename: 'src/queue/producer.ts',
        language: 'typescript',
        caption: 'Đẩy job xuất báo cáo vào BullMQ kèm exponential backoff retry.',
        code: `import { Queue } from 'bullmq';

export const reportQueue = new Queue('reports', {
  connection: { host: 'redis', port: 6379 },
});

export async function enqueueReport(userId: string) {
  return reportQueue.add(
    'generate-pdf',
    { userId },
    { attempts: 3, backoff: { type: 'exponential', delay: 2000 } },
  );
}`,
      },
      python: {
        filename: 'app/queue/producer.py',
        language: 'python',
        caption: 'FastAPI đẩy tác vụ nền sang Celery Broker và trả ngay HTTP 202.',
        code: `from fastapi import APIRouter, status
from app.worker.celery_app import generate_report

router = APIRouter()

@router.post("/api/v1/reports", status_code=status.HTTP_202_ACCEPTED)
async def create_report(user_id: str) -> dict[str, str]:
    task = generate_report.delay(user_id)
    return {"job_id": task.id, "status": "queued"}`,
      },
      go: {
        filename: 'internal/queue/producer.go',
        language: 'go',
        caption: 'Enqueue tác vụ bất đồng bộ vào Asynq lưu trên Redis.',
        code: `package queue

import (
	"encoding/json"
	"github.com/hibiken/asynq"
)

func EnqueueReport(client *asynq.Client, userID string) (*asynq.TaskInfo, error) {
	payload, err := json.Marshal(map[string]string{"user_id": userID})
	if err != nil {
		return nil, err
	}
	task := asynq.NewTask("report:generate", payload)
	return client.Enqueue(task, asynq.MaxRetry(3))
}`,
      },
    },
  },

  worker: {
    id: 'worker',
    label: 'Background Worker',
    layer: 'async',
    firstStage: 4,
    role: 'Tiến trình chạy nền độc lập chuyên rút job từ Message Queue để gửi email, xử lý file, webhook và cập nhật DB.',
    problemSolved:
      'Giải phóng luồng HTTP API khỏi các tác vụ tốn nhiều giây CPU/I/O và cho phép scale số lượng Worker độc lập.',
    stackLabels: {
      node: 'BullMQ Worker',
      python: 'Celery Worker',
      go: 'Asynq Worker',
    },
    snippets: {
      node: {
        filename: 'src/worker/index.ts',
        language: 'typescript',
        caption: 'BullMQ Worker xử lý song song 5 job nền và tự động retry khi lỗi.',
        code: `import { Worker } from 'bullmq';
import { saveReportStatus } from '../db/reports';

const worker = new Worker(
  'reports',
  async (job) => {
    const { userId } = job.data as { userId: string };
    await saveReportStatus(userId, 'completed');
  },
  { connection: { host: 'redis', port: 6379 }, concurrency: 5 },
);

worker.on('failed', (job, err) => console.error(job?.id, err.message));`,
      },
      python: {
        filename: 'app/worker/celery_app.py',
        language: 'python',
        caption: 'Celery Worker tiêu thụ tác vụ từ Redis Broker với autoretry.',
        code: `import os
from celery import Celery

celery_app = Celery(
    "lifecycle",
    broker=os.environ["REDIS_URL"],
    backend=os.environ["REDIS_URL"],
)

@celery_app.task(bind=True, max_retries=3, default_retry_delay=5)
def generate_report(self, user_id: str) -> dict[str, str]:
    # Thực thi xuất file nặng và cập nhật trạng thái vào PostgreSQL
    return {"user_id": user_id, "status": "completed"}`,
      },
      go: {
        filename: 'cmd/worker/main.go',
        language: 'go',
        caption: 'Asynq Worker server chạy đa luồng goroutine tiêu thụ job nền.',
        code: `package main

import (
	"context"
	"log"
	"github.com/hibiken/asynq"
)

func main() {
	srv := asynq.NewServer(asynq.RedisClientOpt{Addr: "redis:6379"}, asynq.Config{Concurrency: 10})
	mux := asynq.NewServeMux()
	mux.HandleFunc("report:generate", func(ctx context.Context, t *asynq.Task) error {
		return persistReport(ctx, t.Payload())
	})
	log.Fatal(srv.Run(mux))
}`,
      },
    },
  },

  dockerfile: {
    id: 'dockerfile',
    label: 'Dockerfile',
    layer: 'build',
    firstStage: 5,
    role: 'Bản đặc tả khai báo các bước build-time để đóng gói mã nguồn, dependency và runtime thành Docker Image.',
    problemSolved:
      'Chuẩn hóa môi trường build lặp lại 100% giống nhau và dùng Multi-stage build để cắt bỏ công cụ thừa khỏi bản chạy thật.',
    stackLabels: {
      node: 'Multi-stage Node',
      python: 'Multi-stage Python',
      go: 'Multi-stage Go',
    },
    snippets: {
      node: {
        filename: 'Dockerfile',
        language: 'dockerfile',
        caption: 'Multi-stage Dockerfile tách bước biên dịch TS khỏi runtime alpine.',
        code: `FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]`,
      },
      python: {
        filename: 'Dockerfile',
        language: 'dockerfile',
        caption: 'Multi-stage Python build wheel gọn nhẹ, chạy non-root trên python:3.12-slim.',
        code: `FROM python:3.12-slim AS builder
WORKDIR /build
COPY requirements.txt .
RUN pip wheel --no-cache-dir --wheel-dir /wheels -r requirements.txt

FROM python:3.12-slim AS runtime
WORKDIR /app
COPY --from=builder /wheels /wheels
RUN pip install --no-cache /wheels/* && rm -rf /wheels
COPY app ./app
RUN adduser --disabled-password appuser
USER appuser
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]`,
      },
      go: {
        filename: 'Dockerfile',
        language: 'dockerfile',
        caption: 'Biên dịch static binary Go rồi copy sang Distroless image siêu nhỏ (~20MB).',
        code: `FROM golang:1.23-alpine AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api

FROM gcr.io/distroless/static-debian12:nonroot
WORKDIR /app
COPY --from=builder /out/api /app/api
EXPOSE 8080
ENTRYPOINT ["/app/api"]`,
      },
    },
  },

  'docker-image': {
    id: 'docker-image',
    label: 'Docker Image',
    layer: 'build',
    firstStage: 5,
    role: 'Gói artifact bất biến (immutable) chứa đầy đủ hệ điều hành tối giản, runtime và mã biên dịch ở pha Build-time.',
    problemSolved:
      'Xóa triệt để lỗi "chạy trên máy dev được nhưng lên server lỗi" vì mọi môi trường đều khởi chạy từ cùng một Image digest.',
    stackLabels: {
      node: 'node:20-alpine',
      python: 'python:3.12-slim',
      go: 'gcr.io/distroless',
    },
    snippets: {
      node: {
        filename: 'docker-compose.yml',
        language: 'yaml',
        caption: 'Chạy Docker Image Node.js cùng Redis & PostgreSQL trong mạng nội bộ.',
        code: `services:
  backend:
    image: ghcr.io/org/app-node:1.0.0
    env_file: .env
    depends_on: [postgres, redis]
  worker:
    image: ghcr.io/org/app-node:1.0.0
    command: ["node", "dist/worker/index.js"]
    depends_on: [redis, postgres]
  redis:
    image: redis:7-alpine
  postgres:
    image: postgres:16-alpine
    volumes: [pgdata:/var/lib/postgresql/data]
volumes:
  pgdata:`,
      },
      python: {
        filename: 'docker-compose.yml',
        language: 'yaml',
        caption: 'Dùng chung 1 Docker Image Python cho cả FastAPI server và Celery Worker.',
        code: `services:
  backend:
    image: ghcr.io/org/app-python:1.0.0
    env_file: .env
    depends_on: [postgres, redis]
  worker:
    image: ghcr.io/org/app-python:1.0.0
    command: ["celery", "-A", "app.worker.celery_app", "worker", "-l", "info"]
    depends_on: [redis, postgres]
  redis:
    image: redis:7-alpine
  postgres:
    image: postgres:16-alpine
    volumes: [pgdata:/var/lib/postgresql/data]
volumes:
  pgdata:`,
      },
      go: {
        filename: 'docker-compose.yml',
        language: 'yaml',
        caption: 'Khởi chạy Distroless Image Go API và Worker trong Docker Compose Network.',
        code: `services:
  backend:
    image: ghcr.io/org/app-go:1.0.0
    env_file: .env
    depends_on: [postgres, redis]
  worker:
    image: ghcr.io/org/app-go-worker:1.0.0
    depends_on: [redis, postgres]
  redis:
    image: redis:7-alpine
  postgres:
    image: postgres:16-alpine
    volumes: [pgdata:/var/lib/postgresql/data]
volumes:
  pgdata:`,
      },
    },
  },

  registry: {
    id: 'registry',
    label: 'Container Registry',
    layer: 'build',
    firstStage: 5,
    role: 'Kho lưu trữ tập trung các phiên bản Docker Image (GHCR / Docker Hub) làm cầu nối giữa pha Build-time và Run-time.',
    problemSolved:
      'Lưu giữ lịch sử version tag giúp server Production chỉ cần pull bản đã build sẵn và rollback tức thì trong vài giây.',
    stackLabels: {
      node: 'GHCR (app-node)',
      python: 'GHCR (app-python)',
      go: 'GHCR (app-go)',
    },
    upgradeNotes: {
      7: 'Kết nối tự động với GitHub Actions: push tag theo commit SHA sau khi pass CI test và cấp Image cho Production Server.',
    },
    snippets: {
      node: {
        filename: 'scripts/push-registry.sh',
        language: 'bash',
        caption: 'Tag theo commit SHA và đẩy Node.js Image lên GitHub Container Registry.',
        code: `#!/usr/bin/env bash
set -euo pipefail
TAG="ghcr.io/org/app-node:\${GIT_SHA}"

echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GITHUB_ACTOR" --password-stdin
docker build -t "$TAG" .
docker push "$TAG"`,
      },
      python: {
        filename: 'scripts/push-registry.sh',
        language: 'bash',
        caption: 'Tag theo commit SHA và đẩy Python FastAPI Image lên GHCR.',
        code: `#!/usr/bin/env bash
set -euo pipefail
TAG="ghcr.io/org/app-python:\${GIT_SHA}"

echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GITHUB_ACTOR" --password-stdin
docker build -t "$TAG" .
docker push "$TAG"`,
      },
      go: {
        filename: 'scripts/push-registry.sh',
        language: 'bash',
        caption: 'Build & push Go Distroless Image đa nền tảng lên GHCR.',
        code: `#!/usr/bin/env bash
set -euo pipefail
TAG="ghcr.io/org/app-go:\${GIT_SHA}"

echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GITHUB_ACTOR" --password-stdin
docker build --platform linux/amd64 -t "$TAG" .
docker push "$TAG"`,
      },
    },
  },

  nginx: {
    id: 'nginx',
    label: 'Nginx Proxy / LB',
    layer: 'edge',
    firstStage: 6,
    role: 'Cổng vào duy nhất (Reverse Proxy) chịu trách nhiệm SSL/TLS Termination, nén gzip và cân bằng tải sang cụm Backend.',
    problemSolved:
      'Ẩn toàn bộ port nội bộ của container, cung cấp HTTPS chuẩn Production và tự loại bỏ replica lỗi khỏi vòng xoay traffic.',
    stackLabels: {
      node: 'Nginx + TLS 1.3 (:3000)',
      python: 'Nginx + TLS 1.3 (:8000)',
      go: 'Nginx + TLS 1.3 (:8080)',
    },
    upgradeNotes: {
      7: 'Gắn tên miền chính thức qua DNS, tự gia hạn chứng chỉ TLS và hỗ trợ Zero-downtime reload khi CI/CD deploy.',
    },
    snippets: {
      node: {
        filename: 'nginx.conf',
        language: 'nginx',
        caption: 'Nginx TLS termination & Load Balancer chia tải cho 2 replica Node.js.',
        code: `upstream backend_pool {
  least_conn;
  server backend-1:3000 max_fails=3 fail_timeout=15s;
  server backend-2:3000 max_fails=3 fail_timeout=15s;
}

server {
  listen 443 ssl http2;
  server_name app.example.com;
  ssl_protocols TLSv1.2 TLSv1.3;

  location /api/ {
    proxy_pass http://backend_pool;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}`,
      },
      python: {
        filename: 'nginx.conf',
        language: 'nginx',
        caption: 'Nginx Reverse Proxy cân bằng tải sang 2 replica FastAPI/Uvicorn.',
        code: `upstream backend_pool {
  least_conn;
  server backend-1:8000 max_fails=3 fail_timeout=15s;
  server backend-2:8000 max_fails=3 fail_timeout=15s;
}

server {
  listen 443 ssl http2;
  server_name app.example.com;
  ssl_protocols TLSv1.2 TLSv1.3;

  location /api/ {
    proxy_pass http://backend_pool;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}`,
      },
      go: {
        filename: 'nginx.conf',
        language: 'nginx',
        caption: 'Nginx Load Balancer điều phối traffic HTTPS tới 2 replica Go/Gin.',
        code: `upstream backend_pool {
  least_conn;
  server backend-1:8080 max_fails=3 fail_timeout=15s;
  server backend-2:8080 max_fails=3 fail_timeout=15s;
}

server {
  listen 443 ssl http2;
  server_name app.example.com;
  ssl_protocols TLSv1.2 TLSv1.3;

  location /api/ {
    proxy_pass http://backend_pool;
    proxy_set_header Host $host;
  }
}`,
      },
    },
  },

  'backend-2': {
    id: 'backend-2',
    label: 'Backend Replica #2',
    layer: 'app',
    firstStage: 6,
    role: 'Bản sao Stateless thứ hai của Backend API chạy song song từ cùng Docker Image để chia tải và dự phòng sự cố.',
    problemSolved:
      'Loại bỏ Single Point of Failure ở tầng ứng dụng: khi 1 replica restart hoặc deploy mới, hệ thống vẫn phục vụ không gián đoạn.',
    stackLabels: {
      node: 'Node.js / Express #2',
      python: 'Python / FastAPI #2',
      go: 'Go / Gin #2',
    },
    snippets: {
      node: {
        filename: 'docker-compose.scale.yml',
        language: 'yaml',
        caption: 'Chạy 2 replica Node.js với healthcheck để Nginx điều phối an toàn.',
        code: `services:
  backend-2:
    image: ghcr.io/org/app-node:\${APP_TAG}
    env_file: .env.prod
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:3000/health"]
      interval: 10s
      timeout: 3s
      retries: 3`,
      },
      python: {
        filename: 'docker-compose.scale.yml',
        language: 'yaml',
        caption: 'Replica FastAPI #2 chạy độc lập và chia sẻ cùng Redis/PostgreSQL.',
        code: `services:
  backend-2:
    image: ghcr.io/org/app-python:\${APP_TAG}
    env_file: .env.prod
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"]
      interval: 10s
      timeout: 3s
      retries: 3`,
      },
      go: {
        filename: 'docker-compose.scale.yml',
        language: 'yaml',
        caption: 'Replica Go/Gin #2 khởi động trong vài chục mili-giây phục vụ rolling update.',
        code: `services:
  backend-2:
    image: ghcr.io/org/app-go:\${APP_TAG}
    env_file: .env.prod
    restart: unless-stopped
    stop_grace_period: 15s
    networks:
      - app_internal`,
      },
    },
  },

  'git-repo': {
    id: 'git-repo',
    label: 'Git Repository',
    layer: 'build',
    firstStage: 7,
    role: 'Nguồn chân lý duy nhất (Single Source of Truth) quản lý mã nguồn, Dockerfile, cấu hình hạ tầng và lịch sử phát hành.',
    problemSolved:
      'Kiểm soát mọi thay đổi qua Pull Request, code review và commit SHA thay vì sửa tay trực tiếp trên máy chủ Production.',
    stackLabels: {
      node: 'GitHub (main / TS)',
      python: 'GitHub (main / Py)',
      go: 'GitHub (main / Go)',
    },
    snippets: {
      node: {
        filename: '.github/CODEOWNERS',
        language: 'text',
        caption: 'Khóa quy trình review bắt buộc trước khi merge vào nhánh main.',
        code: `# Yêu cầu review cho hạ tầng và API lõi Node.js
/Dockerfile                 @platform-team
/nginx.conf                 @platform-team
/.github/workflows/         @platform-team
/src/server.ts              @backend-owners
/package-lock.json          @backend-owners`,
      },
      python: {
        filename: '.github/CODEOWNERS',
        language: 'text',
        caption: 'Bảo vệ mã nguồn FastAPI, dependency và pipeline deploy trên nhánh main.',
        code: `# Yêu cầu review cho hạ tầng và API lõi Python
/Dockerfile                 @platform-team
/nginx.conf                 @platform-team
/.github/workflows/         @platform-team
/app/main.py                @backend-owners
/requirements.txt           @backend-owners`,
      },
      go: {
        filename: '.github/CODEOWNERS',
        language: 'text',
        caption: 'Bảo vệ module Go, Dockerfile và cấu hình triển khai Production.',
        code: `# Yêu cầu review cho hạ tầng và API lõi Go
/Dockerfile                 @platform-team
/nginx.conf                 @platform-team
/.github/workflows/         @platform-team
/cmd/api/                   @backend-owners
/go.sum                     @backend-owners`,
      },
    },
  },

  cicd: {
    id: 'cicd',
    label: 'CI/CD Pipeline',
    layer: 'build',
    firstStage: 7,
    role: 'Quy trình tự động hóa chạy kiểm thử (CI), build Docker Image, đẩy Registry và triển khai Rolling Deploy lên Production (CD).',
    problemSolved:
      'Loại bỏ thao tác SSH/build thủ công dễ sai sót, phát hiện lỗi ngay từ bước test và triển khai Zero-downtime nhất quán.',
    stackLabels: {
      node: 'GitHub Actions (npm)',
      python: 'GitHub Actions (pytest)',
      go: 'GitHub Actions (go test)',
    },
    snippets: {
      node: {
        filename: '.github/workflows/deploy.yml',
        language: 'yaml',
        caption: 'CI/CD tự động test Node.js, push GHCR và rolling deploy lên VPS.',
        code: `name: Deploy Production
on:
  push:
    branches: [main]
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci && npm run typecheck && npm test
      - run: docker build -t ghcr.io/org/app-node:$GITHUB_SHA .
      - run: docker push ghcr.io/org/app-node:$GITHUB_SHA`,
      },
      python: {
        filename: '.github/workflows/deploy.yml',
        language: 'yaml',
        caption: 'CI/CD tự động chạy pytest, đóng gói FastAPI Image và đẩy GHCR.',
        code: `name: Deploy Production
on:
  push:
    branches: [main]
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: '3.12' }
      - run: pip install -r requirements.txt && pytest -q
      - run: docker build -t ghcr.io/org/app-python:$GITHUB_SHA .
      - run: docker push ghcr.io/org/app-python:$GITHUB_SHA`,
      },
      go: {
        filename: '.github/workflows/deploy.yml',
        language: 'yaml',
        caption: 'CI/CD tự động chạy go test -race, build Distroless Image và đẩy GHCR.',
        code: `name: Deploy Production
on:
  push:
    branches: [main]
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-go@v5
        with: { go-version: '1.23' }
      - run: go test -race ./...
      - run: docker build -t ghcr.io/org/app-go:$GITHUB_SHA .
      - run: docker push ghcr.io/org/app-go:$GITHUB_SHA`,
      },
    },
  },

  dns: {
    id: 'dns',
    label: 'DNS & Domain',
    layer: 'edge',
    firstStage: 7,
    role: 'Hệ thống phân giải tên miền trỏ domain dễ nhớ tới IP công cộng của Production Server hoặc Edge CDN.',
    problemSolved:
      'Che giấu địa chỉ IP vật lý, hỗ trợ cấp chứng chỉ HTTPS hợp lệ và cho phép chuyển hướng máy chủ linh hoạt khi nâng cấp.',
    stackLabels: {
      node: 'Cloudflare DNS',
      python: 'Cloudflare DNS',
      go: 'Cloudflare DNS',
    },
    snippets: {
      node: {
        filename: 'infra/dns-records.zone',
        language: 'dns',
        caption: 'Bản ghi DNS trỏ domain chính tới Nginx và static assets tới CDN.',
        code: `$ORIGIN example.com.
$TTL 300

app     IN  A      203.0.113.24
api     IN  A      203.0.113.24
cdn     IN  CNAME  d111111abcdef8.cloudfront.net.
@       IN  CAA    0 issue "letsencrypt.org"`,
      },
      python: {
        filename: 'infra/dns-records.zone',
        language: 'dns',
        caption: 'Cấu hình DNS phân giải domain API FastAPI và bản ghi CAA cho TLS.',
        code: `$ORIGIN example.com.
$TTL 300

app     IN  A      203.0.113.24
api     IN  A      203.0.113.24
cdn     IN  CNAME  d111111abcdef8.cloudfront.net.
@       IN  CAA    0 issue "letsencrypt.org"`,
      },
      go: {
        filename: 'infra/dns-records.zone',
        language: 'dns',
        caption: 'Bản ghi DNS tối ưu TTL ngắn giúp failover nhanh giữa các cụm server.',
        code: `$ORIGIN example.com.
$TTL 300

app     IN  A      203.0.113.24
api     IN  A      203.0.113.24
cdn     IN  CNAME  d111111abcdef8.cloudfront.net.
@       IN  CAA    0 issue "letsencrypt.org"`,
      },
    },
  },

  'cdn-s3': {
    id: 'cdn-s3',
    label: 'CDN & Storage',
    layer: 'edge',
    firstStage: 8,
    role: 'Kho Object Storage (S3) lưu file tĩnh/media kết hợp mạng phân phối nội dung toàn cầu (CDN) tại các điểm biên gần người dùng.',
    problemSolved:
      'Giảm mạnh độ trễ tải ảnh, JS/CSS cho người dùng ở xa và cắt giảm băng thông đổ về máy chủ gốc (Origin Server).',
    stackLabels: {
      node: 'CloudFront + S3',
      python: 'CloudFront + S3',
      go: 'CloudFront + S3',
    },
    snippets: {
      node: {
        filename: 'scripts/sync-cdn.sh',
        language: 'bash',
        caption: 'Đẩy static bundle lên S3 kèm immutable cache và xóa cache index.html.',
        code: `#!/usr/bin/env bash
set -euo pipefail
aws s3 sync dist/assets s3://app-static-prod/assets \\
  --cache-control "public,max-age=31536000,immutable" --delete
aws s3 cp dist/index.html s3://app-static-prod/index.html \\
  --cache-control "no-cache"
aws cloudfront create-invalidation --distribution-id "$CF_ID" --paths "/index.html"`,
      },
      python: {
        filename: 'scripts/sync-cdn.sh',
        language: 'bash',
        caption: 'Đồng bộ tài nguyên SPA & media upload lên S3 Bucket đứng sau CDN.',
        code: `#!/usr/bin/env bash
set -euo pipefail
aws s3 sync dist/assets s3://app-static-prod/assets \\
  --cache-control "public,max-age=31536000,immutable" --delete
aws s3 cp dist/index.html s3://app-static-prod/index.html \\
  --cache-control "no-cache"
aws cloudfront create-invalidation --distribution-id "$CF_ID" --paths "/index.html"`,
      },
      go: {
        filename: 'scripts/sync-cdn.sh',
        language: 'bash',
        caption: 'Phân phối tài sản tĩnh từ S3 + CloudFront giảm tải cho Nginx & Go.',
        code: `#!/usr/bin/env bash
set -euo pipefail
aws s3 sync dist/assets s3://app-static-prod/assets \\
  --cache-control "public,max-age=31536000,immutable" --delete
aws s3 cp dist/index.html s3://app-static-prod/index.html \\
  --cache-control "no-cache"
aws cloudfront create-invalidation --distribution-id "$CF_ID" --paths "/index.html"`,
      },
    },
  },

  monitoring: {
    id: 'monitoring',
    label: 'Metrics & Alerts',
    layer: 'ops',
    firstStage: 8,
    role: 'Hệ thống thu thập chỉ số vận hành (RPS, độ trễ p95, tỷ lệ lỗi 5xx, CPU/RAM) và bắn cảnh báo tự động khi vượt ngưỡng.',
    problemSolved:
      'Phát hiện sớm nút cổ chai và sự cố trước khi người dùng báo lỗi, cung cấp số liệu định lượng để quyết định scale.',
    stackLabels: {
      node: 'Prometheus + Grafana',
      python: 'Prometheus + Sentry',
      go: 'Prometheus + Grafana',
    },
    snippets: {
      node: {
        filename: 'infra/prometheus.yml',
        language: 'yaml',
        caption: 'Prometheus scrape /metrics từ cụm Node.js API mỗi 15 giây.',
        code: `global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'node-api'
    metrics_path: /metrics
    static_configs:
      - targets: ['backend-1:3000', 'backend-2:3000']
  - job_name: 'postgres-exporter'
    static_configs:
      - targets: ['postgres-exporter:9187']`,
      },
      python: {
        filename: 'app/observability.py',
        language: 'python',
        caption: 'Gắn Prometheus Instrumentator và Sentry tracing cho FastAPI.',
        code: `import os
import sentry_sdk
from fastapi import FastAPI
from prometheus_fastapi_instrumentator import Instrumentator

def setup_observability(app: FastAPI) -> None:
    sentry_sdk.init(
        dsn=os.environ["SENTRY_DSN"],
        traces_sample_rate=0.2,
    )
    Instrumentator().instrument(app).expose(app, endpoint="/metrics")`,
      },
      go: {
        filename: 'infra/prometheus.yml',
        language: 'yaml',
        caption: 'Prometheus thu thập metrics promhttp từ cụm Go/Gin ở port 8080.',
        code: `global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'go-api'
    metrics_path: /metrics
    static_configs:
      - targets: ['backend-1:8080', 'backend-2:8080']
  - job_name: 'redis-exporter'
    static_configs:
      - targets: ['redis-exporter:9121']`,
      },
    },
  },

  logging: {
    id: 'logging',
    label: 'Centralized Logs',
    layer: 'ops',
    firstStage: 8,
    role: 'Kho gom log có cấu trúc (JSON kèm request_id) từ tất cả Container về một nơi duy nhất để tìm kiếm và truy vết lỗi.',
    problemSolved:
      'Tránh cảnh phải SSH vào từng container đọc log rời rạc hoặc mất sạch log khi container bị restart/thay thế.',
    stackLabels: {
      node: 'Pino + Grafana Loki',
      python: 'structlog + Sentry',
      go: 'slog + Grafana Loki',
    },
    snippets: {
      node: {
        filename: 'src/logger.ts',
        language: 'typescript',
        caption: 'Structured JSON logging với Pino để Loki index theo requestId.',
        code: `import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: { service: 'api-node' },
  redact: ['req.headers.authorization', 'password'],
});

export function logRequest(requestId: string, durationMs: number) {
  logger.info({ requestId, durationMs }, 'http_request_completed');
}`,
      },
      python: {
        filename: 'app/logging.py',
        language: 'python',
        caption: 'Cấu hình structlog xuất JSON chuẩn cho pipeline log tập trung.',
        code: `import structlog

structlog.configure(
    processors=[
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.add_log_level,
        structlog.processors.JSONRenderer(),
    ]
)

logger = structlog.get_logger(service="api-python")`,
      },
      go: {
        filename: 'internal/logger/slog.go',
        language: 'go',
        caption: 'Sử dụng log/slog chuẩn của Go xuất JSON log hiệu năng cao.',
        code: `package logger

import (
	"log/slog"
	"os"
)

func New() *slog.Logger {
	handler := slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
		Level: slog.LevelInfo,
	})
	return slog.New(handler).With("service", "api-go")
}`,
      },
    },
  },

  backup: {
    id: 'backup',
    label: 'Auto DB Backup',
    layer: 'data',
    firstStage: 8,
    role: 'Tác vụ sao lưu PostgreSQL tự động theo lịch, mã hóa và chuyển bản snapshot sang Object Storage (S3) ngoài máy chủ chính.',
    problemSolved:
      'Đảm bảo khả năng phục hồi thảm họa (Disaster Recovery) khi hỏng ổ cứng, lỗi thao tác xóa nhầm dữ liệu hoặc sự cố máy chủ.',
    stackLabels: {
      node: 'pg_dump -> S3 Cron',
      python: 'pg_dump -> S3 Cron',
      go: 'pg_dump -> S3 Cron',
    },
    snippets: {
      node: {
        filename: 'scripts/backup-postgres.sh',
        language: 'bash',
        caption: 'Cron 02:00 UTC chạy pg_dump, nén gzip và đẩy lên S3 bucket mã hóa.',
        code: `#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date -u +"%Y%m%dT%H%M%SZ")
FILE="/tmp/pg-node-\${STAMP}.sql.gz"

pg_dump "$DATABASE_URL" --no-owner | gzip -9 > "$FILE"
aws s3 cp "$FILE" "s3://app-db-backups/daily/$(basename "$FILE")" --sse AES256
rm -f "$FILE"`,
      },
      python: {
        filename: 'scripts/backup-postgres.sh',
        language: 'bash',
        caption: 'Sao lưu định kỳ PostgreSQL và gửi metric xác nhận sau khi upload S3.',
        code: `#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date -u +"%Y%m%dT%H%M%SZ")
FILE="/tmp/pg-python-\${STAMP}.sql.gz"

pg_dump "$DATABASE_URL" --no-owner | gzip -9 > "$FILE"
aws s3 cp "$FILE" "s3://app-db-backups/daily/$(basename "$FILE")" --sse AES256
rm -f "$FILE"`,
      },
      go: {
        filename: 'scripts/backup-postgres.sh',
        language: 'bash',
        caption: 'Pipeline backup off-site tách biệt hoàn toàn với Volume trên Production.',
        code: `#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date -u +"%Y%m%dT%H%M%SZ")
FILE="/tmp/pg-go-\${STAMP}.sql.gz"

pg_dump "$DATABASE_URL" --no-owner | gzip -9 > "$FILE"
aws s3 cp "$FILE" "s3://app-db-backups/daily/$(basename "$FILE")" --sse AES256
rm -f "$FILE"`,
      },
    },
  },
};
