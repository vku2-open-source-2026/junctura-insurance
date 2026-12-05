// SPDX-FileCopyrightText: 2026 Junctura Contributors
// SPDX-License-Identifier: Apache-2.0
import { AlertBanner, Button, Card, ConfirmDialog, DataTable, EmptyState, PageHeader, ProvenanceLink, TextAreaField, TextField, Timeline, formatDate, formatDateTime, useToast, type Column, type TimelineItem } from "@junctura/health-ui";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { ApiError, decideClaim, getClaim, getClaims, recordExplanationReceipt, verifyClaim, type ClaimDetail, type VerificationOutcome } from "./api";
import { DECISION_LABEL, OUTCOME, formatVnd, isFinal, nextOpenClaim } from "./format";
import { DueBadge, FlagSentences, StatusBadge } from "./parts";
import { Link, navigate } from "./router";
import { Remote, useRemote, useSession } from "./session";
import type { Claim, DecisionKind, PublicConfig, RelatedClaim } from "./types";

export const REASON_MIN = 10;
export const REASON_MAX = 300;
const NOTE_MIN = 3;
const NOTE_MAX = 500;
const EXPLANATION_CONTACT = "Bệnh viện sẽ được liên hệ ngoài hệ thống; ứng dụng chưa gửi tự động";
const EXPLANATION_RECEIVED_LABEL = "Đã nhận giải trình";

/** What the assessor is told for each answer Junctura can give. */
export function outcomeMessage(outcome: VerificationOutcome): { level: "info" | "notice" | "warning" | "critical"; title: string; text: ReactNode } {
  switch (outcome.status) {
    case "ok":
      return outcome.matches
        ? { level: "info", title: "Khớp", text: "Số tiền và hồ sơ khớp với cơ sở điều trị. Bạn có thể chấp nhận hồ sơ." }
        : { level: "warning", title: "Không khớp", text: "Hồ sơ hoặc số tiền khác với dữ liệu của cơ sở điều trị. Kết quả đối chiếu không có lý do chi tiết." };
    case "no-consent":
      return { level: "warning", title: "Thiếu đồng thuận", text: <><strong>Thành viên chưa đồng ý</strong> cho Bảo hiểm đối chiếu chi phí. Nhờ họ đồng ý trong MyHealth rồi đối chiếu lại.</> };
    case "timeout":
      return { level: "warning", title: OUTCOME.timeout.label, text: "Bệnh viện chưa trả lời kịp. Hãy đối chiếu lại sau." };
    case "unavailable":
      return { level: "notice", title: "Chưa đối chiếu được", text: "Chưa kết nối được Junctura hoặc cơ sở điều trị chưa cung cấp dịch vụ đối chiếu. Hồ sơ chưa bị coi là khớp hay không khớp. Thử lại sau." };
    case "not-authorized":
      return { level: "critical", title: "Chưa được cấp quyền", text: "Junctura từ chối lần đối chiếu này. Liên hệ quản trị Junctura." };
    default:
      return { level: "critical", title: "Đối chiếu không thành công", text: "Hệ thống trả về kết quả không hợp lệ hoặc gặp lỗi. Hồ sơ chưa được đối chiếu. Thử lại sau." };
  }
}

