<!-- SPDX-FileCopyrightText: 2026 Junctura Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Đối chiếu lời gọi DX-OS với hợp đồng 0.3.0

Tài liệu này liệt kê mọi chỗ Insurance nói chuyện với Junctura DX-OS, đối chiếu với
`docs/UPGRADE-0.3.md`, Foundation/Capability OpenAPI và `docs/CORE_API.md` của DX-OS
0.3.0. Cột `file:dòng` trỏ tới mã sau khi nâng cấp.

## 1. Lời gọi DX-OS

| Lời gọi | file:dòng | Trạng thái | Lý do |
| --- | --- | --- | --- |
| `POST /identity/realms/junctura/protocol/openid-connect/token` (client credentials) | `server/main.mjs:36` (SDK tự gọi) | Giữ | Đây là token dịch vụ của ứng dụng, không phải token người dùng. Hợp đồng 0.3 vẫn cho backend gọi Core bằng token dịch vụ; token ủy quyền chỉ bắt buộc khi gọi thay mặt người dùng. |
| `GET /protocol/openid-connect/auth` và `/logout` (trình duyệt, PKCE) | `web/src/auth.ts:22`, `web/src/auth.ts:33` | Giữ | DX-OS 0.3 vẫn chuyển tiếp `/identity/` cho Keycloak; luồng đăng nhập của ứng dụng không đổi. |
| `POST /protocol/openid-connect/token` (authorization code + refresh, trình duyệt) | `web/src/auth.ts:46` | Giữ | Cùng nhà cấp, cùng client công khai; token đăng nhập vẫn do Keycloak cấp. |
| `GET /protocol/openid-connect/certs` (JWKS) | `server/jwt.mjs:37` | Giữ | Máy chủ Insurance tự kiểm chữ ký token đăng nhập; không gửi token người dùng tới Core. |
| `GET /v1/capabilities` với `limit`/`cursor` (discover) | `server/junctura.mjs:36` | Giữ | Route và hình dạng `CapabilityPage` không đổi trong 0.3. Insurance đã có grant `discover` chính xác cho `claim-verify`; bộ lọc `state=published`, `version`, `digest`, `manifest.capabilityId` vẫn đúng. |
| `POST /v1/capability-executions` (`target.kind=capability`, `input`, `context.purpose=claim_review`, `context.dataSubject`, `Idempotency-Key`) | `server/junctura.mjs:56` | Sửa | Hợp đồng 0.3 giữ nguyên body và route nhưng đổi cách báo lỗi consent (`consent_missing`, `consent_revoked`, `consent_expired`), thêm `unit_mismatch`/`not_assigned_to_app`, và 429 cho rate/quota. `server/junctura.mjs:6-21` nay phân loại các mã này. |
| `GET /v1/capability-executions/{executionId}` (poll) | `server/junctura.mjs:91` | Sửa | Cùng lý do xử lý lỗi ở trên; vòng poll và các trạng thái `accepted`/`running`/`succeeded`/`failed` của 0.3 không đổi. |
| `GET /v2/data/{collection}?limit=100[&cursor=…]` | `server/records.mjs:22` | Sửa | 0.3 trả `nextCursor`; trước đây ứng dụng chỉ đọc trang đầu (tối đa 100) nên mất bản ghi khi dữ liệu tăng. Nay đi hết các trang, chống lặp cursor và trùng id. |
| `POST /v2/data/{collection}` với `{"data":…}` và `Idempotency-Key` | `server/records.mjs:45` | Sửa | 0.3 đòi idempotency key cho create khi bật strict mode; ứng dụng gửi UUID mới cho mỗi lần ghi và không tự retry, nên không tạo bản ghi đôi trong một lần gọi. Body và quyền owner không đổi. |
| Không có lời gọi BPMN (`/v1/workflows/*`) | — | Không áp dụng | Insurance không bắt đầu, hoàn thành hay đăng quy trình; không cần tự publish định nghĩa tenant. |
| Không có lời gọi consent (`/v1/me/consents`, `/v1/me/resource-consents`) | — | Không áp dụng | Đồng thuận do MyHealth tạo; Insurance chỉ gọi năng lực và nhận `consent_missing`/`consent_revoked`/`consent_expired` khi thiếu. |
| Không có lời gọi object, audit, queue, search hay exceptional access | — | Không áp dụng | Ứng dụng chỉ dùng capabilities và `/v2/data` của chính mình. |

