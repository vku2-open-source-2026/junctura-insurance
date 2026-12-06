<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Cấu hình Junctura Insurance

[Bắt đầu nhanh](../README.md#bắt-đầu-nhanh) · [API](API.md) · [Kiểm thử](TESTING.md)

Biến môi trường của máy chủ được ưu tiên hơn giá trị trong tệp cấu hình demo. Hai biến chọn đường dẫn và biến proxy Vite chỉ đọc từ môi trường của tiến trình tương ứng. Xem [mẫu cấu hình](../.env.example) và [mã nạp cấu hình](../server/config.mjs).

| Biến | Bắt buộc | Mặc định | Ý nghĩa |
| --- | --- | --- | --- |
| `JUNCTURA_HEALTH_DIR` | Không | `../junctura-health` | Thư mục Health chứa tài khoản, hồ sơ mẫu và cấu hình demo |
| `JUNCTURA_INSURANCE_ENV` | Không | `.junctura/demo/junctura-insurance.env` trong thư mục Health | Chọn tệp cấu hình khác |
| `JUNCTURA_ISSUER`, `JUNCTURA_WEB_CLIENT_ID` | Có | Từ tệp demo nếu có | Nhà cấp định danh và client OIDC của trình duyệt |
| `JUNCTURA_URL`, `JUNCTURA_APP_CLIENT_ID`, `JUNCTURA_APP_CLIENT_SECRET` | Có để gọi Junctura và dùng kho bản ghi | Từ tệp demo nếu có | URL DX-OS và thông tin xác thực của máy chủ |
| `JUNCTURA_CONSOLE_URL`, `JUNCTURA_APP_ID` | Không | Từ tệp demo nếu có | URL công khai của DX-OS Console và ID ứng dụng. Liên kết bản ghi nguồn cần cả hai |
| `PORT`, `WEB_PORT` | Không | `5185` nếu cả hai vắng mặt | Cổng máy chủ, ưu tiên `PORT` trước `WEB_PORT`. Lệnh phát triển dùng `--port 5195` |
| `HOST` | Không | `127.0.0.1` | Địa chỉ lắng nghe. Dockerfile đặt `0.0.0.0` |
| `INSURANCE_SLA_DAYS` | Không | `30` | Hạn xử lý kể từ ngày gửi, nhận số nguyên từ 1 đến 365 |
| `INSURANCE_STATIC_DIR` | Không | `web/dist` | Thư mục giao diện đã build |
| `INSURANCE_API` | Không | `http://127.0.0.1:5195` | Đích proxy `/api` của Vite |

## Chạy demo

Chọn phiên bản theo [manifest Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/suite.json). Bản dựng từ mã nguồn mang phiên bản trong [`package.json`](../package.json). Xem [hướng dẫn chạy Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md) để chuẩn bị DX-OS, cấu hình và dữ liệu mẫu. Cách dựng cả Suite trong hướng dẫn đó cần Docker và Docker Compose.

Dùng tài khoản Insurance có vai trò `claims-assessor` trong `seed/data/accounts.json` của Health. Nếu lúc thiết lập vắng `DEMO_PASSWORD`, Health lưu mật khẩu demo được sinh trong `.junctura/demo/accounts.env`. Để đối chiếu thành công, Hospital cần công bố `claim-verify` và người bệnh cần cấp đồng thuận qua MyHealth. Xem [các bước thao tác demo](DEMO.md#thao-tác-theo-vai).

## Phát triển giao diện

Sau khi cài phụ thuộc theo [Bắt đầu nhanh](../README.md#bắt-đầu-nhanh), chạy máy chủ API ở một terminal và Vite ở terminal khác. Vite dùng cổng 5185 và chuyển `/api` tới cổng 5195 theo mặc định.

```bash
npm run dev:server
```

```bash
npm run dev
```

Giao diện là SPA dùng React 19, TypeScript, Vite, Tailwind CSS, `lucide-react` và các thành phần của [`@junctura/health-ui`](https://www.npmjs.com/package/@junctura/health-ui). Máy chủ dùng `node:http` để phục vụ API và bản build giao diện.

## Container và lưu trữ

[Dockerfile](../Dockerfile) build nhiều giai đoạn, chạy với tài khoản không phải root và kiểm tra sức khỏe qua `/healthz`. Xem [Compose của Health](https://github.com/vku2-open-source-2026/junctura-health/blob/main/compose.suite.yaml) để chạy Insurance cùng các ứng dụng khác.

DX-OS lưu bản ghi của Insurance. Máy chủ Insurance không dùng SQLite, không ghi tệp dữ liệu và không cần volume để lưu bản ghi.

Repo khai báo siêu dữ liệu SPDX trong tệp hoặc trong [`REUSE.toml`](../REUSE.toml). Các phụ thuộc được cài theo lockfile và giữ giấy phép riêng, liệt kê tại [THIRD-PARTY.md](../THIRD-PARTY.md). Bản web đã build phục vụ thông báo tại `/notices/THIRD-PARTY-NOTICES.txt`.
