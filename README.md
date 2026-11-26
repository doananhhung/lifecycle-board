# Lifecycle Board — Tiến hóa kiến trúc từ Local đến Production

**Lifecycle Board** là bảng sơ đồ tương tác giúp hệ thống hóa lộ trình tiến hóa kiến trúc một ứng dụng web tổng quát qua **8 vòng đời** — từ một trang **Static Frontend** tối giản đến hệ thống **Production** đầy đủ Cache, Message Queue, Docker Container, Nginx Load Balancer, CI/CD tự động và Observability.

---

## Tính năng chính

- **Lộ trình 8 vòng đời tăng tiến:** Chuyển mượt giữa các vòng `01` đến `08`, gắn nhãn rõ từng thành phần **MỚI** (`+ MỚI`) và **NÂNG CẤP** (`↑ UP`), đồng thời tách bạch hai vùng **Build-time Pipeline** và **Run-time Environment** từ Vòng 5 trở đi.
- **Chuyển đổi 3 bộ Tech Stack trực tiếp:** Đổi nhanh giữa `Node.js / TypeScript`, `Python / FastAPI` và `Go / Gin` — toàn bộ nhãn công nghệ trên sơ đồ và mã nguồn cấu hình (**Config Snippet**) cập nhật đồng bộ tức thì.
- **Mô phỏng luồng gói tin tương tác (`@xyflow/react`):** Chạy từng bước hoặc tự động theo kịch bản (Cache Hit/Miss, Async Background Job, Build-time $\rightarrow$ Run-time, HTTPS Load Balancing, CI/CD Auto Deploy, CDN & Telemetry, Backup & Alert) kèm thanh thuyết minh từng hop.
- **Chế độ tập trung thay đổi (`Chỉ nổi bật MỚI`):** Làm mờ các thành phần nền cũ để nhìn rõ chính xác những thành phần và kết nối vừa thêm/nâng cấp ở vòng hiện tại.
- **Hệ giao diện kép (Dual-Theme):** Chuyển đổi trực tiếp giữa **Dark Telemetry** (mặc định) và **Swiss Blueprint** (Light Mode lưới kỹ thuật 0px), tự lưu tùy chọn vào `localStorage`.
- **Thiết kế đáp ứng (Desktop & Mobile):** Bố cục 2 cột trên màn hình lớn và thanh trượt **Bottom Sheet** cho bảng chi tiết thành phần trên màn hình `< 1024px`.

---

## 8 vòng đời kiến trúc

| Vòng | Tên vòng | Điểm bổ sung chính | Nút cổ chai giải quyết | Chỉ số (`Tải / Ổn định / Phản hồi / Ops`) |
| :---: | :--- | :--- | :--- | :---: |
| **01** | Khởi nguyên (Static FE) | Browser Client, Static Frontend | Chạy giao diện web cơ bản, chưa có bảo mật nghiệp vụ hay lưu dữ liệu tập trung | `15 / 20 / 35 / 10` |
| **02** | Fullstack cơ bản | Backend API, PostgreSQL DB | Tách lớp nghiệp vụ server và lưu trữ ACID bền vững cho nhiều người dùng | `30 / 35 / 45 / 22` |
| **03** | Tăng tốc với Cache | Redis Cache (`Cache-Aside`) | Giảm tải truy vấn đọc lặp lại xuống DB và hạ độ trễ API xuống mức mili-giây | `50 / 48 / 72 / 34` |
| **04** | Xử lý bất đồng bộ | Message Queue, Background Worker | Tách tác vụ nặng khỏi luồng HTTP đồng bộ để tránh timeout | `62 / 58 / 80 / 46` |
| **05** | Đóng gói Container | Vùng Build-time (`Dockerfile`, `Image`, `Registry`) & Run-time (`Docker Compose`) | Xóa lỗi môi trường dev/server khác nhau bằng Image bất biến và mạng container | `66 / 70 / 80 / 58` |
| **06** | Cổng vào & Cân bằng tải | Nginx Reverse Proxy (TLS 1.3), Backend Replica `#2` | Chuẩn hóa cổng HTTPS duy nhất và mở rộng ngang nhiều bản sao Stateless | `82 / 84 / 86 / 68` |
| **07** | Tự động Deploy (Production) | Git Repository, CI/CD Pipeline, DNS / Domain | Loại bỏ deploy thủ công dễ lỗi bằng pipeline kiểm thử & cập nhật Zero-downtime | `88 / 90 / 88 / 78` |
| **08** | Vận hành & Quan sát | Edge CDN / S3, Monitoring, Centralized Logs, Automated Backup | Tăng tốc tài nguyên tĩnh toàn cầu, giám sát lỗi sớm và sao lưu phục hồi DB | `95 / 96 / 94 / 90` |

