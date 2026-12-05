// @vitest-environment jsdom
// SPDX-FileCopyrightText: 2026 Junctura Contributors
// SPDX-License-Identifier: Apache-2.0
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DisplayPrefsProvider, ToastProvider, formatDateTime } from "@junctura/health-ui";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { App } from "../web/src/App";
import type { Claim } from "../web/src/types";

vi.mock("../web/src/auth", async importOriginal => ({
  ...(await importOriginal<typeof import("../web/src/auth")>()),
  loadSession: () => ({}),
  freshAccessToken: async () => "test",
}));

const sample: Claim = {
  claimId: "HS-2026-00987", memberRef: "…1B2C3D", facility: "Bệnh viện A", requestedAmountVnd: 2450000,
  submittedAt: "2026-10-20T05:00:00.000Z", dueAt: "2026-11-19T05:00:00.000Z", daysLeft: 10, overdue: false,
  status: "new", approvedAmountVnd: null, settlementId: null, flags: [], check: null, decision: null,
};
const CHECKED_AT = "2026-11-20T08:00:00.000Z";
const matched: Claim = { ...sample, status: "match", check: { matches: true, checkedAt: CHECKED_AT } };
const claimPagePath = `/doi-chieu/${sample.claimId}`;
const detailPath = `/api/claims/${sample.claimId}`;

