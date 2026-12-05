<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Junctura Insurance

**Ứng dụng Tầng 3 cho giám định viên bảo hiểm:** đối chiếu chi phí, ghi quyết định và lập đợt quyết toán mà không nhận chẩn đoán hay nội dung điều trị.

[Demo trực tuyến](https://insurance.junctura.studio/) · [Bản phát hành v0.3.0](https://github.com/vku2-open-source-2026/junctura-insurance/releases/tag/v0.3.0) · [Dựng cả bộ Y tế](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md) · [Apache-2.0](LICENSE)

> Demo dùng dữ liệu giả lập. Không nhập dữ liệu người thật, không công khai thông tin đăng nhập hoặc khóa ứng dụng.

## Làm được gì

- **Hàng chờ:** tìm hồ sơ và thấy hạn xử lý, các hồ sơ cần xem kỹ; có đối chiếu theo từng hồ sơ hoặc theo lô.
- **Đối chiếu và quyết định:** phân biệt *khớp*, *không khớp*, *chưa có đồng thuận* và *chưa đối chiếu được*. Có chấp nhận một phần; quyết định cuối lưu kèm lý do.
- **Quyết toán:** gom hồ sơ đã chấp nhận thành đợt, xuất CSV cho kế toán và xem nhật ký các lần đối chiếu.

![Hồ sơ có kết quả chi phí không khớp trong bản demo](docs/screenshots/03-claim-mismatch.png)

**Giới hạn:** yêu cầu giải trình được ghi trong Insurance; người dùng vẫn liên hệ bệnh viện ngoài hệ thống. Đợt quyết toán và CSV phục vụ kế toán, không phải tích hợp chuyển tiền.

## Vị trí trong Junctura

**Tầng 1:** [DX-OS](https://github.com/vku2-open-source-2026/junctura-dxos) là lõi headless dùng chung. **Tầng 2:** [Workspace](https://github.com/vku2-open-source-2026/junctura-workspace) xử lý hồ sơ liên thông theo gói ngành. **Tầng 3:** Junctura Insurance là ứng dụng chuyên môn trong [Junctura Health](https://github.com/vku2-open-source-2026/junctura-health), dùng API lõi; Workspace không nằm trên đường gọi API của ứng dụng này.

Insurance gọi `claim-verify` của Hospital qua DX-OS với mục đích `claim_review`. Đầu vào đối chiếu là mã hồ sơ và số tiền; hợp đồng trả `matches` và `checkedAt`, không trả chẩn đoán. DX-OS xác thực, kiểm tra quyền và đồng thuận, chuyển yêu cầu và ghi nhật ký. Insurance không gọi thẳng Hospital; kết quả đối chiếu, quyết định và đợt quyết toán lưu trong DX-OS, không cần cơ sở dữ liệu cục bộ.

[Hợp đồng dữ liệu liên ứng dụng](https://github.com/vku2-open-source-2026/junctura-health/tree/main/contracts) · [Đối chiếu tương thích API DX-OS 0.3](docs/UPGRADE-0.3-CHECK.md)

## Dựng từ mã nguồn

Cần **Git và Node.js 24**. Các lệnh dưới đây dựng riêng bản phát hành ứng dụng **v0.3.0**, không tự dựng DX-OS. Để đăng nhập và thử nghiệp vụ, cần DX-OS đang chạy, checkout `junctura-health` đã cấu hình môi trường demo, tài khoản giám định viên (`claims-assessor`) và dữ liệu giả lập tương ứng.

**Dựng cả hệ thống:** theo [hướng dẫn Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md) và ghim phiên bản theo [manifest của checkout đang dùng](https://github.com/vku2-open-source-2026/junctura-health/blob/main/suite.json), không tự thay phiên bản app trong bộ bằng tag mới nhất. Cấu hình đủ provider và quyền mới thử được giao dịch liên ứng dụng.

```sh
git clone --branch v0.3.0 --depth 1 https://github.com/vku2-open-source-2026/junctura-insurance.git
cd junctura-insurance
npm ci
npm run web:install
npm run build
npm start
```

Sau khi cấu hình, mở <http://localhost:5185>. Máy chủ mặc định đọc file cấu hình do `demo:setup` của Health sinh; đặt `JUNCTURA_HEALTH_DIR` nếu checkout Health không nằm ở `../junctura-health`. Xem [mẫu biến môi trường](.env.example). Không commit file `.env` hoặc giá trị bí mật. Có thể dùng [Dockerfile](Dockerfile) để dựng image; cấu hình lúc chạy, không đóng bí mật vào image.

## Kiểm chứng

1. Đăng nhập bằng tài khoản demo đúng vai và mở `Hàng chờ` → `Đối chiếu`.
2. Dùng dữ liệu mẫu trong [kịch bản của Junctura Health](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/APPS.md). Kiểm tra cả trường hợp đã có đồng thuận và chưa có đồng thuận; mở nhật ký để đối chiếu kết quả.
3. Trên môi trường chỉ đọc, dừng trước khi ghi quyết định hoặc thay đổi dữ liệu. Xem [báo cáo nghiệm thu Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE-ACCEPTANCE.md) để phân biệt bước đã đạt và bước bị bỏ qua; dựng thành công không đồng nghĩa luồng nghiệp vụ đã thông.

```sh
npm run check
npm run check:storage
npm test
npm run web:test
# Tuỳ chọn: kiểm tra giấy phép theo REUSE.
python -m pip install -r requirements-reuse.txt
npm run check:reuse
```

Để phát triển, chạy `npm run dev:server` (API cổng 5195) và `npm run dev` (giao diện cổng 5185) ở hai terminal. Mã máy chủ ở `server/`, giao diện ở `web/`, kiểm thử ở `tests/`.

## Đóng góp và giấy phép

- [Mở lỗi hoặc đề xuất](https://github.com/vku2-open-source-2026/junctura-insurance/issues) · [Đóng góp](CONTRIBUTING.md) · [Lịch sử thay đổi](CHANGELOG.md) · [Báo lỗ hổng](SECURITY.md)
- Giấy phép nguồn mở [Apache-2.0](LICENSE) · [Thông báo bản quyền](NOTICE) · [Thư viện và giấy phép bên thứ ba](THIRD-PARTY.md)
