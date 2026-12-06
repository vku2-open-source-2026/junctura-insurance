<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Giao diện và API Junctura Insurance

[README](../README.md) · [Cấu hình](CONFIGURATION.md) · [Hướng dẫn demo](DEMO.md)

## Giao diện

| Trang | Đường dẫn | Chức năng |
| --- | --- | --- |
| Hàng chờ | `/` | Lọc theo trạng thái, cơ sở và khoảng tiền. Tìm theo mã hồ sơ hoặc mã thành viên rút gọn. Hồ sơ đang xử lý được sắp theo hạn |
| Đối chiếu | `/doi-chieu`, `/doi-chieu/{mã}` | Mở hồ sơ tiếp theo hoặc hồ sơ theo mã, xem gợi ý và hồ sơ liên quan, đối chiếu và ra quyết định |
| Quyết toán | `/quyet-toan` | Xem hồ sơ chờ quyết toán, lập đợt và tải CSV |
| Báo cáo | `/bao-cao` | Xem tỷ lệ không khớp, tiền chấp nhận, giảm trừ, từ chối, chờ quyết toán, đã quyết toán và số hồ sơ quá hạn. Có biểu đồ tháng, bảng số liệu và CSV |
| Lần chia sẻ dữ liệu | `/nhat-ky` | Xem nhật ký gọi năng lực Junctura |

Giao diện hỗ trợ điện thoại, chế độ sáng hoặc tối và thay đổi cỡ chữ. Các màn hình hiển thị trạng thái đang tải, trống, lỗi hoặc thiếu quyền khi phù hợp.

Mỗi lượt đối chiếu hàng loạt xử lý tối đa 25 hồ sơ mới, bắt đầu từ hồ sơ cũ nhất. Giám định viên có thể dừng lượt. Giao diện tự dừng khi dịch vụ không khả dụng, quyền bị từ chối hoặc có ba lần hết thời gian chờ liên tiếp.

## Endpoint

| API | Chức năng |
| --- | --- |
| `GET /healthz` | Kiểm tra máy chủ đang trả lời |
| `GET /api/config` | Đọc cấu hình đăng nhập công khai |
| `GET /api/me` | Đọc thông tin tài khoản hiện tại |
| `GET /api/claims`, `GET /api/claims/:id` | Đọc hàng chờ, chi tiết, lịch sử và hồ sơ liên quan |
| `POST /api/claims/:id/verify` | Gọi `claim-verify` và lưu kết quả thành công |
| `POST /api/claims/:id/decision` | Ghi quyết định hoặc ghi nhận đã nhận giải trình |
| `GET /api/settlements`, `POST /api/settlements` | Liệt kê hồ sơ chờ, các đợt đã lập hoặc lập đợt mới |
| `GET /api/settlements/:id/csv` | Tải CSV của một đợt |
| `GET /api/call-log` | Đọc nhật ký các lần gọi năng lực |
| `GET /api/report`, `GET /api/report.csv` | Đọc báo cáo và tải CSV |

`/healthz` và `/api/config` là công khai. Các API còn lại yêu cầu bearer token và tài khoản thuộc Insurance. Các API nghiệp vụ trả HTTP 403 nếu tài khoản thiếu vai trò `claims-assessor`.

## Đối chiếu, quyết định và quyết toán

Insurance gửi `claimId` và `amountVnd` qua DX-OS với mục đích `claim_review` và ngữ cảnh định danh người bệnh. DX-OS kiểm tra đồng thuận trước khi chuyển yêu cầu đến Hospital. Hospital trả `matches` và `checkedAt` theo [hợp đồng `claim-verify`](https://github.com/vku2-open-source-2026/junctura-health/blob/main/contracts/capabilities/claim-verify.json). Hợp đồng này không cho phép truy cập cấp cứu.

Giao diện yêu cầu xác nhận trước khi ghi quyết định. Chấp nhận cần lần đối chiếu mới nhất khớp. Chấp nhận và từ chối là quyết định cuối cùng. Xem [dữ liệu quyết định và giải trình](DEMO.md#dữ-liệu-quyết-định-và-giải-trình) để biết nội dung yêu cầu và mã lỗi. Giám định viên liên hệ bệnh viện ngoài ứng dụng khi cần giải trình.

Mỗi hồ sơ đã chấp nhận được đưa vào tối đa một đợt. Mã đợt có dạng `QT-yyyymmdd-nn`. Đợt đã lập không sửa được. Máy chủ xử lý tuần tự các thao tác ghi kết quả đối chiếu, quyết định và đợt quyết toán trong cùng tiến trình.

## Xác thực và dữ liệu

Máy chủ kiểm tra chữ ký JWT RS256, nhà cấp, thời hạn và client qua `azp` hoặc `aud`. Trình duyệt chỉ nhận mã thành viên rút gọn dạng `…A1B2C3`. Khóa ứng dụng chỉ dùng trên máy chủ.

Insurance dùng [`@junctura/server-client`](https://www.npmjs.com/package/@junctura/server-client) để gọi năng lực của Hospital và lưu kết quả đối chiếu, quyết định, đợt quyết toán và nhật ký qua `/v2/data`. Các hợp đồng dữ liệu dùng [`@junctura/health-contracts`](https://www.npmjs.com/package/@junctura/health-contracts). Xem [ghi chép đối chiếu hợp đồng DX-OS 0.3.0](UPGRADE-0.3-CHECK.md) để tra các lời gọi Core và mã lỗi.

Nhật ký ghi người gọi, thời điểm và kết quả. Nhật ký và CSV quyết toán không chứa thông tin điều trị. Khi tạo CSV, máy chủ vô hiệu hóa các ô có thể được hiểu là công thức.
