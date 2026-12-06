<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Junctura Insurance

**Junctura Insurance giúp giám định viên bảo hiểm y tế kiểm tra số tiền đề nghị thanh toán với bệnh viện, ghi quyết định có lý do và lập đợt quyết toán cho kế toán.**

[Bắt đầu nhanh](#bắt-đầu-nhanh) · [Tài liệu](#tài-liệu) · [Tổ chức Junctura](https://github.com/vku2-open-source-2026)

## Tổng quan

Giám định viên cần xác định số tiền đề nghị thanh toán có khớp với hồ sơ tại bệnh viện. Insurance gửi yêu cầu qua Junctura và nhận kết quả khớp cùng thời điểm kiểm tra. Hospital giữ chẩn đoán và chi tiết điều trị.

Insurance theo dõi hồ sơ từ hàng chờ đến quyết định và quyết toán. Bản demo dùng dữ liệu giả lập của Junctura Health. Hàng chờ hiện chưa có phân trang, giao hồ sơ cho từng giám định viên hoặc duyệt cấp hai cho hồ sơ giá trị lớn.

| Ai dùng | Làm được gì |
| --- | --- |
| Giám định viên | Lọc hồ sơ theo hạn xử lý, đối chiếu số tiền và ghi quyết định hoặc yêu cầu giải trình |
| Người bệnh | Cấp đồng thuận cho Insurance qua MyHealth |
| Kế toán | Dùng CSV do giám định viên tải từ đợt quyết toán |

### Vị trí trong Junctura

Insurance thuộc Tầng 3, gồm Junctura Health và năm ứng dụng. DX-OS là Core ở Tầng 1. Workspace là ứng dụng dùng chung ở Tầng 2.

| Tầng | Gọi tới | Được gọi bởi |
| --- | --- | --- |
| Tầng 3 · Insurance | DX-OS để đăng nhập, lưu bản ghi và gọi năng lực đối chiếu của Hospital | Trình duyệt của giám định viên |

## Xem nhanh

Ảnh chụp từ bản demo, dữ liệu là dữ liệu giả lập.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/03-claim-mismatch.png" alt="Đối chiếu hồ sơ chi phí"><br><sub><b>Đối chiếu hồ sơ chi phí</b></sub></td>
    <td width="50%"><img src="docs/screenshots/02-queue.png" alt="Hàng chờ giám định"><br><sub><b>Hàng chờ giám định</b></sub></td>
  </tr>
</table>

## Điểm nổi bật

- Ưu tiên hồ sơ sắp đến hạn và gợi ý hồ sơ cần xem kỹ dựa trên số tiền, ngày gửi và lịch sử của cùng thành viên.
- Đối chiếu từng hồ sơ hoặc tối đa 25 hồ sơ mới mỗi lượt, bắt đầu từ hồ sơ cũ nhất.
- Chấp nhận toàn bộ hoặc một phần khi lần đối chiếu mới nhất khớp. Lịch sử giữ lý do quyết định, yêu cầu giải trình và ghi chú phản hồi.
- Gom hồ sơ đã chấp nhận vào đợt quyết toán và tải CSV. Mỗi hồ sơ vào tối đa một đợt.
- Theo dõi tỷ lệ không khớp, số tiền giảm trừ và hồ sơ quá hạn qua báo cáo tháng và CSV.

## Kiến trúc

```mermaid
flowchart LR
  Browser["Trình duyệt giám định viên"]
  Insurance["Máy chủ Insurance"]
  Core["DX-OS"]
  Hospital["Hospital"]
  MyHealth["MyHealth"]

  Browser -->|API giám định| Insurance
  Browser -.->|OIDC với PKCE| Core
  Insurance -->|claim-verify và bản ghi| Core
  MyHealth -->|Đồng thuận của người bệnh| Core
  Core -->|Yêu cầu đối chiếu| Hospital
  Hospital -->|Kết quả và thời điểm kiểm tra| Core
```

Máy chủ lấy tài khoản và hồ sơ demo từ Junctura Health. Khi giám định viên bấm **Đối chiếu**, DX-OS kiểm tra đồng thuận rồi chuyển mã hồ sơ và số tiền cho Hospital. Insurance hiển thị kết quả, lưu lần kiểm tra thành công qua `/v2/data` và dùng kết quả mới nhất khi giám định viên ra quyết định.

- Trình duyệt đăng nhập bằng OIDC với PKCE. Máy chủ xác thực JWT và chỉ cấp quyền giám định cho vai trò `claims-assessor`.
- Người bệnh cấp đồng thuận qua MyHealth. Giao diện phân biệt thiếu đồng thuận, kết quả không khớp và lỗi dịch vụ.
- Trình duyệt chỉ thấy mã thành viên rút gọn. Khóa ứng dụng nằm trên máy chủ. Xem chi tiết trong [tài liệu API](docs/API.md#xác-thực-và-dữ-liệu).

Máy chủ dùng Node.js 24 và SDK Junctura. Giao diện dùng React 19, TypeScript, Vite và Tailwind CSS.

## Bắt đầu nhanh

Cần Git, [Node.js 24](.node-version), DX-OS đang chạy và dữ liệu mẫu đã nạp theo [hướng dẫn Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md). Đặt checkout `junctura-health` cạnh repo này hoặc xem [cách chọn đường dẫn](docs/CONFIGURATION.md).

1. Tải mã nguồn và vào thư mục `junctura-insurance`.

   ```bash
   git clone https://github.com/vku2-open-source-2026/junctura-insurance.git
   cd junctura-insurance
   ```

2. Cài phụ thuộc từ hai lockfile và build giao diện vào `web/dist`.

   ```bash
   npm ci
   npm run web:install
   npm run build
   ```

3. Khởi động máy chủ. Mở <http://localhost:5185> và đăng nhập bằng tài khoản demo `claims-assessor` để thấy hàng chờ. Xem [vị trí tài khoản và mật khẩu demo](docs/CONFIGURATION.md#chạy-demo).

   ```bash
   npm start
   ```

Chạy bộ kiểm thử máy chủ với dữ liệu mẫu và dịch vụ Junctura giả lập.

```bash
npm test
```

## Cấu trúc thư mục

```text
server/       API, xác thực và nghiệp vụ giám định
web/          Ứng dụng React và cấu hình Vite
  src/        Màn hình, đăng nhập và lời gọi API
tests/        Kiểm thử máy chủ và luồng giao diện bổ sung
scripts/      Kiểm tra cú pháp, giấy phép và lưu trữ
docs/         Hướng dẫn, tài liệu tra cứu và ảnh demo
Dockerfile    Đóng gói ứng dụng thành ảnh container
```

## Tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [Cấu hình](docs/CONFIGURATION.md) | Biến môi trường, tài khoản demo, chế độ phát triển và container |
| [Giao diện và API](docs/API.md) | Đường dẫn, endpoint, phân quyền và hợp đồng đối chiếu |
| [Kiểm thử](docs/TESTING.md) | Lệnh kiểm, điều kiện chạy và CI |
| [Demo và ảnh giao diện](docs/DEMO.md) | Chuẩn bị dữ liệu, thao tác theo vai và giải trình |
| [Đối chiếu DX-OS 0.3.0](docs/UPGRADE-0.3-CHECK.md) | Ghi chép khi nâng cấp hợp đồng DX-OS lên 0.3.0 |
| [Hướng dẫn Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md) · [Compose](https://github.com/vku2-open-source-2026/junctura-health/blob/main/compose.suite.yaml) | Dựng và vận hành bộ ứng dụng |
| [Phạm vi ứng dụng](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/APPS.md) · [Quy tắc thiết kế](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/DESIGN.md) | Vai trò từng ứng dụng và quy ước giao diện Health |
| [DX-OS](https://github.com/vku2-open-source-2026/junctura-dxos) · [Workspace](https://github.com/vku2-open-source-2026/junctura-workspace) | Core ở Tầng 1 và ứng dụng dùng chung ở Tầng 2 |
| [Lịch sử thay đổi](CHANGELOG.md) · [Giấy phép phụ thuộc](THIRD-PARTY.md) | Các bản phát hành và thông báo giấy phép bên thứ ba |

## Đóng góp

- Mở [issue](https://github.com/vku2-open-source-2026/junctura-insurance/issues) để báo lỗi hoặc đề xuất.
- Đọc [hướng dẫn đóng góp](CONTRIBUTING.md) và [quy tắc ứng xử](CODE_OF_CONDUCT.md) trước khi gửi Pull Request.
- Báo lỗ hổng theo [SECURITY.md](SECURITY.md).

## Giấy phép

[Apache-2.0](LICENSE) · [Thông báo bản quyền](NOTICE)
