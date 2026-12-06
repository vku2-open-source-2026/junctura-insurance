<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Kiểm thử Junctura Insurance

[Bắt đầu nhanh](../README.md#bắt-đầu-nhanh) · [Cấu hình](CONFIGURATION.md) · [API](API.md)

## Lệnh kiểm

Chạy các lệnh từ gốc repo. Bộ kiểm thử máy chủ dùng `node:test`. Giao diện dùng Vitest và Testing Library.

| Lệnh | Phạm vi và điều kiện |
| --- | --- |
| `npm test` | Kiểm thử xác thực, hồ sơ, quyết định, quyết toán, báo cáo, kho bản ghi và lỗi Junctura. Chạy `npm ci` trước. Bộ test dùng dữ liệu mẫu trong `tests/` và giả lập dịch vụ Junctura |
| `npm run web:test` | Kiểm thử xác thực phía web, định dạng, hàng chờ, hồ sơ, đối chiếu hàng loạt, quyết toán và báo cáo. Chạy `npm run web:install` trước |
| `npm run check` | Kiểm tra cú pháp JavaScript, header SPDX, tệp giấy phép và phụ thuộc trong repo Git |
| `npm run check:storage` | Kiểm tra mã máy chủ không dùng SQLite hoặc ghi tệp dữ liệu cục bộ |
| `npm run check:reuse` | Kiểm tra REUSE 3.3. Cài bộ kiểm tra Python theo [`requirements-reuse.txt`](../requirements-reuse.txt) trước |

Xem [kiểm thử luồng giao diện](DEMO.md#kiểm-thử-luồng-giao-diện) để chạy bài kiểm thử bổ sung với API giả lập.

## CI

[GitHub Actions](../.github/workflows/ci.yml) chạy năm lệnh trên khi đẩy thay đổi lên `main` hoặc khi mở hay cập nhật Pull Request vào `main`. CI cài phụ thuộc bằng npm, build giao diện và kiểm tra thông báo giấy phép trong ảnh Docker.
