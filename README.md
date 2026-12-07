<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<div align="center">

<img src="docs/assets/logo.svg" alt="Junctura" width="88" height="88">

# Junctura Insurance

**Giám định hồ sơ bảo hiểm y tế. Giám định viên đối chiếu chi phí với bệnh viện qua Junctura và chỉ nhận kết quả khớp hoặc không khớp.**

[![Checks](https://github.com/vku2-open-source-2026/junctura-insurance/actions/workflows/ci.yml/badge.svg)](https://github.com/vku2-open-source-2026/junctura-insurance/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![REUSE compliant](https://img.shields.io/badge/REUSE-compliant-18877A.svg)](REUSE.toml)
![Node.js 24](https://img.shields.io/badge/Node.js-24-5FA04E.svg)

[Giới thiệu](#giới-thiệu) · [Giao diện](#giao-diện) · [Kiến trúc](#kiến-trúc) · [Bắt đầu nhanh](#bắt-đầu-nhanh) · [Cấu hình](#cấu-hình) · [Tài liệu](#tài-liệu)

</div>

---

## Giới thiệu

Khi người bệnh nộp hồ sơ thanh toán bảo hiểm y tế, giám định viên cần kiểm tra số tiền đề nghị có khớp với chi phí của lần điều trị hay không. Cách làm quen thuộc là xin bệnh án để đối chiếu. Để duyệt khoản thanh toán, cơ quan bảo hiểm không cần và cũng không nên đọc chẩn đoán hay chi tiết điều trị.

**Junctura Insurance** là ứng dụng giám định của cơ quan bảo hiểm, thuộc gói Y tế [Junctura Health](https://github.com/vku2-open-source-2026/junctura-health) ở **Tầng 3** của Junctura. Giám định viên có thể:

- Đối chiếu chi phí bằng cách gọi năng lực `claim-verify` của Hospital qua Junctura. Kết quả trả về chỉ là "khớp" hoặc "không khớp".
- Chấp nhận toàn bộ hoặc một phần, từ chối hoặc ghi nhận yêu cầu giải trình. Mỗi thao tác đều cần lý do.
- Gom hồ sơ đã chấp nhận thành một đợt thanh toán và xuất CSV cho kế toán.

Insurance không nhận chẩn đoán hay chi tiết điều trị. Giám định viên chỉ nhận được kết quả đối chiếu khi người bệnh đã đồng thuận trong MyHealth. Nếu chưa có đồng thuận, màn hình báo "chưa có đồng thuận" và không hiển thị kết quả đối chiếu.

> Bản demo dùng **dữ liệu giả lập** của junctura-health, không có thông tin người thật.

### Ai dùng và dùng để làm gì

| Vai trò | Việc chính |
| --- | --- |
| **Giám định viên** (`claims-assessor`) | Xử lý hàng chờ, đối chiếu, quyết định, lập đợt quyết toán, xem báo cáo |

Insurance trả lỗi 403 cho tài khoản có vai trò khác, gồm người bệnh và nhân viên Clinic, Hospital, Pharmacy.

## Tính năng nổi bật

**Hàng chờ và hạn xử lý**

- Tìm theo mã hồ sơ hoặc lọc theo khoảng số tiền, cơ sở y tế và trạng thái (cần xử lý, quá hạn, cần xem kỹ, không khớp, đã quyết định).
- Hàng chờ đưa hồ sơ gần hạn nhất lên đầu. Mỗi hồ sơ hiển thị "Còn n ngày" hoặc "Quá hạn n ngày". Hạn mặc định là 30 ngày kể từ ngày gửi và có thể đổi bằng `INSURANCE_SLA_DAYS`.

**Cần xem kỹ**

- Insurance giải thích lý do gợi ý xem kỹ. Thành viên có thể có hồ sơ khác trong 30 ngày hoặc từng có hồ sơ không khớp hay bị từ chối. Ứng dụng cũng gợi ý khi số tiền vượt 2 lần mức trung vị. Gợi ý chỉ dựa vào số tiền, ngày gửi và các câu trả lời trước đó, không dùng dữ liệu điều trị. Giám định viên vẫn có thể ra quyết định.
- Trang hồ sơ liệt kê các hồ sơ khác của cùng thành viên theo mã rút gọn để giám định viên dễ so sánh.

**Đối chiếu**

- Insurance gọi `claim-verify` với mục đích `claim_review`, hiển thị kết quả khớp hoặc không khớp cùng thời điểm kiểm tra và lưu từng lần đối chiếu.
- Khi đối chiếu hàng loạt, Insurance lấy tối đa 25 hồ sơ chưa kiểm tra mỗi lượt, bắt đầu từ hồ sơ cũ nhất. Lượt kiểm tra tự dừng nếu không kết nối được với Junctura.

**Quyết định**

- Khi chấp nhận, từ chối hoặc ghi nhận yêu cầu giải trình, giám định viên phải nhập lý do từ 10 đến 300 ký tự và xác nhận trong hộp thoại. Giám định viên chỉ có thể chấp nhận hồ sơ nếu lần đối chiếu mới nhất cho kết quả khớp.
- Để chấp nhận một phần, giám định viên nhập số tiền thấp hơn số đề nghị. Insurance ghi lại khoản giảm trừ.
- Insurance lưu yêu cầu giải trình cùng ngày giờ và người ghi nhận. Việc liên hệ với bệnh viện diễn ra ngoài hệ thống. Ứng dụng chưa tự gửi yêu cầu. Khi hồ sơ đang chờ giải trình, ứng dụng ẩn lựa chọn ghi thêm yêu cầu.
- Khi có phản hồi, giám định viên chọn **Đã nhận giải trình** và nhập ghi chú từ 3 đến 500 ký tự. Lịch sử hồ sơ lưu ghi chú, ngày giờ và người ghi nhận. Hồ sơ trở về trạng thái của lần đối chiếu mới nhất để giám định viên có thể tiếp tục ra quyết định. Hồ sơ cũng chuyển sang **Khớp** nếu lần đối chiếu lại mới nhất cho kết quả khớp.
- Chấp nhận và từ chối là quyết định cuối cùng.

**Quyết toán và báo cáo**

- Giám định viên gom các hồ sơ đã chấp nhận thành một đợt thanh toán (`QT-yyyymmdd-nn`) rồi tải CSV cho kế toán. Mỗi hồ sơ chỉ thuộc một đợt và không thể sửa đợt đã lập. CSV không chứa thông tin điều trị.
- Báo cáo hiển thị tỷ lệ không khớp và số hồ sơ quá hạn. Báo cáo cũng có các khoản tiền đã chấp nhận (sau giảm trừ), giảm trừ, đã từ chối, chờ quyết toán và đã quyết toán. Biểu đồ theo tháng có bản văn bản thay thế. Khi xuất CSV, Insurance chặn công thức độc hại trong ô.

**Nhật ký Junctura**

- Nhật ký ghi ai gọi năng lực, thời điểm gọi và kết quả. Nhật ký không chứa dữ liệu điều trị.

**Quyền riêng tư và thiết kế**

- Máy chủ giữ mã người bệnh. Trình duyệt chỉ nhận mã rút gọn dạng `…a1b2c3`.
- Mọi màn hình đều có bốn trạng thái: đang tải, trống, lỗi và không có quyền. Giao diện dùng được trên điện thoại, có chế độ sáng/tối và cho phép đổi cỡ chữ. Ứng dụng dùng [`@junctura/health-ui`](https://www.npmjs.com/package/@junctura/health-ui).

## Giao diện

Các ảnh dưới đây chụp giao diện bản demo dùng dữ liệu giả lập.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/02-queue.png" alt="Hàng chờ hồ sơ"><br><sub><b>Hàng chờ</b>: hạn xử lý, bộ lọc, cần xem kỹ</sub></td>
    <td width="50%"><img src="docs/screenshots/03-claim-mismatch.png" alt="Hồ sơ không khớp"><br><sub><b>Đối chiếu</b>: kết quả không khớp, lý do quyết định</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/10-settlements.png" alt="Đợt quyết toán"><br><sub><b>Quyết toán</b>: các đợt đã lập, tải CSV</sub></td>
    <td width="50%"><img src="docs/screenshots/06-reports.png" alt="Báo cáo theo tháng"><br><sub><b>Báo cáo</b>: tỷ lệ không khớp, biểu đồ theo tháng</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/04-claim-no-consent.png" alt="Chưa có đồng thuận"><br><sub><b>Chưa có đồng thuận</b>: ứng dụng chưa thể đối chiếu</sub></td>
    <td width="50%"><img src="docs/screenshots/07-call-log.png" alt="Nhật ký Junctura"><br><sub><b>Nhật ký Junctura</b>: ai gọi, lúc nào, kết quả</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="25%"><img src="docs/screenshots/08-queue-phone.png" alt="Hàng chờ trên điện thoại"><br><sub><b>Hàng chờ</b></sub></td>
    <td width="25%"><img src="docs/screenshots/09-claim-phone.png" alt="Hồ sơ trên điện thoại"><br><sub><b>Hồ sơ</b></sub></td>
  </tr>
</table>

## Kiến trúc

Junctura có 3 tầng:

- **Tầng 1** là [Junctura DX-OS](https://github.com/vku2-open-source-2026/junctura-dxos), phần lõi quản lý định danh, đồng thuận, nhật ký và kho dữ liệu.
- **Tầng 2** là [Junctura Workspace](https://github.com/vku2-open-source-2026/junctura-workspace), ứng dụng dùng chung cho nhiều ngành và chạy theo gói ngành.
- **Tầng 3** gồm gói Y tế [Junctura Health](https://github.com/vku2-open-source-2026/junctura-health) và các ứng dụng Clinic, Hospital, Pharmacy, Insurance và MyHealth.

```mermaid
flowchart TB
  subgraph BROWSER["Trình duyệt giám định viên"]
    SPA["Giao diện<br/>React 19 · health-ui"]
  end

  subgraph INSURANCE["Junctura Insurance · Tầng 3 · Node.js 24"]
    API["API giám định<br/>OIDC · chỉ vai trò claims-assessor"]
    GW["Cổng Junctura<br/>@junctura/server-client"]
  end

  J["Junctura DX-OS · Tầng 1<br/>định danh · đồng thuận · nhật ký truy cập"]
  H["Hospital · Tầng 3<br/>cung cấp claim-verify"]

  SPA --> API
  API --> GW
  GW -- "claim-verify · claim_review" --> J
  J -- "kiểm tra đồng thuận, chuyển yêu cầu" --> H
  H -- "khớp / không khớp" --> J
  SPA -. đăng nhập PKCE .-> J
```

Insurance dùng [`@junctura/server-client`](https://www.npmjs.com/package/@junctura/server-client) để lưu kết quả đối chiếu, quyết định, đợt quyết toán và nhật ký gọi năng lực của ứng dụng ở Tầng 1 qua `/v2/data`. Máy chủ không có kho dữ liệu cục bộ, không dùng SQLite, không ghi tệp dữ liệu và không cần volume dữ liệu.

Mọi yêu cầu gọi năng lực đều đi qua Junctura để kiểm tra đồng thuận và ghi nhật ký. Insurance không gọi trực tiếp Hospital hay đọc cơ sở dữ liệu của ứng dụng khác.

### Một lần đối chiếu diễn ra thế nào

```mermaid
sequenceDiagram
  actor G as Giám định viên
  participant I as Insurance
  participant J as Junctura
  participant H as Hospital
  G->>I: Bấm "Đối chiếu" trên một hồ sơ
  I->>J: claim-verify (claimId, amountVnd), mục đích claim_review
  J->>J: Người bệnh đã đồng thuận cho Bảo hiểm chưa?
  alt Đã đồng thuận
    J->>H: Chuyển yêu cầu
    H-->>J: matches: true / false
    J-->>I: Chỉ câu trả lời, không có dữ liệu điều trị
    I-->>G: "Khớp" hoặc "Không khớp", kèm thời điểm kiểm tra
  else Chưa đồng thuận
    J-->>I: Từ chối
    I-->>G: "Chưa có đồng thuận"
  end
```

### Năng lực Insurance gọi

Insurance gọi một năng lực do Hospital cung cấp theo [hợp đồng dùng chung](https://github.com/vku2-open-source-2026/junctura-health/tree/main/contracts).

| Năng lực | Bên cung cấp | Mục đích | Đầu vào | Đầu ra | Cấp cứu |
| --- | --- | --- | --- | --- | --- |
| `claim-verify` | Hospital | `claim_review` | `claimId`, `amountVnd` | `matches`, `checkedAt` | Không |

Trong MyHealth, người bệnh đồng thuận với nội dung "Bảo hiểm y tế xem đối chiếu chi phí điều trị". Nếu Hospital chưa cung cấp `claim-verify`, Insurance báo "chưa đối chiếu được".

### Mô hình bảo mật

| Lớp | Cơ chế |
| --- | --- |
| Xác thực | Người dùng đăng nhập qua Junctura (OpenID Connect, PKCE). Máy chủ kiểm tra chữ ký RS256, bên phát hành, `azp` và hạn của token. Chỉ tài khoản có vai trò `claims-assessor` được truy cập. Tài khoản khác nhận lỗi 403. |
| Không lộ dữ liệu điều trị | Insurance chỉ nhận `matches` và `checkedAt`. Ứng dụng không có cách nào nhận chẩn đoán. |
| Mã người bệnh | Máy chủ giữ mã người bệnh. Trình duyệt chỉ nhận mã rút gọn. |
| Gợi ý "cần xem kỹ" | Gợi ý chỉ dựa vào số tiền, ngày gửi và câu trả lời trước đó. Giám định viên vẫn có thể ra quyết định. |
| Thông báo lỗi | Nếu Junctura không trả lời hoặc người bệnh chưa đồng thuận, ứng dụng báo đúng tình trạng và không hiển thị "không khớp". |
| Quyết định cuối cùng | Không thể sửa quyết định chấp nhận, quyết định từ chối hoặc đợt quyết toán đã lập. Máy chủ xếp hàng và xử lý lần lượt các yêu cầu ghi đến cùng lúc. |
| Bí mật | Máy chủ giữ khóa ứng dụng và không gửi khóa tới trình duyệt. |
| CSV an toàn | Khi xuất CSV, Insurance vô hiệu hóa công thức trong các ô bắt đầu bằng ký tự công thức. |

## Bắt đầu theo vai

Giám định viên mở **Hàng chờ giám định**, chọn một hồ sơ giả lập và bấm **Đối chiếu**. Insurance gọi `claim-verify` của Hospital qua DX-OS để đối chiếu chi phí. Nếu hai bộ dữ liệu trùng nhau, màn hình sẽ hiện **Khớp**. Giám định viên ghi quyết định ở bước riêng.

Chọn phiên bản ứng dụng trong [manifest Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/suite.json). Tải archive mã nguồn và tệp `.sha256` từ [Releases](https://github.com/vku2-open-source-2026/junctura-insurance/releases). Dùng `sha256sum -c` với tệp checksum để kiểm tra archive trước khi giải nén. Chạy các lệnh cài đặt và build bên dưới trong thư mục đã giải nén, rồi làm theo [hướng dẫn Suite](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/SUITE.md) để chuẩn bị Core và dữ liệu giả lập.

## Bắt đầu nhanh

Junctura Insurance **0.6.0** cần Junctura DX-OS **0.6.0**.

Cài Git và Node.js 24 (xem `.node-version`). Để chạy cả hệ thống, cài thêm Docker, chạy [junctura-dxos](https://github.com/vku2-open-source-2026/junctura-dxos) **v0.6.0** bằng `npm run local:up` và chạy `npm run demo:setup` trong [junctura-health](https://github.com/vku2-open-source-2026/junctura-health). Đặt hai thư mục đó cạnh thư mục này. Nếu dùng vị trí khác, đặt `JUNCTURA_HEALTH_DIR`.

```sh
git clone --branch v0.6.0 https://github.com/vku2-open-source-2026/junctura-insurance.git
cd junctura-insurance
npm ci                # cài thư viện máy chủ từ lockfile
npm run web:install   # cài thư viện giao diện từ lockfile
npm run build         # build giao diện vào web/dist
npm start             # chạy máy chủ
```

Mở <http://localhost:5185> và đăng nhập bằng tài khoản giám định viên của Insurance. Trong thư mục junctura-health, xem tài khoản trong `seed/data/accounts.json` và mật khẩu demo trong `.junctura/demo/accounts.env`.

Khi phát triển giao diện, chạy `npm run dev:server` để mở API ở cổng 5195 và `npm run dev` để mở giao diện ở cổng 5185. Máy chủ phát triển của giao diện tự chuyển các yêu cầu `/api` sang cổng 5195.

Repo có [`Dockerfile`](Dockerfile) để build image qua nhiều giai đoạn. Container chạy dưới quyền người dùng thường (non-root) và kiểm tra trạng thái qua `/healthz`. Repo chưa có `compose.yaml`.

### Lệnh thường dùng

| Lệnh | Tác dụng |
| --- | --- |
| `npm start` | Chạy máy chủ và giao diện đã build |
| `npm run build` | Build giao diện vào `web/dist` |
| `npm run dev:server` · `npm run dev` | Chạy API và giao diện ở chế độ phát triển |
| `npm run check` | Kiểm tra header SPDX, tệp giấy phép và xác nhận repo không đóng gói thư viện |
| `npm run check:storage` | Kiểm tra máy chủ không dùng SQLite hoặc ghi tệp dữ liệu cục bộ |
| `npm run check:reuse` | Kiểm tra tuân thủ REUSE 3.3 (cần `pip install -r requirements-reuse.txt`) |
| `npm test` · `npm run web:test` | Kiểm thử máy chủ · kiểm thử giao diện |

## Cấu hình

Máy chủ đọc thông tin kết nối từ `.junctura/demo/junctura-insurance.env` do `demo:setup` tạo. Xem mẫu trong [`.env.example`](.env.example). Nếu thiếu biến nào, máy chủ báo rõ tên biến đó.

| Biến | Ý nghĩa | Mặc định |
| --- | --- | --- |
| `JUNCTURA_HEALTH_DIR` | Thư mục chứa tài khoản, hồ sơ mẫu và tệp thông tin kết nối | `../junctura-health` |
| `JUNCTURA_INSURANCE_ENV` | Đường dẫn đến tệp thông tin kết nối khác | `<HEALTH_DIR>/.junctura/demo/junctura-insurance.env` |
| `JUNCTURA_URL`, `JUNCTURA_APP_CLIENT_ID`, `JUNCTURA_APP_CLIENT_SECRET` | Thông tin để ứng dụng gọi Junctura. Máy chủ giữ khóa bí mật. | từ file demo |
| `JUNCTURA_ISSUER`, `JUNCTURA_WEB_CLIENT_ID` | Bên phát hành token và client đăng nhập (PKCE) của giao diện | từ file demo |
| `JUNCTURA_CONSOLE_URL` | URL công khai của console Junctura dùng cho liên kết nguồn gốc | tùy chọn |
| `JUNCTURA_APP_ID` | UUID công khai của ứng dụng trong Junctura dùng cho liên kết nguồn gốc | tùy chọn |
| `PORT`, `HOST` | Địa chỉ lắng nghe | `5185`, `127.0.0.1` |
| `INSURANCE_SLA_DAYS` | Số ngày xử lý một hồ sơ kể từ ngày gửi (1 đến 365) | `30` |
| `INSURANCE_STATIC_DIR` | Thư mục giao diện đã build | `web/dist` |

## Công nghệ

| Thành phần | Công nghệ |
| --- | --- |
| Máy chủ | Node.js 24, không framework, xác thực JWT RS256 |
| Gọi Junctura | [`@junctura/server-client`](https://www.npmjs.com/package/@junctura/server-client), [`@junctura/health-contracts`](https://www.npmjs.com/package/@junctura/health-contracts) |
| Giao diện | React 19, Vite, TypeScript, Tailwind CSS, [`@junctura/health-ui`](https://www.npmjs.com/package/@junctura/health-ui), `lucide-react` |
| Tầng 1 | Junctura DX-OS 0.6.0 cung cấp định danh, đồng thuận và nhật ký truy cập. Insurance dùng các chức năng này qua API, không viết lại. |
| Kiểm thử | `node:test`, Vitest, Testing Library |
| Đóng gói, CI | npm, Docker, GitHub Actions |

Repo khai báo thư viện bên thứ ba trong `package.json` và `package-lock.json`. Các lệnh cài đặt tải thư viện từ registry. Repo không chứa bản sao mã nguồn của chúng. Xem phiên bản và giấy phép trong [THIRD-PARTY.md](THIRD-PARTY.md).

## Tài liệu

Xem tài liệu chi tiết về [API](docs/API.md), [Cấu hình](docs/CONFIGURATION.md) và [Kiểm thử](docs/TESTING.md).

| | |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Quy trình đóng góp, quy tắc bắt buộc |
| [CHANGELOG.md](CHANGELOG.md) | Lịch sử thay đổi |
| [SECURITY.md](SECURITY.md) | Cách báo lỗ hổng bảo mật |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Quy tắc ứng xử |
| [THIRD-PARTY.md](THIRD-PARTY.md) | Thư viện bên thứ ba và giấy phép |
| [`.env.example`](.env.example) | Mẫu biến môi trường |
| [Tính năng từng ứng dụng](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/APPS.md) | Phạm vi Insurance và kịch bản demo |
| [Quy tắc thiết kế](https://github.com/vku2-open-source-2026/junctura-health/blob/main/docs/DESIGN.md) | An toàn hiển thị, giao diện dùng chung |
| [Junctura DX-OS](https://github.com/vku2-open-source-2026/junctura-dxos) | Định danh, đồng thuận và nhật ký ở Tầng 1 |

## Cấu trúc thư mục

```text
server/         API, cổng Junctura, hồ sơ và quyết định, báo cáo, nhật ký
web/            giao diện React (web/src)
tests/          kiểm thử máy chủ và luồng giao diện
scripts/        kiểm tra cú pháp và REUSE
docs/           logo, ảnh chụp màn hình
Dockerfile      ảnh container (build nhiều giai đoạn)
```

## Kiểm thử

```sh
npm run check         # header SPDX, giấy phép, không đóng gói thư viện
npm run check:storage # máy chủ không dùng SQLite hay ghi tệp dữ liệu cục bộ
npm run check:reuse   # REUSE 3.3
npm test              # máy chủ: xác thực, hồ sơ và gợi ý, quyết định, quyết toán, báo cáo, lỗi Junctura
npm run web:test      # giao diện: hàng chờ, hồ sơ, đối chiếu hàng loạt, quyết toán, báo cáo
./web/node_modules/.bin/vitest run --config tests/vitest.config.mts # luồng thao tác giao diện
```

GitHub Actions chạy năm lệnh `npm` ở trên cho mỗi Pull Request. CI hiện chưa chạy bộ kiểm thử luồng thao tác giao diện dùng cấu hình `tests/vitest.config.mts`.

## Đóng góp

Dự án hoan nghênh mọi đóng góp. Bạn có thể báo lỗi và gửi đề xuất tại [Issues](https://github.com/vku2-open-source-2026/junctura-insurance/issues). Nếu phát hiện lỗ hổng bảo mật, hãy làm theo [SECURITY.md](SECURITY.md).

Trước khi gửi Pull Request, đọc [CONTRIBUTING.md](CONTRIBUTING.md) và [Quy tắc ứng xử](CODE_OF_CONDUCT.md). Viết commit theo chuẩn Conventional Commits và tuyệt đối không commit tệp `.env` hay khóa bí mật. Xem lịch sử thay đổi trong [CHANGELOG.md](CHANGELOG.md).

## Giấy phép

Junctura Insurance là phần mềm tự do, phát hành theo [Apache License 2.0](LICENSE), giấy phép nguồn mở được OSI phê chuẩn. Copyright 2026 Junctura Contributors.

Bạn có thể dùng, sửa và phân phối lại phần mềm, kể cả cho mục đích thương mại. Bạn cần giữ lại thông báo bản quyền và giấy phép, đồng thời ghi rõ các thay đổi. Giấy phép cũng cấp quyền sử dụng bằng sáng chế liên quan và không kèm bảo hành.

<!-- REUSE-IgnoreStart -->
- Mỗi tệp mã nguồn ghi giấy phép trong header [SPDX](https://spdx.dev/) (`SPDX-License-Identifier: Apache-2.0`). Các tệp không hỗ trợ chú thích (JSON, dữ liệu) có khai báo riêng trong [REUSE.toml](REUSE.toml). Dự án tuân thủ chuẩn [REUSE 3.3](https://reuse.software/). Dùng `reuse lint` để kiểm tra.
<!-- REUSE-IgnoreEnd -->
- Xem toàn văn giấy phép trong [LICENSE](LICENSE) và thông báo bản quyền trong [NOTICE](NOTICE).
- Các thành phần bên thứ ba đều giữ giấy phép nguồn mở riêng. Repo khai báo chúng trong `package.json` và cài từ registry, không chép hay sửa mã nguồn. Xem danh sách, phiên bản và giấy phép trong [THIRD-PARTY.md](THIRD-PARTY.md).