export function ClaimPage({ claimId, provenance }: { claimId: string; provenance?: PublicConfig["provenance"] }) {
  const { settings, setCrumbs } = useSession();
  const { state, reload: retry, refresh } = useRemote(async signal => {
    try {
      return await getClaim(settings, claimId, signal);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  }, [settings, claimId]);
  useEffect(() => { setCrumbs(["Đối chiếu", claimId]); return () => setCrumbs([]); }, [claimId, setCrumbs]);

  return (
    <Remote state={state} reload={retry}>{detail => detail === null ? (
      <EmptyState title="Không tìm thấy hồ sơ" action={<Button variant="secondary" onClick={() => navigate("/")}>Về hàng chờ</Button>}>Mã hồ sơ {claimId} không có trong hàng chờ.</EmptyState>
    ) : <ClaimBody detail={detail} onChange={refresh} provenance={provenance} />}</Remote>
  );
}

function ClaimBody({ detail, onChange, provenance }: { detail: ClaimDetail; onChange: () => void; provenance?: PublicConfig["provenance"] }) {
  const { claim, history, related } = detail;
  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><ArrowLeft aria-hidden className="size-4" />Hàng chờ</Link>
      <PageHeader title={claim.claimId} badges={<StatusBadge status={claim.status} />} description="Đối chiếu với cơ sở điều trị, rồi ghi quyết định kèm lý do." />
      {claim.flags.length > 0 && !isFinal(claim.status) && (
        <AlertBanner level="notice" title="Cần xem kỹ hồ sơ này">
          <FlagSentences flags={claim.flags} />
          <p className="mt-2 text-sm text-ink-2">Đây là gợi ý để bạn kiểm tra thêm, không phải kết luận và không chặn quyết định.</p>
        </AlertBanner>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <ClaimFacts claim={claim} />
        <CheckCard claim={claim} onChange={onChange} />
      </div>
      {claim.status === "explain" && <ExplanationCard claim={claim} onChange={onChange} />}
      <DecisionCard claim={claim} onChange={onChange} />
      {related.length > 0 && <RelatedClaims related={related} />}
      <Card title="Lịch sử hồ sơ"><ClaimHistory history={history} receipts={detail.explanationReceipts} submittedAt={claim.submittedAt} provenance={provenance} /></Card>
    </div>
  );
}

function ClaimFacts({ claim }: { claim: Claim }) {
  const rows: [string, string][] = [
    ["Thành viên", claim.memberRef],
    ["Cơ sở điều trị", claim.facility],
    ["Số tiền đề nghị", formatVnd(claim.requestedAmountVnd)],
    ["Ngày gửi", formatDate(claim.submittedAt)],
    ["Hạn xử lý", formatDate(claim.dueAt)],
    ...(claim.approvedAmountVnd !== null ? [["Số tiền chấp nhận", formatVnd(claim.approvedAmountVnd)] as [string, string]] : []),
    ...(claim.settlementId ? [["Đợt quyết toán", claim.settlementId] as [string, string]] : []),
  ];
  return (
    <Card title="Yêu cầu thanh toán">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-base">
        {rows.map(([label, value]) => (<div key={label} className="contents"><dt className="text-muted">{label}</dt><dd className="font-medium text-ink">{value}{label === "Hạn xử lý" && !isFinal(claim.status) && <span className="ml-2 align-middle"><DueBadge claim={claim} /></span>}</dd></div>))}
      </dl>
      <p className="mt-4 flex gap-2 text-sm text-muted"><ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />Bảo hiểm không nhận chẩn đoán hay chi tiết điều trị, chỉ nhận câu trả lời khớp hoặc không khớp.</p>
    </Card>
  );
}

function CheckCard({ claim, onChange }: { claim: Claim; onChange: () => void }) {
  const { settings, expire } = useSession();
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<{ value: VerificationOutcome; saved: boolean } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const decided = isFinal(claim.status);

  useEffect(() => {
    if (decided) { setOutcome(null); setFailure(null); }
  }, [decided]);

  const run = async () => {
    setBusy(true);
    setFailure(null);
    try {
      const answer = await verifyClaim(settings, claim.claimId);
      setOutcome({ value: answer.result, saved: answer.saved });
      onChange();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return expire();
      setOutcome(null);
      if (error instanceof ApiError && error.code === "already-decided") {
        setFailure("Hồ sơ này đã có quyết định cuối cùng.");
        onChange();
      } else {
        setFailure("Không kết nối được máy chủ Bảo hiểm. Thử lại sau.");
      }
    } finally {
      setBusy(false);
    }
  };

  const activeOutcome = decided ? null : outcome;
  const activeFailure = decided ? null : failure;
  const shown = activeOutcome ? outcomeMessage(activeOutcome.value) : null;
  return (
    <Card title="Đối chiếu với cơ sở điều trị">
      <div className="space-y-4">
        {claim.check && !activeOutcome && (
          <p className="text-base text-ink">
            Lần đối chiếu gần nhất: <strong>{claim.check.matches ? "Khớp" : "Không khớp"}</strong>, {formatDateTime(claim.check.checkedAt)}.
          </p>
        )}
        {!claim.check && !activeOutcome && <p className="text-base text-ink-2">Chưa đối chiếu. Junctura sẽ hỏi cơ sở điều trị và chỉ trả lời khớp hoặc không khớp, nếu thành viên đã đồng ý.</p>}
        {shown && <AlertBanner level={shown.level} title={shown.title}>{shown.text}</AlertBanner>}
        {activeOutcome && !activeOutcome.saved && <AlertBanner level="warning" title="Chưa lưu được kết quả">Kết quả hiện ở trên nhưng chưa được lưu. Đối chiếu lại khi hệ thống lưu trữ hoạt động.</AlertBanner>}
        {activeFailure && <AlertBanner level="critical" title="Chưa đối chiếu được">{activeFailure}</AlertBanner>}
        {!decided && <Button loading={busy} onClick={() => void run()}>{claim.check ? "Đối chiếu lại" : "Đối chiếu ngay"}</Button>}
      </div>
    </Card>
  );
}

function ExplanationCard({ claim, onChange }: { claim: Claim; onChange: () => void }) {
  const { settings, expire } = useSession();
  const { notify } = useToast();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const length = [...note.trim()].length;
  const valid = length >= NOTE_MIN && length <= NOTE_MAX;

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      await recordExplanationReceipt(settings, claim.claimId, note.trim());
      notify("Đã lưu ghi chú nhận giải trình.", "ok");
      setNote("");
      onChange();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) return expire();
      if (failure instanceof ApiError && failure.status === 409) {
        setError("Hồ sơ không còn chờ giải trình.");
        onChange();
      } else {
        setError("Chưa lưu được ghi chú. Hãy thử lại.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Yêu cầu giải trình đã ghi nhận">
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); void submit(); }}>
        <p className="text-base text-ink-2">{EXPLANATION_CONTACT}.</p>
        {claim.decision && <p className="text-sm text-muted">Ghi nhận lúc {formatDateTime(claim.decision.at)}{claim.decision.assessorName && ` · ${claim.decision.assessorName}`}</p>}
        <TextAreaField label="Ghi chú giải trình" required value={note} onChange={event => setNote(event.target.value)} rows={3}
          hint={`${length}/${NOTE_MAX} ký tự. Nhập ít nhất ${NOTE_MIN} ký tự.`}
          error={length > NOTE_MAX ? `Tối đa ${NOTE_MAX} ký tự.` : undefined} />
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button type="submit" loading={busy} disabled={!valid}>{EXPLANATION_RECEIVED_LABEL}</Button>
      </form>
    </Card>
  );
}

