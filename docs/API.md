<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Giao diện và API Junctura Insurance

[README](../README.md) · [Cấu hình](CONFIGURATION.md) · [Hướng dẫn demo](DEMO.md)

## Giao diện

| Trang | Đường dẫn | Chức năng |
| --- | --- | --- |
| Hàng chờ | `/` | Lọc theo trạng thái, cơ sở và khoảng tiền. Tìm theo mã hồ sơ hoặc mã thành viên rút gọn. Hàng chờ xếp hồ sơ đang xử lý theo hạn |
| Đối chiếu | `/doi-chieu`, `/doi-chieu/{mã}` | Mở hồ sơ tiếp theo hoặc mở một hồ sơ theo mã. Xem gợi ý và hồ sơ liên quan. Đối chiếu và ra quyết định |
| Quyết toán | `/quyet-toan` | Xem hồ sơ chờ quyết toán, lập đợt và tải CSV |
| Báo cáo | `/bao-cao` | Xem tỷ lệ không khớp và số hồ sơ quá hạn. Báo cáo cũng cho biết các khoản tiền chấp nhận, giảm trừ, từ chối, chờ quyết toán và đã quyết toán. Có biểu đồ theo tháng, bảng số liệu và CSV |
| Lần chia sẻ dữ liệu | `/nhat-ky` | Xem nhật ký các lần gọi năng lực Junctura |

Bạn có thể dùng giao diện trên điện thoại, chuyển giữa chế độ sáng và tối, hoặc đổi cỡ chữ. Tùy tình huống, màn hình báo đang tải, không có dữ liệu, có lỗi hoặc thiếu quyền.

Mỗi lượt đối chiếu hàng loạt xử lý tối đa 25 hồ sơ mới, bắt đầu từ hồ sơ cũ nhất. Giám định viên có thể dừng lượt đang chạy. Giao diện tự dừng lượt nếu dịch vụ không khả dụng, yêu cầu bị từ chối do thiếu quyền hoặc hết thời gian chờ ba lần liên tiếp.

## Endpoint

| API | Chức năng |
| --- | --- |
| `GET /healthz` | Kiểm tra xem máy chủ có phản hồi không |
| `GET /api/config` | Đọc cấu hình đăng nhập công khai |
| `GET /api/me` | Đọc thông tin tài khoản hiện tại |
| `GET /api/claims`, `GET /api/claims/:id` | Xem hàng chờ, chi tiết hồ sơ, lịch sử và hồ sơ liên quan |
| `POST /api/claims/:id/verify` | Gọi `claim-verify` và lưu kết quả nếu gọi thành công |
| `POST /api/claims/:id/decision` | Lưu quyết định hoặc đánh dấu đã nhận giải trình |
| `GET /api/settlements`, `POST /api/settlements` | Xem danh sách hồ sơ chờ quyết toán và các đợt đã lập, hoặc lập đợt mới |
| `GET /api/settlements/:id/csv` | Tải CSV của một đợt |
| `GET /api/call-log` | Đọc nhật ký các lần gọi năng lực |
| `GET /api/report`, `GET /api/report.csv` | Đọc báo cáo và tải CSV |

`/healthz` và `/api/config` cho phép truy cập công khai. Để gọi các API còn lại, bạn cần bearer token và tài khoản thuộc Insurance. API nghiệp vụ trả HTTP 403 nếu tài khoản thiếu vai trò `claims-assessor`.

## Đối chiếu, quyết định và quyết toán

Insurance gửi `claimId` và `amountVnd` qua DX-OS. Yêu cầu có mục đích `claim_review` và kèm ngữ cảnh định danh người bệnh. DX-OS kiểm tra đồng thuận trước khi chuyển yêu cầu đến Hospital. Hospital trả về `matches` và `checkedAt` theo [hợp đồng `claim-verify`](https://github.com/vku2-open-source-2026/junctura-health/blob/main/contracts/capabilities/claim-verify.json). Hợp đồng này không cho phép truy cập cấp cứu.

Giao diện yêu cầu giám định viên xác nhận trước khi lưu quyết định. Giám định viên chỉ có thể chấp nhận hồ sơ nếu kết quả đối chiếu mới nhất khớp. Cả chấp nhận và từ chối đều là quyết định cuối cùng. Xem [dữ liệu quyết định và giải trình](DEMO.md#dữ-liệu-quyết-định-và-giải-trình) để biết nội dung yêu cầu và mã lỗi. Khi cần giải trình, giám định viên liên hệ bệnh viện ngoài ứng dụng.

Mỗi hồ sơ đã được chấp nhận có thể nằm trong tối đa một đợt quyết toán. Mã đợt có dạng `QT-yyyymmdd-nn`. Đợt đã lập không sửa được. Trong cùng một tiến trình, máy chủ xử lý từng thao tác ghi kết quả đối chiếu, quyết định hoặc đợt quyết toán theo thứ tự.

## Xác thực và dữ liệu

Máy chủ kiểm tra chữ ký JWT RS256, bên cấp token và thời hạn. Với client, máy chủ kiểm tra qua `azp` hoặc `aud`. Trình duyệt chỉ nhận mã thành viên rút gọn dạng `…A1B2C3`. Khóa ứng dụng chỉ dùng trên máy chủ.

Insurance dùng [`@junctura/server-client`](https://www.npmjs.com/package/@junctura/server-client) để gọi năng lực của Hospital và lưu kết quả đối chiếu, quyết định, đợt quyết toán và nhật ký qua `/v2/data`. Hợp đồng dữ liệu lấy từ gói [`@junctura/health-contracts`](https://www.npmjs.com/package/@junctura/health-contracts).

Nhật ký ghi lại ai gọi, gọi lúc nào và kết quả ra sao. Cả nhật ký lẫn CSV quyết toán đều không chứa thông tin điều trị. Khi tạo CSV, máy chủ vô hiệu hóa những ô có thể bị đọc thành công thức.
