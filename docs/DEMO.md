<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Demo Junctura Insurance

[README](../README.md) · [Hướng dẫn Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md)

## Chuẩn bị mã nguồn và dữ liệu

Chọn phiên bản theo [manifest Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/suite.json). Nếu dùng gói phát hành, tải gói mã nguồn và tệp `.sha256` đi kèm từ [Releases](https://github.com/vku2-open-source-2026/junctura-insurance/releases). Chạy `sha256sum -c` với tệp checksum trong thư mục chứa gói trước khi giải nén. Sau đó cài phụ thuộc, build và chạy ứng dụng từ thư mục đã giải nén theo [hướng dẫn bắt đầu nhanh](../README.md#bắt-đầu-nhanh).

Theo hướng dẫn Suite, chạy `npm run local:up` trong DX-OS sau bước chuẩn bị Core. Trong Health, chạy `npm run demo:setup` để tạo tài khoản và cấu hình, rồi `npm run demo:seed` để nạp dữ liệu mẫu. Insurance đọc tài khoản và hồ sơ từ `seed/data` trong Health. Ứng dụng dịch ngày gửi theo số ngày nguyên kể từ ngày tham chiếu của bộ dữ liệu để giữ khoảng cách thời gian giữa các hồ sơ.

## Thao tác theo vai

1. Mở <http://localhost:5185> và đăng nhập bằng tài khoản demo giám định viên. Mở hàng chờ, lọc theo cơ sở hoặc khoảng số tiền, hoặc tìm bằng mã hồ sơ hay mã thành viên. Các hồ sơ còn mở hiển thị số ngày còn lại hoặc quá hạn.
2. Mở một hồ sơ và xem mục **Cần xem kỹ** cùng danh sách hồ sơ khác của thành viên. Gợi ý xuất hiện khi có hồ sơ khác trong vòng 30 ngày, khi số tiền vượt hai lần trung vị của hàng chờ có ít nhất năm hồ sơ, hoặc khi thành viên có hồ sơ khác từng không khớp hay bị từ chối. Giám định viên vẫn có thể ra quyết định.
3. Bấm **Đối chiếu**. Hospital cần công bố năng lực `claim-verify` và người bệnh cần cấp đồng thuận cho Insurance trong MyHealth. Nếu mã hồ sơ và số tiền khớp với dữ liệu Hospital, giao diện báo **Khớp** và hiển thị thời điểm kiểm tra. Thiếu đồng thuận, chưa có năng lực hoặc Hospital hết thời gian chờ có thông báo riêng.
4. Chọn quyết định, nhập lý do và xác nhận. Với hồ sơ khớp, có thể chấp nhận toàn bộ hoặc nhập mức chấp nhận thấp hơn. Lịch sử ghi số tiền được chấp nhận và báo cáo tính phần giảm trừ. Hồ sơ đã chấp nhận hoặc từ chối được khóa quyết định.
5. Nếu cần giải trình, ghi yêu cầu và liên hệ bệnh viện ngoài ứng dụng. Trong lúc chờ, lựa chọn ghi thêm yêu cầu bị ẩn. Khi có phản hồi, chọn **Đã nhận giải trình** rồi nhập ghi chú từ 3 đến 500 ký tự. Lịch sử ghi thời điểm, nội dung và người ghi nhận. Hồ sơ trở về trạng thái theo lần đối chiếu mới nhất. Một lần kiểm tra lại có kết quả khớp sau yêu cầu cũng đưa hồ sơ về **Khớp**.
6. Mở **Quyết toán**, lập đợt với những hồ sơ đã chấp nhận đang chờ và tải CSV. Mở **Báo cáo** để xem số liệu và **Lần chia sẻ dữ liệu** để xem nhật ký người gọi, thời gian và kết quả.

## Dữ liệu quyết định và giải trình

`POST /api/claims/:id/decision` nhận `kind` là `accepted`, `rejected` hoặc `explain`, kèm `reason` từ 10 đến 300 ký tự. Khi chấp nhận, `approvedAmountVnd` là số nguyên VND tùy chọn từ 1 đến số tiền đề nghị. Bỏ trường này để chấp nhận toàn bộ.

Để ghi đã nhận phản hồi, gửi `{"kind":"explain-received","note":"Đã nhận phản hồi."}` tới cùng endpoint. API trả `409 explain-pending` khi đã có yêu cầu đang chờ và `409 no-explain-pending` khi ghi nhận phản hồi cho hồ sơ còn mở nhưng hiện không chờ giải trình. Chi tiết hồ sơ có `explanationReceipts` sau lần ghi nhận đầu tiên, với các trường `at`, `note`, `assessorName` và `recordId`.

## Kiểm thử luồng giao diện

Cài phụ thuộc giao diện bằng `npm run web:install`. Từ gốc repo, chạy Vitest đã cài với [cấu hình kiểm thử luồng](../tests/vitest.config.mts). Cấu hình này chạy [`insurance-workflow.test.tsx`](../tests/insurance-workflow.test.tsx), dùng API giả lập.

```bash
./web/node_modules/.bin/vitest run --config tests/vitest.config.mts
```

## Ảnh chụp giao diện

Ảnh dùng dữ liệu giả lập. Một số nhãn có thể khác bản hiện tại.

| | |
| --- | --- |
| ![Hàng chờ hồ sơ](screenshots/02-queue.png) **Hàng chờ** với hạn xử lý, bộ lọc và gợi ý cần xem kỹ | ![Hồ sơ không khớp](screenshots/03-claim-mismatch.png) **Đối chiếu** với kết quả không khớp và lý do quyết định |
| ![Đợt quyết toán](screenshots/10-settlements.png) **Quyết toán** và tải CSV | ![Báo cáo theo tháng](screenshots/06-reports.png) **Báo cáo** với tỷ lệ không khớp và biểu đồ tháng |
| ![Chưa có đồng thuận](screenshots/04-claim-no-consent.png) **Chưa có đồng thuận** | ![Nhật ký Junctura](screenshots/07-call-log.png) **Nhật ký** người gọi, thời điểm và kết quả |
| ![Hàng chờ trên điện thoại](screenshots/08-queue-phone.png) **Hàng chờ trên điện thoại** | ![Hồ sơ trên điện thoại](screenshots/09-claim-phone.png) **Hồ sơ trên điện thoại** |
