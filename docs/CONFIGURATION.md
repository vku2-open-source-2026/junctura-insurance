<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Cấu hình Junctura Insurance

[Bắt đầu nhanh](../README.md#bắt-đầu-nhanh) · [API](API.md) · [Kiểm thử](TESTING.md)

Máy chủ ưu tiên giá trị trong biến môi trường hơn giá trị trong file cấu hình demo. Với hai biến chọn đường dẫn và biến proxy của Vite, mỗi tiến trình chỉ đọc giá trị từ môi trường của chính nó. Xem [mẫu cấu hình](../.env.example) và [mã nạp cấu hình](../server/config.mjs).

| Biến | Bắt buộc | Mặc định | Ý nghĩa |
| --- | --- | --- | --- |
| `JUNCTURA_HEALTH_DIR` | Không | `../junctura-health` | Thư mục Health chứa tài khoản, hồ sơ mẫu và cấu hình demo |
| `JUNCTURA_INSURANCE_ENV` | Không | `.junctura/demo/junctura-insurance.env` trong thư mục Health | Đường dẫn đến file cấu hình khác |
| `JUNCTURA_ISSUER`, `JUNCTURA_WEB_CLIENT_ID` | Có | Từ file demo nếu có | Issuer và client OIDC của trình duyệt |
| `JUNCTURA_URL`, `JUNCTURA_APP_CLIENT_ID`, `JUNCTURA_APP_CLIENT_SECRET` | Cần khi gọi Junctura và dùng kho bản ghi | Từ file demo nếu có | URL DX-OS và thông tin xác thực của máy chủ |
| `JUNCTURA_CONSOLE_URL`, `JUNCTURA_APP_ID` | Không | Từ file demo nếu có | URL công khai của DX-OS Console và ID ứng dụng. Cần cả hai để tạo liên kết đến bản ghi nguồn |
| `PORT`, `WEB_PORT` | Không | `5185` nếu cả hai biến đều chưa được đặt | Cổng máy chủ. Máy chủ ưu tiên `PORT` hơn `WEB_PORT`. Lệnh chạy ở chế độ phát triển dùng `--port 5195` |
| `HOST` | Không | `127.0.0.1` | Địa chỉ lắng nghe. Dockerfile đặt `0.0.0.0` |
| `INSURANCE_SLA_DAYS` | Không | `30` | Số ngày cho phép xử lý, tính từ ngày gửi. Dùng số nguyên từ 1 đến 365 |
| `INSURANCE_STATIC_DIR` | Không | `web/dist` | Thư mục giao diện đã build |
| `INSURANCE_API` | Không | `http://127.0.0.1:5195` | Địa chỉ Vite chuyển tiếp yêu cầu `/api` đến |

## Chạy demo

Chọn phiên bản theo [manifest Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/suite.json). Bản build từ mã nguồn lấy phiên bản trong [`package.json`](../package.json). Làm theo [hướng dẫn chạy Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md) để chuẩn bị DX-OS, cấu hình và dữ liệu mẫu. Bạn cần Docker và Docker Compose để dựng cả Suite theo hướng dẫn đó.

Dùng tài khoản Insurance có vai trò `claims-assessor` trong `seed/data/accounts.json` của Health. Nếu bạn chưa đặt `DEMO_PASSWORD` khi thiết lập, Health tạo mật khẩu demo và lưu vào `.junctura/demo/accounts.env`. Để Insurance đối chiếu được, Hospital cần công bố `claim-verify` và người bệnh cần cấp đồng thuận qua MyHealth. Xem [các bước thao tác demo](DEMO.md#thao-tác-theo-vai).

## Phát triển giao diện

Cài các gói phụ thuộc theo mục [Bắt đầu nhanh](../README.md#bắt-đầu-nhanh). Sau đó, chạy máy chủ API ở một terminal và Vite ở terminal khác. Mặc định, Vite chạy ở cổng 5185 và chuyển tiếp yêu cầu `/api` đến cổng 5195.

```bash
npm run dev:server
```

```bash
npm run dev
```

Giao diện là một SPA dùng React 19, TypeScript, Vite, Tailwind CSS, `lucide-react` và các component từ [`@junctura/health-ui`](https://www.npmjs.com/package/@junctura/health-ui). Máy chủ dùng `node:http` để phục vụ API và bản build giao diện.

## Container và lưu trữ

[Dockerfile](../Dockerfile) build image qua nhiều giai đoạn. Docker chạy container bằng tài khoản khác root và kiểm tra trạng thái qua `/healthz`. Xem [Compose của Health](https://github.com/vku2-open-source-2026/junctura-health/blob/main/compose.suite.yaml) để chạy Insurance cùng các ứng dụng khác.

DX-OS lưu bản ghi của Insurance. Máy chủ Insurance không dùng SQLite hay ghi file dữ liệu, cũng không cần volume để lưu bản ghi.

Repo khai báo thông tin SPDX trong từng file hoặc trong [`REUSE.toml`](../REUSE.toml). Khi cài, trình quản lý gói dùng các phiên bản trong lockfile. Mỗi gói phụ thuộc giữ giấy phép riêng. Xem danh sách trong [THIRD-PARTY.md](../THIRD-PARTY.md). Bản build web cung cấp thông báo tại `/notices/THIRD-PARTY-NOTICES.txt`.