---

## 3 bộ Tech Stack hỗ trợ

| Thành phần | `Node.js / TS` (mặc định) | `Python / FastAPI` | `Go / Gin` |
| :--- | :--- | :--- | :--- |
| Frontend | React + Vite SPA | React + Vite SPA | React + Vite SPA |
| Backend API | Node.js / Express | Python / FastAPI | Go / Gin |
| Database | PostgreSQL 16 (`pg`) | PostgreSQL 16 (`asyncpg`) | PostgreSQL 16 (`pgxpool`) |
| Cache / Broker | Redis 7 (`ioredis`) | Redis 7 (`redis-py`) | Redis 7 (`go-redis`) |
| Queue & Worker | BullMQ Worker | Celery Worker | Asynq Worker |
| Base Docker Image | `node:20-alpine` (Multi-stage) | `python:3.12-slim` (Multi-stage) | `gcr.io/distroless/static` (Multi-stage) |
| Edge / CI-CD / Ops | Nginx, GitHub Actions + GHCR, Prometheus/Grafana/Loki, S3 + CDN | Nginx, GitHub Actions + GHCR, Prometheus/Grafana/Sentry, S3 + CDN | Nginx, GitHub Actions + GHCR, Prometheus/Grafana/Loki, S3 + CDN |

---

## Phím tắt điều hướng

| Phím tắt | Tác dụng |
| :--- | :--- |
| `ArrowLeft` | Chuyển về vòng đời kiến trúc trước đó |
| `ArrowRight` | Chuyển sang vòng đời kiến trúc tiếp theo |
| `Space` | Chạy hoặc dừng mô phỏng luồng gói tin của kịch bản đang chọn |
| `Escape` | Đóng bảng chi tiết trên Mobile/Tablet hoặc đóng gợi ý thao tác nhanh |

> [!NOTE]
> Phím tắt toàn cục tự động bỏ qua khi con trỏ đang nằm trong ô nhập liệu (`input`, `textarea`, `select`, `contentEditable`).

---

## Lệnh phát triển & kiểm chứng

Chạy toàn bộ lệnh bên dưới từ thư mục `lifecycle-board/`:

```bash
# Cài đặt đầy đủ dependencies theo lockfile
npm ci

# Khởi chạy dev server cục bộ
npm run dev

# Kiểm tra kiểu TypeScript ở chế độ strict
npm run typecheck

# Kiểm tra quy tắc ESLint
npm run lint

# Chạy toàn bộ bộ test (State, Data Integrity, Canvas, Chrome/Inspector, Integration)
npm run test

# Đóng gói bản build production
npm run build

# Xem trước bản build production cục bộ
npm run preview
```

---

## Cấu trúc mã nguồn

- [App.tsx](./src/App.tsx) — Khung ứng dụng chính, tích hợp toàn bộ state, phím tắt toàn cục và bố cục đáp ứng.
- [useBoardState.ts](./src/state/useBoardState.ts) — Quản lý trạng thái vòng đời, stack, theme, diff focus, persistence `localStorage`.
- [architecture.ts](./src/types/architecture.ts) — Hợp đồng kiểu TypeScript nghiêm ngặt cho toàn bộ dữ liệu kiến trúc.
- [theme.css](./src/styles/theme.css) — Hệ token CSS hai giao diện (`dark-telemetry` và `swiss-blueprint`) cùng ghi đè React Flow.
- [src/data/](./src/data/index.ts) — Dữ liệu 3 stack ([stacks.ts](./src/data/stacks.ts)), danh mục 19 node + config snippets ([nodes.ts](./src/data/nodes.ts)), và ma trận 8 vòng đời ([stages.ts](./src/data/stages.ts)).
- [src/components/canvas/](./src/components/canvas/index.ts) — Engine sơ đồ `@xyflow/react`, node tối giản, vùng phân khu và thanh điều khiển mô phỏng luồng.
- [src/components/chrome/](./src/components/chrome/index.ts) — Thanh công cụ trên cùng, thanh bước 8 vòng đời, thanh 4 chỉ số đánh đổi và gợi ý lần đầu.
- [src/components/inspector/](./src/components/inspector/index.ts) — Bảng chi tiết Vai trò / Config Snippet kèm nút sao chép mã nguồn.
- [integration.test.tsx](./src/__tests__/integration.test.tsx) — Bộ kiểm thử tích hợp end-to-end cho toàn bộ ứng dụng.
