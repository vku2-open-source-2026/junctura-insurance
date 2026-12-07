<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Demo Junctura Insurance

[README](../README.md) · [Hướng dẫn Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md)

## Chuẩn bị mã nguồn và dữ liệu

Chọn phiên bản theo [manifest Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/suite.json). Nếu dùng bản phát hành, tải gói mã nguồn và tệp `.sha256` đi kèm từ [Releases](https://github.com/vku2-open-source-2026/junctura-insurance/releases). Trong thư mục chứa gói, chạy `sha256sum -c` với tệp checksum rồi mới giải nén. Vào thư mục vừa giải nén để cài các gói phụ thuộc, build và chạy ứng dụng theo [hướng dẫn bắt đầu nhanh](../README.md#bắt-đầu-nhanh).

Làm theo hướng dẫn Suite để chuẩn bị Core, rồi chạy `npm run local:up` trong DX-OS. Trong Health, chạy `npm run demo:setup` để tạo tài khoản và cấu hình. Sau đó chạy `npm run demo:seed` để nạp dữ liệu mẫu. Insurance đọc tài khoản và hồ sơ từ `seed/data` trong Health. Để giữ nguyên khoảng cách giữa các ngày gửi, Insurance dời ngày gửi dựa trên số ngày nguyên kể từ ngày tham chiếu của bộ dữ liệu.

## Thao tác theo vai

1. Mở <http://localhost:5185> và đăng nhập bằng tài khoản demo của giám định viên. Trong hàng chờ, lọc theo cơ sở hoặc khoảng số tiền. Nếu cần tìm một hồ sơ, dùng mã hồ sơ hoặc mã thành viên. Với mỗi hồ sơ còn mở, hàng chờ hiển thị số ngày còn lại hoặc số ngày đã quá hạn.
2. Mở một hồ sơ, xem mục **Cần xem kỹ** và danh sách hồ sơ khác của thành viên. Hệ thống đưa ra gợi ý nếu thành viên có hồ sơ khác trong vòng 30 ngày hoặc có hồ sơ khác từng không khớp hay bị từ chối. Nếu hàng chờ có ít nhất năm hồ sơ, hệ thống cũng đưa ra gợi ý khi số tiền của hồ sơ vượt hai lần trung vị của hàng chờ. Giám định viên vẫn có thể ra quyết định.
3. Bấm **Đối chiếu**. Để đối chiếu, Hospital cần công bố năng lực `claim-verify` và người bệnh cần cấp đồng thuận cho Insurance trong MyHealth. Nếu cả mã hồ sơ và số tiền đều khớp với dữ liệu của Hospital, giao diện báo **Khớp** và hiển thị thời điểm kiểm tra. Ứng dụng có thông báo riêng cho từng trường hợp thiếu đồng thuận, Hospital chưa công bố năng lực hoặc hết thời gian chờ Hospital phản hồi.
4. Chọn quyết định, nhập lý do rồi xác nhận. Với hồ sơ khớp, bạn có thể chấp nhận toàn bộ số tiền đề nghị hoặc nhập số tiền thấp hơn. Lịch sử ghi số tiền được chấp nhận. Báo cáo tính phần giảm trừ. Khi hồ sơ đã được chấp nhận hoặc từ chối, ứng dụng khóa quyết định.
5. Nếu cần giải trình, ghi yêu cầu rồi liên hệ bệnh viện ngoài ứng dụng. Trong lúc chờ phản hồi, ứng dụng ẩn lựa chọn ghi thêm yêu cầu. Khi bệnh viện phản hồi, chọn **Đã nhận giải trình** rồi nhập ghi chú từ 3 đến 500 ký tự. Lịch sử lưu thời điểm, nội dung và người ghi nhận. Sau khi ghi nhận, hồ sơ trở về trạng thái của lần đối chiếu gần nhất. Nếu đối chiếu lại sau khi ghi yêu cầu và kết quả khớp, hồ sơ cũng trở về **Khớp**.
6. Trong **Quyết toán**, lập đợt cho các hồ sơ đã chấp nhận và đang chờ quyết toán, rồi tải CSV. Xem số liệu trong **Báo cáo**. Mục **Lần chia sẻ dữ liệu** ghi lại người gọi, thời gian và kết quả.

## Dữ liệu quyết định và giải trình

`POST /api/claims/:id/decision` nhận `kind` là `accepted`, `rejected` hoặc `explain`. Gửi kèm `reason` dài từ 10 đến 300 ký tự. Khi chấp nhận hồ sơ, bạn có thể gửi thêm `approvedAmountVnd`. Giá trị là số nguyên tính bằng VND, từ 1 đến số tiền đề nghị. Bỏ qua trường này để chấp nhận toàn bộ số tiền.

Để ghi nhận phản hồi, gửi `{"kind":"explain-received","note":"Đã nhận phản hồi."}` đến cùng endpoint. API trả `409 explain-pending` nếu đã có yêu cầu đang chờ. Nếu bạn ghi nhận phản hồi cho hồ sơ còn mở và hồ sơ đó không chờ giải trình, API trả `409 no-explain-pending`. Sau lần ghi nhận đầu tiên, chi tiết hồ sơ có thêm `explanationReceipts` với các trường `at`, `note`, `assessorName` và `recordId`.

## Kiểm thử luồng giao diện

Cài các gói phụ thuộc của giao diện bằng `npm run web:install`. Từ thư mục gốc của repo, dùng lệnh bên dưới để chạy Vitest đã cài với [cấu hình kiểm thử luồng](../tests/vitest.config.mts). Vitest sẽ chạy [`insurance-workflow.test.tsx`](../tests/insurance-workflow.test.tsx) với API giả lập.

```bash
./web/node_modules/.bin/vitest run --config tests/vitest.config.mts
```

## Ảnh chụp giao diện

Các ảnh chụp dùng dữ liệu giả lập. Một số nhãn trong ảnh có thể khác với bản hiện tại.

| | |
| --- | --- |
| ![Hàng chờ hồ sơ](screenshots/02-queue.png) **Hàng chờ** với hạn xử lý, bộ lọc và gợi ý cần xem kỹ | ![Hồ sơ không khớp](screenshots/03-claim-mismatch.png) **Đối chiếu** với kết quả không khớp và lý do quyết định |
| ![Đợt quyết toán](screenshots/10-settlements.png) **Quyết toán** và tải CSV | ![Báo cáo theo tháng](screenshots/06-reports.png) **Báo cáo** với tỷ lệ không khớp và biểu đồ tháng |
| ![Chưa có đồng thuận](screenshots/04-claim-no-consent.png) **Chưa có đồng thuận** | ![Nhật ký Junctura](screenshots/07-call-log.png) **Nhật ký** người gọi, thời điểm và kết quả |
| ![Hàng chờ trên điện thoại](screenshots/08-queue-phone.png) **Hàng chờ trên điện thoại** | ![Hồ sơ trên điện thoại](screenshots/09-claim-phone.png) **Hồ sơ trên điện thoại** |