function DecisionCard({ claim, onChange }: { claim: Claim; onChange: () => void }) {
  const { settings, expire } = useSession();
  const { notify } = useToast();
  const [chosenKind, setKind] = useState<DecisionKind | null>(null);
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState(String(claim.requestedAmountVnd));
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [next, setNext] = useState<{ status: "loading" } | { status: "ready"; claim: Claim | null } | { status: "error" }>({ status: "loading" });

  useEffect(() => {
    if (!isFinal(claim.status)) return;
    const controller = new AbortController();
    setNext({ status: "loading" });
    getClaims(settings, controller.signal).then(
      queue => { if (!controller.signal.aborted) setNext({ status: "ready", claim: nextOpenClaim(queue.items, claim.claimId) }); },
      error => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) return expire();
        setNext({ status: "error" });
      },
    );
    return () => controller.abort();
  }, [claim.status, claim.claimId, settings, expire]);

  if (claim.decision && isFinal(claim.status)) {
    return (
      <Card title="Quyết định">
        <div className="space-y-2">
          <p className="flex flex-wrap items-center gap-2 text-lg font-semibold text-ink"><StatusBadge status={claim.status} />{formatDateTime(claim.decision.at)}{claim.decision.assessorName ? ` · ${claim.decision.assessorName}` : ""}</p>
          {claim.approvedAmountVnd !== null && (
            <p className="text-base text-ink">Số tiền chấp nhận: <strong>{formatVnd(claim.approvedAmountVnd)}</strong>
              {claim.approvedAmountVnd < claim.requestedAmountVnd && <> (giảm {formatVnd(claim.requestedAmountVnd - claim.approvedAmountVnd)} so với đề nghị)</>}</p>
          )}
          <p className="text-base text-ink-2">Lý do: {claim.decision.reason}</p>
          {claim.status === "accepted" && <p className="text-base text-ink-2">{claim.settlementId ? `Đã quyết toán trong đợt ${claim.settlementId}.` : "Đang chờ quyết toán."}</p>}
          <p className="text-sm text-muted">Quyết định cuối cùng, không sửa được.</p>
          {next.status === "ready" && (() => {
            const upcoming = next.claim;
            return (
              <div className="pt-2">{upcoming
                ? <Button icon={<ArrowRight aria-hidden className="size-4" />} onClick={() => navigate(`/doi-chieu/${encodeURIComponent(upcoming.claimId)}`)}>Hồ sơ kế tiếp: {upcoming.claimId}</Button>
                : <p className="text-base text-ink">Không còn hồ sơ cần xử lý.</p>}</div>
            );
          })()}
          {next.status === "error" && (
            <div className="pt-2"><Button variant="secondary" onClick={() => navigate("/")}>Về hàng chờ</Button></div>
          )}
        </div>
      </Card>
    );
  }

  const canRequestExplanation = claim.status !== "explain";
  const kind = chosenKind === "explain" && !canRequestExplanation ? null : chosenKind;
  const length = [...reason.trim()].length;
  const verified = claim.check?.matches === true;
  const blocked = kind === "accepted" && !verified;
  const enteredAmount = amount.trim();
  const approved = /^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(enteredAmount) ? Number(enteredAmount.replaceAll(".", "")) : NaN;
  const amountError = kind === "accepted" && !(Number.isSafeInteger(approved) && approved >= 1 && approved <= claim.requestedAmountVnd)
    ? `Nhập số nguyên từ 1 đến ${formatVnd(claim.requestedAmountVnd)}.` : undefined;
  const reduced = kind === "accepted" && !amountError && approved < claim.requestedAmountVnd;
  const valid = kind !== null && length >= REASON_MIN && length <= REASON_MAX && !blocked && !amountError;

  const submit = async () => {
    if (!kind || !valid || busy) return;
    setBusy(true);
    try {
      await decideClaim(settings, claim.claimId, { kind, reason: reason.trim(), ...(kind === "accepted" && { approvedAmountVnd: approved }) });
      notify(kind === "explain" ? "Đã ghi nhận yêu cầu giải trình" : `Đã ${DECISION_LABEL[kind].toLowerCase()} hồ sơ ${claim.claimId}.`, "ok");
      setKind(null);
      setReason("");
      setConfirming(false);
      onChange();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) return expire();
      setConfirming(false);
      if (failure instanceof ApiError && failure.code === "explain-pending") {
        setKind(null);
        setError("Hồ sơ đã có yêu cầu giải trình đang chờ phản hồi.");
        onChange();
        return;
      }
      setError(failure instanceof ApiError && failure.code === "not-verified" ? "Chỉ chấp nhận được hồ sơ đã đối chiếu và khớp."
        : failure instanceof ApiError && failure.code === "already-decided" ? "Hồ sơ này đã có quyết định cuối cùng. Tải lại trang."
          : "Chưa lưu được quyết định. Hãy thử lại.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Quyết định">
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); setError(null); if (valid) setConfirming(true); }}>
        <fieldset className="flex flex-wrap gap-4">
          <legend className="mb-2 text-sm font-medium text-ink">Chọn quyết định</legend>
          {(["accepted", "rejected", "explain"] as const).filter(value => value !== "explain" || canRequestExplanation).map(value => (
            <label key={value} className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input type="radio" name="decision" value={value} checked={kind === value} onChange={() => { setKind(value); setError(null); }} className="size-4 accent-brand" />
              {DECISION_LABEL[value]}
            </label>
          ))}
        </fieldset>
        {blocked && <p className="text-sm text-muted">Chỉ chấp nhận được hồ sơ đã đối chiếu và khớp. Hãy đối chiếu trước hoặc chọn quyết định khác.</p>}
        {kind === "accepted" && (
          <TextField label="Số tiền chấp nhận (₫)" inputMode="numeric" value={amount} onChange={event => setAmount(event.target.value)} error={amountError}
            hint={reduced ? `Giảm ${formatVnd(claim.requestedAmountVnd - approved)} so với đề nghị. Nêu lý do giảm ở ô bên dưới.` : "Có thể dùng dấu chấm để phân cách hàng nghìn. Để nguyên nếu chấp nhận toàn bộ số tiền đề nghị."} />
        )}
        <TextAreaField label="Lý do" required value={reason} onChange={event => setReason(event.target.value)} rows={3} maxLength={REASON_MAX + 50}
          hint={`${length}/${REASON_MAX} ký tự. Nêu lý do cụ thể, ít nhất ${REASON_MIN} ký tự.`}
          error={length > REASON_MAX ? `Tối đa ${REASON_MAX} ký tự.` : undefined} />
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button type="submit" disabled={!valid}>{kind ? DECISION_LABEL[kind] : "Xác nhận quyết định"}</Button>
      </form>
      {kind && <ConfirmDialog open={confirming} danger={kind === "rejected"} loading={busy} title={`${DECISION_LABEL[kind]} hồ sơ ${claim.claimId}?`} confirmLabel={DECISION_LABEL[kind]}
        onCancel={() => setConfirming(false)} onConfirm={() => void submit()}
        description={kind === "explain"
          ? <>Ghi nhận yêu cầu giải trình cho hồ sơ <strong>{claim.claimId}</strong> ({formatVnd(claim.requestedAmountVnd)}). {EXPLANATION_CONTACT}.</>
          : <>{DECISION_LABEL[kind]} hồ sơ <strong>{claim.claimId}</strong>.<br />
            {kind === "accepted" ? "Số tiền chấp nhận " : "Số tiền đề nghị "}<strong>{formatVnd(kind === "accepted" ? approved : claim.requestedAmountVnd)}</strong>{reduced && <> (đề nghị {formatVnd(claim.requestedAmountVnd)})</>}.<br />
            Đây là quyết định cuối cùng, <strong>không sửa được</strong>.</>} />}
    </Card>
  );
}

