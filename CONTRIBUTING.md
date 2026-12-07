<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Đóng góp cho Junctura Insurance

## Quy trình

1. Mở hoặc nhận một Issue.
2. Tạo nhánh từ `main`. Chọn một trong các mẫu tên sau: `feat/<việc>`, `fix/<việc>`, `docs/<việc>` hoặc `chore/<việc>`.
3. Dùng các tiền tố sau khi viết commit theo [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `chore:`, `test:`.
4. Trước khi push, chạy `npm run check`, `npm run check:reuse` và `npm test`.
5. Mở Pull Request vào `main`. Viết tiêu đề bằng tiếng Anh theo Conventional Commits. Viết mô tả bằng tiếng Việt theo mẫu. Pull Request cần qua CI và được một người khác duyệt.

## Quy tắc bắt buộc

- Thêm header SPDX ở đầu mỗi file nguồn. Dùng cú pháp comment của file.

  <!-- REUSE-IgnoreStart -->
  ```js
  // SPDX-FileCopyrightText: 2026 Junctura Contributors
  // SPDX-License-Identifier: Apache-2.0
  ```
  <!-- REUSE-IgnoreEnd -->

  Khai báo trong `REUSE.toml` nếu file không hỗ trợ comment (ví dụ file JSON hoặc file dữ liệu).
- Không chép thư viện vào repo. Khai báo thư viện trong `package.json` và commit lockfile. Không commit `node_modules/`.
- Không dùng dữ liệu người bệnh thật. Chỉ lấy dữ liệu người bệnh qua Junctura. Không đọc trực tiếp seed của ứng dụng khác.
- Không commit thông tin bí mật (`.env`, khóa, token). Dùng `.env.example` để mô tả biến môi trường.
- Hợp đồng năng lực dùng chung nằm ở `junctura-health/contracts`. Khi đổi hợp đồng, hãy sửa ở đó trước.
- Ghi thay đổi đáng chú ý vào mục `Unreleased` của `CHANGELOG.md`.