Ghi chú về token ủy quyền: token đăng nhập của giám định viên chỉ được máy chủ Insurance
kiểm chữ ký và ánh xạ sang nhân viên; token đó **không** được chuyển tiếp tới Core. Mọi
lời gọi Core là thao tác backend trên dữ liệu do chính ứng dụng sở hữu (call log, checks,
decisions, settlements) hoặc gọi năng lực với `dataSubject` là người bệnh. Vì vậy ứng dụng
dùng token dịch vụ, đúng nhánh "giữ token dịch vụ cho thao tác backend thuần túy" của
UPGRADE-0.3 mục 1; không cần `POST /v1/token-exchange`.

## 2. Cách ly theo đơn vị

Insurance hiện không khai báo `ownerUnit`/`deploymentUnits`, nên token dịch vụ không có
`resource_unit` và các bản ghi của ứng dụng có `resource_unit = NULL`; RLS 0.3 vẫn cho
token không đơn vị thấy đúng các hàng đó. Ứng dụng không gửi `unit`, `tenant` hay
`resource_unit` trong body/header, đúng hợp đồng.

Nếu vận hành bật `deploymentUnits` cho ứng dụng, phải đặt `junctura_unit` cho service
account trùng đơn vị và lập bản đồ cho các hàng `NULL` cũ trước khi chuyển; Core không tự
gán đơn vị. Đây là bước vận hành, không phải thay đổi mã.

## 3. Mã lỗi 0.3 đã xử lý

| Mã / HTTP | Kết quả trong Insurance | file:dòng |
| --- | --- | --- |
| `consent_missing`, `consent_revoked`, `consent_expired` (403) | `no-consent` | `server/junctura.mjs:9`, `server/junctura.mjs:18` |
| `consent_required`, `subject_consent_required` (403, tên 0.2) | `no-consent` | `server/junctura.mjs:9` |
| `unit_mismatch`, `not_assigned_to_app`, `capability_not_granted`, `delegation_not_allowed` (403) | `not-authorized` | `server/junctura.mjs:17-18` |
| `invalid_token` (401) | `not-authorized` | `server/junctura.mjs:16` |
| `rate_limited`, `quota_exceeded` (429) | `unavailable` (dừng đối chiếu hàng loạt, thử lại sau) | `server/junctura.mjs:6-7`, `server/junctura.mjs:20` |
| 0, 404, 502, 503, 504 | `unavailable` | `server/junctura.mjs:7`, `server/junctura.mjs:20` |
| 409/412/413/415/422/428 và lỗi khác | `failed`, không lưu kết quả | `server/junctura.mjs:21` |

SDK `@junctura/server-client` 0.1.0 đọc `{error, requestId}` và ném `JuncturaError` với
`status`, `code`, `requestId`; Insurance chỉ dùng `status`/`code`, không ghi token hay nội
dung lỗi chứa dữ liệu bệnh nhân.

## 4. Không có thay đổi cần làm

- Route không bị xoá giữa 0.2.0 và 0.3.0; các route Insurance dùng giữ nguyên path.
- `operationId` đổi tên không ảnh hưởng vì ứng dụng gọi HTTP qua SDK, không sinh client từ OpenAPI.
- Không dùng `/v1/emergency-accesses*` nên không cần chuyển sang `/v1/exceptional-accesses*`.
- Không dùng workflow nên không cần `taskId`, `202`, policy đơn vị hay danh sách case.
- Không tạo đồng thuận nên không cần `recipientUnit`; consent do MyHealth tạo theo app vẫn được 0.3 chấp nhận.