function RelatedClaims({ related }: { related: RelatedClaim[] }) {
  const columns: Column<RelatedClaim>[] = [
    { key: "claimId", header: "Mã hồ sơ", mono: true, sortValue: row => row.claimId },
    { key: "date", header: "Ngày gửi", render: row => formatDate(row.submittedAt), sortValue: row => Date.parse(row.submittedAt) },
    { key: "amount", header: "Số tiền đề nghị", align: "right", render: row => formatVnd(row.requestedAmountVnd), sortValue: row => row.requestedAmountVnd },
    { key: "status", header: "Trạng thái", render: row => <StatusBadge status={row.status} />, sortValue: row => row.status },
  ];
  return (
    <Card title="Hồ sơ khác của người này" count={related.length}>
      <DataTable caption="Hồ sơ khác của cùng thành viên" columns={columns} rows={related} rowKey={row => row.claimId} onRowClick={row => navigate(`/doi-chieu/${encodeURIComponent(row.claimId)}`)} />
    </Card>
  );
}

export function ClaimHistory({ history, receipts = [], submittedAt, provenance }: {
  history: ClaimDetail["history"]; receipts?: ClaimDetail["explanationReceipts"]; submittedAt: string; provenance?: PublicConfig["provenance"];
}) {
  const entries = [...history, ...receipts.map(entry => ({ ...entry, type: "explanation-receipt" as const }))]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const items: TimelineItem[] = [
    ...entries.map((entry, index): TimelineItem => {
      let item: TimelineItem;
      if (entry.type === "check") {
        item = { id: `c${index}`, time: entry.at, title: `Đối chiếu: ${entry.matches ? "khớp" : "không khớp"}`, description: entry.assessorName, tone: entry.matches ? "ok" : "warn" };
      } else if (entry.type === "explanation-receipt") {
        item = { id: `r${index}`, time: entry.at, title: EXPLANATION_RECEIVED_LABEL, description: <>{entry.note}{entry.assessorName && ` · ${entry.assessorName}`}</>, tone: "ok" };
      } else {
        item = { id: `d${index}`, time: entry.at, title: DECISION_LABEL[entry.kind],
          description: <>{entry.approvedAmountVnd !== undefined && <>Số tiền chấp nhận một phần <strong>{formatVnd(entry.approvedAmountVnd)}</strong><br /></>}
            {entry.reason}{entry.assessorName && ` · ${entry.assessorName}`}</>,
          tone: entry.kind === "accepted" ? "ok" : entry.kind === "rejected" ? "danger" : "brand" };
      }
      if (!entry.recordId || !provenance) return item;
      return {
        ...item,
        title: <span className="inline-flex flex-wrap items-center gap-2">
          {item.title}
          <ProvenanceLink {...provenance} collection={entry.type === "check" ? "checks" : "decisions"} recordId={entry.recordId} />
        </span>,
      };
    }),
    { id: "submitted", time: submittedAt, title: "Nhận yêu cầu thanh toán", tone: "neutral" },
  ];
  return <Timeline label="Lịch sử hồ sơ" items={items} />;
}
