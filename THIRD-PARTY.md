<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Thành phần bên thứ ba

Junctura Insurance phát hành theo [Apache License 2.0](LICENSE). Tài liệu này liệt kê những gì dự án dùng nhưng không phải do dự án viết, kèm giấy phép. **Không có mã nguồn bên thứ ba nào được chép vào repo**: thư viện được khai trong `package.json` (gốc và `web/`), khóa phiên bản bằng `package-lock.json` và cài từ registry bằng `npm ci`.

Danh sách dưới đây lấy từ trường `license` trong lockfile, ở phiên bản hiện tại. Khi thêm hoặc nâng cấp thư viện, cập nhật lại tài liệu này.

## 1. Thành phần của hệ sinh thái Junctura

Cùng giấy phép Apache-2.0, do nhóm dự án phát hành.

| Gói | Phiên bản | Vai trò | Giấy phép |
| --- | --- | --- | --- |
| [`@junctura/server-client`](https://www.npmjs.com/package/@junctura/server-client) | 0.1.0 | SDK gọi Junctura Tầng 1 (gọi năng lực, kho bản ghi) | Apache-2.0 |
| [`@junctura/health-contracts`](https://www.npmjs.com/package/@junctura/health-contracts) | 1.1.0 | Hợp đồng năng lực dùng chung | Apache-2.0 |
| [`@junctura/health-ui`](https://www.npmjs.com/package/@junctura/health-ui) | 0.3.2 | Thư viện giao diện React dùng chung | Apache-2.0 |

Máy chủ Node.js không dùng thư viện ngoài nào khác ngoài hai gói Junctura đầu tiên.

## 2. Thư viện đi cùng bản build giao diện

Mã và tài nguyên từ các gói dưới đây đi cùng bản build trong `web/dist` khi chạy `npm run build`.

| Gói | Phiên bản | Giấy phép | Dùng để |
| --- | --- | --- | --- |
| react, react-dom, scheduler | 19.3.1 / 19.3.1 / 0.28.0 | MIT | Dựng giao diện |
| lucide-react | 1.72.0 | ISC | Biểu tượng |
| tailwindcss | 4.3.5 | MIT | CSS được tạo khi build giao diện |
| @fontsource-variable/inter | 5.3.0 | OFL-1.1 | Phông chữ Inter |
| @fontsource-variable/jetbrains-mono | 5.3.0 | OFL-1.1 | Phông chữ JetBrains Mono |

**Phông chữ.** Inter và JetBrains Mono được phát hành theo [SIL Open Font License 1.1](https://openfontlicense.org/), cho phép dùng và phân phối kèm phần mềm. Phông được cài như thư viện npm và không bị sửa đổi.

Bản build giữ toàn văn giấy phép OFL của hai họ phông trong `web/dist/notices/`. Tệp `THIRD-PARTY-NOTICES.txt` cùng thư mục giữ thông báo bản quyền và toàn văn giấy phép của thư viện trình duyệt theo lockfile, gồm cả giấy phép MIT của `tailwindcss`.

## 3. Công cụ phát triển (không phân phối)

TypeScript, Vite, Vitest, Testing Library, jsdom, plugin `@tailwindcss/vite` cùng các công cụ và phụ thuộc đi kèm chỉ dùng khi build hoặc kiểm thử. Bảng dưới đây thống kê 241 gói có cờ `dev` trong lockfile của web sau khi đã tính `tailwindcss` ở mục 2.

| Giấy phép | Số gói |
| --- | --- |
| MIT | 207 |
| MPL-2.0 | 12 |
| ISC | 9 |
| Apache-2.0 | 6 |
| BSD-2-Clause, BSD-3-Clause | 2 + 2 |
| MIT-0, 0BSD | 1 + 1 |
| CC-BY-4.0 | 1 |

Các gói MPL-2.0 là công cụ biên dịch (như `lightningcss`), được dùng nguyên bản, không sửa và không đóng vào sản phẩm. Gói CC-BY-4.0 là dữ liệu trình duyệt hỗ trợ (`caniuse-lite`), chỉ dùng lúc build.

## 4. Dữ liệu

| Dữ liệu | Nguồn | Ghi chú |
| --- | --- | --- |
| Danh sách giám định viên | `seed/data/accounts.json` của [junctura-health](https://github.com/vku2-open-source-2026/junctura-health) | **Giả lập hoàn toàn** |
| Hồ sơ yêu cầu thanh toán (`claimRequests`) | `seed/data/insurance.json` của junctura-health | **Giả lập hoàn toàn**, đọc trực tiếp, không chép vào repo |

Chẩn đoán và chi tiết điều trị không nằm trong repo và không bao giờ đi qua Insurance: ứng dụng chỉ nhận kết quả khớp / không khớp qua Junctura khi người bệnh đồng ý.
