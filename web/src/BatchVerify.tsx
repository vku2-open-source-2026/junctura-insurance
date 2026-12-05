// SPDX-FileCopyrightText: 2026 Junctura Contributors
// SPDX-License-Identifier: Apache-2.0
import { AlertBanner, Button, ConfirmDialog } from "@junctura/health-ui";
import { ListChecks } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ApiError, verifyClaim } from "./api";
import { OUTCOME } from "./format";
import { useSession } from "./session";
import type { Claim } from "./types";

/** At most this many claims are checked in one go, so one click cannot flood Junctura. */
export const BATCH_LIMIT = 25;
const TIMEOUT_LIMIT = 3;

interface Tally { match: number; mismatch: number; noConsent: number; failed: number; timeout: number; unsaved: number }
const EMPTY: Tally = { match: 0, mismatch: 0, noConsent: 0, failed: 0, timeout: 0, unsaved: 0 };

/**
 * Checks the claims that were never checked, one after another, oldest first. It stops when
 * Junctura cannot be reached, refuses the application or times out repeatedly.
 */
export function BatchVerify({ claims, onDone }: { claims: Claim[]; onDone: () => void }) {
  const { settings, expire } = useSession();
  const batch = [...claims].filter(claim => claim.status === "new").sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt)).slice(0, BATCH_LIMIT);
  const [confirming, setConfirming] = useState(false);
  const [running, setRunning] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [tally, setTally] = useState<Tally | null>(null);
  const [stopped, setStopped] = useState<"unavailable" | "not-authorized" | "timeout" | "cancelled" | null>(null);
  const activeRun = useRef<AbortController | null>(null);
  useEffect(() => () => {
    activeRun.current?.abort();
    activeRun.current = null;
  }, []);

  const run = async () => {
    setConfirming(false);
    setRunning(true);
    setStopping(false);
    setStopped(null);
    const controller = new AbortController();
    activeRun.current = controller;
    const result: Tally = { ...EMPTY };
    const todo = batch;
    setProgress({ done: 0, total: todo.length });
    setTally(result);
    let reason: typeof stopped = null;
    let consecutiveTimeouts = 0;
    for (const [index, claim] of todo.entries()) {
      try {
        const response = await verifyClaim(settings, claim.claimId, controller.signal);
        if (controller.signal.aborted) break;
        const answer = response.result;
        consecutiveTimeouts = answer.status === "timeout" ? consecutiveTimeouts + 1 : 0;
        if (answer.status === "ok") {
          result[answer.matches ? "match" : "mismatch"]++;
          if (!response.saved) result.unsaved++;
        }
        else if (answer.status === "no-consent") result.noConsent++;
        else if (answer.status === "timeout") result.timeout++;
        else if (answer.status === "unavailable" || answer.status === "not-authorized") { reason = answer.status; break; }
        else result.failed++;
      } catch (error) {
        if (controller.signal.aborted) break;
        if (error instanceof ApiError && error.status === 401) return expire();
        if (error instanceof ApiError && error.status === 403) { reason = "not-authorized"; break; }
        if (error instanceof ApiError && error.status === 503) { reason = "unavailable"; break; }
        consecutiveTimeouts = 0;
        result.failed++;
      }
      setProgress({ done: index + 1, total: todo.length });
      setTally({ ...result });
      if (consecutiveTimeouts >= TIMEOUT_LIMIT) { reason = "timeout"; break; }
    }
    if (activeRun.current !== controller) return;
    activeRun.current = null;
    setStopped(controller.signal.aborted ? "cancelled" : reason);
    setStopping(false);
    setRunning(false);
    onDone();
  };

  if (batch.length === 0 && !running && !tally) return null;
  const finished = tally !== null && !running;
  const percent = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
  return (
    <div className="space-y-3">
      {!running && batch.length > 0 && (
        <Button variant="secondary" icon={<ListChecks aria-hidden className="size-4" />} onClick={() => setConfirming(true)}>Đối chiếu {batch.length} hồ sơ chưa kiểm tra</Button>
      )}
      {running && (
        <div className="space-y-2" role="status">
          <p id="batch-progress-label" className="text-base text-ink">Đang đối chiếu {progress.done}/{progress.total} hồ sơ</p>
          <div role="progressbar" aria-labelledby="batch-progress-label" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}
            className="h-2 w-full max-w-md overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-brand transition-[width] duration-200" style={{ width: `${percent}%` }} />
          </div>
          <div><Button variant="secondary" disabled={stopping} onClick={() => { setStopping(true); activeRun.current?.abort(); }}>{stopping ? "Đang dừng…" : "Dừng"}</Button></div>
        </div>
      )}
      {finished && tally && (
        <AlertBanner level={stopped === "unavailable" || stopped === "not-authorized" || tally.timeout > 0 || tally.unsaved > 0 ? "warning" : "info"} title={stopped === "cancelled" ? "Đã dừng đối chiếu" : stopped ? "Đối chiếu dừng giữa chừng" : "Đã đối chiếu xong"}>
          {tally.match} khớp, {tally.mismatch} không khớp, {tally.noConsent} chưa có đồng thuận, {tally.failed} lỗi.
          {tally.timeout > 0 && ` ${OUTCOME.timeout.label} ở ${tally.timeout} hồ sơ.`}
          {stopped === "timeout" && ` Đã dừng sau ${TIMEOUT_LIMIT} lần chờ liên tiếp. Thử lại sau.`}
          {tally.unsaved > 0 && ` ${tally.unsaved} kết quả chưa lưu được vào hệ thống lưu trữ.`}
          {stopped === "unavailable" && " Chưa kết nối được Junctura hoặc cơ sở điều trị. Thử lại sau."}
          {stopped === "not-authorized" && " Junctura từ chối ứng dụng này. Liên hệ quản trị Junctura."}
        </AlertBanner>
      )}
      <ConfirmDialog open={confirming} title={`Đối chiếu ${batch.length} hồ sơ chưa kiểm tra?`} confirmLabel="Bắt đầu đối chiếu" onCancel={() => setConfirming(false)} onConfirm={() => void run()}
        description={<>Junctura sẽ hỏi cơ sở điều trị từng hồ sơ, lần lượt từ hồ sơ cũ nhất, và chỉ trả lời khớp hoặc không khớp. Hồ sơ nào thành viên chưa đồng ý sẽ được báo riêng. Mỗi lần hỏi được ghi vào nhật ký. Mỗi lượt tối đa {BATCH_LIMIT} hồ sơ.</>} />
    </div>
  );
}