function serve(route: (path: string, init?: RequestInit) => Response | Promise<Response>) {
  const fetcher = vi.fn((path: string, init?: RequestInit) => {
    if (path === "/api/config") return Response.json({ issuer: "https://id.test", clientId: "web", facility: sample.facility, provenance: null });
    if (path === "/api/me") return Response.json({ displayName: "Giám định viên", role: "claims-assessor" });
    return route(path, init);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}

function queue(items: Claim[]) {
  const counts = { new: 0, match: 0, mismatch: 0, explain: 0, accepted: 0, rejected: 0 };
  for (const item of items) counts[item.status]++;
  return Response.json({ items, counts, open: items.length - counts.accepted, overdue: 0, flagged: 0, slaDays: 30 });
}

function renderApp() {
  render(<DisplayPrefsProvider><ToastProvider><App /></ToastProvider></DisplayPrefsProvider>);
}

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

it("requires a choice and a trimmed reason, then previews and records the grouped partial amount", async () => {
  history.replaceState(null, "", claimPagePath);
  const reason = "Khớp hồ sơ";
  const decision = { kind: "accepted", reason, at: CHECKED_AT };
  let saved = false;
  const fetcher = serve((path, init) => {
    if (path === `${detailPath}/decision`) {
      saved = true;
      const amount = JSON.parse(String(init?.body)).approvedAmountVnd;
      return Response.json({ claim: { ...matched, status: "accepted", approvedAmountVnd: amount, decision } }, { status: 201 });
    }
    if (path === "/api/claims") return queue([]);
    return Response.json(saved ? {
      claim: { ...matched, status: "accepted", approvedAmountVnd: 2000000, decision },
      history: [{ type: "decision", ...decision, approvedAmountVnd: 2000000, recordId: null }], related: [],
    } : { claim: matched, history: [], related: [] });
  });
  const user = userEvent.setup();
  renderApp();
  const options = await screen.findAllByRole<HTMLInputElement>("radio");
  expect(options.every(option => !option.checked)).toBe(true);
  const input = screen.getByRole("textbox", { name: "Lý do" });
  fireEvent.change(input, { target: { value: "  Khớp hồ sơ  " } });
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Xác nhận quyết định" }).disabled).toBe(true);
  await user.click(screen.getByRole("radio", { name: "Chấp nhận" }));
  const submit = screen.getByRole<HTMLButtonElement>("button", { name: "Chấp nhận" });
  fireEvent.change(input, { target: { value: "  Chưa khớp  " } });
  expect(submit.disabled).toBe(true);
  fireEvent.change(input, { target: { value: reason } });
  const amount = screen.getByRole("textbox", { name: /Số tiền chấp nhận/ });
  fireEvent.change(amount, { target: { value: "20.00.000" } });
  expect(submit.disabled).toBe(true);
  fireEvent.change(amount, { target: { value: "2.000.000" } });
  await user.click(submit);
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByText("2.000.000 ₫")).toBeTruthy();
  expect(fetcher.mock.calls.some(([path]) => path.endsWith("/decision"))).toBe(false);
  await user.click(dialog.getByRole("button", { name: "Chấp nhận" }));
  const timeline = within(await screen.findByRole("list", { name: "Lịch sử hồ sơ" }));
  await timeline.findByText("2.000.000 ₫");
  const posted = fetcher.mock.calls.find(([path]) => path.endsWith("/decision"))?.[1];
  expect(JSON.parse(String(posted?.body))).toEqual({ kind: "accepted", reason, approvedAmountVnd: 2000000 });
});

it("explains the manual contact, hides a pending request and records the reply in the timeline", async () => {
  history.replaceState(null, "", claimPagePath);
  const reason = "Cần làm rõ số tiền";
  const note = "Bệnh viện đã xác nhận số tiền";
  const recordedAt = "2026-11-20T09:00:00.000Z";
  const assessorName = "Giám định viên Nguyễn An";
  const decision = { kind: "explain" as const, reason, at: recordedAt, assessorName };
  const receipt = { at: "2026-11-20T10:00:00.000Z", note, assessorName, recordId: "receipt" };
  const contact = "Bệnh viện sẽ được liên hệ ngoài hệ thống; ứng dụng chưa gửi tự động.";
  const mismatched: Claim = { ...sample, status: "mismatch", check: { matches: false, checkedAt: CHECKED_AT } };
  let claim = mismatched;
  let received = false;
  const fetcher = serve((path, init) => {
    if (path === `${detailPath}/decision`) {
      received = JSON.parse(String(init?.body)).kind === "explain-received";
      claim = { ...mismatched, status: received ? "mismatch" : "explain", decision };
      return Response.json({ claim }, { status: 201 });
    }
    if (path === `${detailPath}/verify`) {
      return Response.json({ claim, saved: true, result: { status: "ok", matches: false, checkedAt: CHECKED_AT } });
    }
    return Response.json({
      claim, history: claim.decision ? [{ type: "decision", ...decision, recordId: "request" }] : [],
      related: [], ...(received && { explanationReceipts: [receipt] }),
    });
  });
  const user = userEvent.setup();
  renderApp();
  const request = "Yêu cầu giải trình";
  await user.click(await screen.findByRole("radio", { name: request }));
  fireEvent.change(screen.getByRole("textbox", { name: "Lý do" }), { target: { value: reason } });
  await user.click(screen.getByRole("button", { name: request }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByText(contact, { exact: false })).toBeTruthy();
  await user.click(dialog.getByRole("button", { name: request }));

  await screen.findByText("Đã ghi nhận yêu cầu giải trình");
  expect(screen.queryByText("Đã gửi yêu cầu giải trình.", { exact: true })).toBeNull();
  await screen.findByText(contact);
  expect(screen.getByText(`Ghi nhận lúc ${formatDateTime(recordedAt)} · ${assessorName}`)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Đối chiếu lại" }));
  await screen.findByText("Hồ sơ hoặc số tiền khác với dữ liệu của cơ sở điều trị. Kết quả đối chiếu không có lý do chi tiết.");
  expect(screen.queryByRole("radio", { name: request })).toBeNull();
  expect(screen.queryByRole("button", { name: request })).toBeNull();
  const input = screen.getByRole("textbox", { name: "Ghi chú giải trình" });
  const mark = screen.getByRole<HTMLButtonElement>("button", { name: "Đã nhận giải trình" });
  for (const value of ["  ảả  ", "ả".repeat(501)]) {
    fireEvent.change(input, { target: { value } });
    expect(mark.disabled).toBe(true);
  }
  fireEvent.change(input, { target: { value: "ả".repeat(500) } });
  expect(mark.disabled).toBe(false);
  fireEvent.change(input, { target: { value: `  ${note}  ` } });
  await user.click(mark);

  await screen.findByRole("radio", { name: request });
  expect(screen.getByRole("radio", { name: "Từ chối" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Đã nhận giải trình" })).toBeNull();
  const timeline = within(screen.getByRole("list", { name: "Lịch sử hồ sơ" }));
  const items = timeline.getAllByRole("listitem");
  expect(within(items[0]).getByText("Đã nhận giải trình")).toBeTruthy();
  expect(within(items[0]).getByText(`${note} · ${assessorName}`)).toBeTruthy();
  expect(within(items[1]).getByText(request)).toBeTruthy();
  const posts = fetcher.mock.calls.filter(([path]) => path === `${detailPath}/decision`);
  expect(posts.map(([, init]) => JSON.parse(String(init?.body)))).toEqual([
    { kind: "explain", reason }, { kind: "explain-received", note },
  ]);
});

it("refreshes the claim when someone has already recorded a pending request", async () => {
  history.replaceState(null, "", claimPagePath);
  const reason = "Cần làm rõ số tiền";
  let requested = false;
  serve(path => {
    if (path === `${detailPath}/decision`) {
      requested = true;
      return Response.json({ error: "explain-pending" }, { status: 409 });
    }
    return Response.json({ claim: requested ? { ...sample, status: "explain" } : sample, history: [], related: [] });
  });
  const user = userEvent.setup();
  renderApp();
  const request = "Yêu cầu giải trình";
  await user.click(await screen.findByRole("radio", { name: request }));
  fireEvent.change(screen.getByRole("textbox", { name: "Lý do" }), { target: { value: reason } });
  await user.click(screen.getByRole("button", { name: request }));
  const dialog = within(await screen.findByRole("dialog"));
  await user.click(dialog.getByRole("button", { name: request }));
  await screen.findByText("Hồ sơ đã có yêu cầu giải trình đang chờ phản hồi.");
  await screen.findByRole("button", { name: "Đã nhận giải trình" });
  expect(screen.queryByRole("radio", { name: request })).toBeNull();
});

it("finds a member reference and keeps all filters when returning to or refreshing the queue", async () => {
  let loads = 0;
  const other = { ...sample, claimId: "HS-KHAC", memberRef: "…FFFFFF", facility: "Bệnh viện B", requestedAmountVnd: 7000000 };
  serve(path => {
    if (path === "/api/claims") {
      loads++;
      return queue([{ ...matched, status: loads >= 3 ? "explain" : "match" }, other]);
    }
    return Response.json({ claim: matched, history: [], related: [] });
  });
  const user = userEvent.setup();
  renderApp();
  await screen.findByText(other.claimId);
  const search = () => screen.getByRole<HTMLInputElement>("textbox", { name: /Tìm theo mã hồ sơ hoặc mã thành viên/ });
  fireEvent.change(search(), { target: { value: "1b2c3d" } });
  expect(screen.queryByText(other.claimId)).toBeNull();
  await user.click(screen.getByRole("radio", { name: /Tất cả/ }));
  await user.selectOptions(screen.getByLabelText("Cơ sở điều trị"), sample.facility);
  await user.selectOptions(screen.getByLabelText("Số tiền"), "low");
  await user.click(screen.getByText(sample.claimId));
  await screen.findByRole("heading", { name: sample.claimId });
  await user.click(screen.getByRole("link", { name: "Hàng chờ" }));
  await screen.findByText(sample.claimId);
  expect(search().value).toBe("1b2c3d");
  expect(screen.getByRole("radio", { name: /Tất cả/ }).getAttribute("aria-checked")).toBe("true");
  expect(screen.getByLabelText<HTMLSelectElement>("Cơ sở điều trị").value).toBe(sample.facility);
  expect(screen.getByLabelText<HTMLSelectElement>("Số tiền").value).toBe("low");
  expect(screen.queryByText(other.claimId)).toBeNull();
  await user.click(screen.getByRole("button", { name: "Làm mới" }));
  await screen.findByText("Chờ giải trình");
  expect(loads).toBe(3);
  expect(search().value).toBe("1b2c3d");
});

it.each([
  ["no-consent", "Thiếu đồng thuận"],
  ["timeout", "Hết thời gian chờ Bệnh viện"],
])("shows a separate message for a %s verification result", async (status, message) => {
  history.replaceState(null, "", claimPagePath);
  serve(path => path.endsWith("/verify") ? Response.json({ result: { status }, saved: true, claim: sample })
    : Response.json({ claim: sample, history: [], related: [] }));
  renderApp();
  await userEvent.click(await screen.findByRole("button", { name: "Đối chiếu ngay" }));
  expect(await screen.findByText(message)).toBeTruthy();
});

const fresh = Array.from({ length: 7 }, (_, index) => ({ ...sample, claimId: `HS-${index + 1}` }));

async function startBatch() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: /Đối chiếu 7 hồ sơ chưa kiểm tra/ }));
  await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Bắt đầu đối chiếu" }));
  return user;
}

it("stops the batch after three consecutive timeouts and resets the count after a different answer", async () => {
  const outcomes = ["timeout", "timeout", "no-consent", "timeout", "timeout", "timeout"];
  const fetcher = serve(path => path === "/api/claims" ? queue(fresh) : Response.json({
    result: { status: outcomes.shift() }, saved: true, claim: sample,
  }));
  renderApp();
  await startBatch();
  expect(await screen.findByText("Đối chiếu dừng giữa chừng")).toBeTruthy();
  expect(screen.getByText(/Hết thời gian chờ Bệnh viện ở 5 hồ sơ/)).toBeTruthy();
  expect(fetcher.mock.calls.filter(([path]) => path.endsWith("/verify")).map(([path]) => path)).toEqual(
    fresh.slice(0, 6).map(item => `/api/claims/${item.claimId}/verify`),
  );
});

it("aborts the pending fetch when the assessor stops the batch", async () => {
  let pending: AbortSignal | undefined;
  const fetcher = serve((path, init) => {
    if (path === "/api/claims") return queue(fresh);
    pending = init?.signal ?? undefined;
    return new Promise((_, reject) => {
      pending?.addEventListener("abort", () => reject(pending?.reason), { once: true });
    });
  });
  renderApp();
  const user = await startBatch();
  await waitFor(() => expect(pending?.aborted).toBe(false));
  await user.click(screen.getByRole("button", { name: "Dừng" }));
  expect(await screen.findByText("Đã dừng đối chiếu")).toBeTruthy();
  expect(pending?.aborted).toBe(true);
  expect(fetcher.mock.calls.filter(([path]) => path.endsWith("/verify"))).toHaveLength(1);
});
