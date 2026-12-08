<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Nhật ký thay đổi

Tài liệu này ghi lại mọi thay đổi đáng chú ý của Junctura Insurance. Bố cục tuân theo
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Số phiên bản tuân theo
[Semantic Versioning](https://semver.org/).

## Unreleased

- Nâng `@junctura/health-contracts` lên 1.2.0: thời hạn gọi năng lực 8 giây và phiên bản hợp đồng mới.
- Cập nhật README cho khớp với Suite 0.6.0 và phạm vi kiểm tra của CI. Làm rõ cách phân phối Tailwind và bỏ các ảnh chụp màn hình không dùng đến.

## 0.6.0

- Dùng phiên bản chung của Junctura Suite khi phát hành thành phần này.
- Đưa đầy đủ thông báo giấy phép của các thư viện phía trình duyệt và phông chữ vào bản dựng ứng dụng. Kiểm tra các thông báo này trong image chạy ứng dụng.

## 0.3.1

- Bổ sung tài liệu về quy trình xác minh chi phí và đóng gói giấy phép phông chữ cùng tài nguyên phía trình duyệt.

- Yêu cầu chọn quyết định rõ ràng cho hồ sơ và nhập lý do dài hơn. Yêu cầu xác nhận số tiền duyệt một phần sau khi định dạng.
- Hiển thị các quyết định duyệt một phần trong lịch sử, giữ lại cờ báo sai lệch và cập nhật hàng đợi khi kiểm tra lại cho kết quả khớp.
- Giữ nguyên quyết định cuối cùng khi có kết quả xác minh mới.
- Phân biệt trường hợp từ chối đồng ý với trường hợp bệnh viện không phản hồi kịp. Dừng hoặc hủy các lô xác minh bị treo.
- Giữ bộ lọc hàng đợi khi quay lại từ trang hồ sơ. Thêm chức năng làm mới và tìm theo mã tham chiếu thành viên.
- Nêu rõ yêu cầu giải trình được lưu cục bộ. Ngăn tạo yêu cầu trùng với yêu cầu đang chờ và ghi nhật ký xác nhận đã tiếp nhận.

## [0.3.0] - 2026-12-04

- Thêm tùy chọn cấu hình công khai thông tin nguồn gốc dữ liệu trong Junctura.
- Liên kết các lượt kiểm tra và quyết định trong lịch sử hồ sơ với bản ghi tương ứng trong Junctura.

## [0.2.1] - 2026-12-01

- Bổ sung tài liệu về mô hình ba tầng (Insurance và junctura-health ở Tầng 3). Thêm kiểm tra `check:storage` để ngăn lưu dữ liệu lâu dài trên máy chủ cục bộ.

## [0.2.0] - 2026-12-01

Yêu cầu Junctura DX-OS 0.3.0. Hai phiên bản trước đó, 0.0.0 và 0.1.0, chưa từng được phát hành.

### Thêm mới

- **Ứng dụng thẩm định hồ sơ bồi thường** cho phép đăng nhập qua Junctura (OIDC, PKCE), giới hạn ở vai trò
  `claims-assessor`. Hàng đợi hiển thị trạng thái, cho phép tìm theo mã hồ sơ và lọc theo khoảng số tiền hoặc cơ sở y tế.
  Trang hồ sơ gọi chức năng `claim-verify` (mục đích `claim_review`) và chỉ hiển thị kết quả khớp hoặc không khớp cùng thời điểm kiểm tra.
- **Quyết định** gồm duyệt, từ chối hoặc yêu cầu giải trình. Mỗi quyết định cần lý do dài từ 3 đến 300 ký tự và phải
  được xác nhận qua hộp thoại. Chỉ được duyệt khi lần kiểm tra gần nhất cho kết quả khớp. Quyết định duyệt hoặc từ chối
  là quyết định cuối cùng. Sau khi yêu cầu giải trình vẫn có thể đưa ra quyết định khác.
- **Báo cáo** hiển thị tỷ lệ sai lệch, tổng số hồ sơ đã duyệt, bị từ chối và đang mở, cùng biểu đồ theo tháng có
  nội dung thay thế dạng văn bản. Tệp CSV tải xuống được xử lý để công thức bảng tính không thể chạy.
- **Nhật ký gọi Junctura** ghi người gọi, thời điểm và kết quả. Nhật ký không lưu dữ liệu điều trị.
- **Quyền riêng tư** được bảo vệ bằng cách giữ mã định danh thành viên trên máy chủ. Trình duyệt chỉ nhận mã tham chiếu
  rút gọn. Insurance không hiển thị chẩn đoán hoặc chi tiết điều trị.
- **Hạn xử lý (SLA)** áp dụng cho mọi hồ sơ, mặc định là 30 ngày kể từ ngày nộp (`INSURANCE_SLA_DAYS`). Hàng đợi
  ghi bằng chữ số ngày còn lại hoặc đã quá hạn, xếp hồ sơ có hạn gần nhất lên đầu và có chế độ xem hồ sơ quá hạn hoặc được gắn cờ.
- **Cờ báo cần kiểm tra kỹ** đánh dấu hồ sơ nộp nhiều lần trong vòng 30 ngày bởi cùng một thành viên, hồ sơ có số tiền
  vượt gấp đôi trung vị hoặc hồ sơ của thành viên từng có kết quả không khớp hay bị từ chối. Cờ chỉ dựa trên số tiền,
  ngày và kết quả trước đó, không cản trở việc ra quyết định. Trang hồ sơ liệt kê các hồ sơ khác của thành viên.
- **Duyệt một phần** cho phép duyệt số tiền thấp hơn số tiền yêu cầu. Không thể duyệt số tiền cao hơn. Phần giảm được
  ghi lại và hiển thị trong báo cáo.
- **Kiểm tra theo lô** đối với hồ sơ chưa được kiểm tra. Mỗi lô gồm 25 hồ sơ, ưu tiên hồ sơ cũ nhất và dừng nếu không
  kết nối được với Junctura.
- **Thanh toán** gộp các hồ sơ đã duyệt thành lô chi trả (`QT-yyyymmdd-nn`) và tạo tệp CSV cho kế toán. Mỗi hồ sơ chỉ
  thuộc một lô. Việc ra quyết định và thanh toán được xử lý tuần tự để một hồ sơ không thể được duyệt hoặc chi trả hai lần.
- Dời các ngày trong bản demo về sau theo số ngày nguyên tính từ ngày mốc của dữ liệu mẫu, giống các ứng dụng khác.
- Mỗi màn hình có bốn trạng thái (đang tải, trống, lỗi, không có quyền), bố cục cho điện thoại và giao diện sáng, tối.
- Có bài kiểm thử máy chủ (`node:test`) và kiểm thử web (Vitest, Testing Library). CI có kiểm tra SPDX / REUSE, quy
  trình dựng và phát hành.
- Đọc tài khoản demo và yêu cầu bồi thường từ dữ liệu mẫu giả lập của `junctura-health`. Không sao chép dữ liệu vào
  kho mã nguồn này.

### Thay đổi

- Nâng cấp lên Junctura DX-OS 0.3.0. Thao tác ghi thêm bản ghi gửi kèm khóa chống xử lý lặp. Danh sách phân trang
  theo con trỏ v2. Cơ chế xử lý lỗi khi gọi chức năng nhận diện các mã liên quan đến sự đồng ý và giới hạn tần suất của bản 0.3.
