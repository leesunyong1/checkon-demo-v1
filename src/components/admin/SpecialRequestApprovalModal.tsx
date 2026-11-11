"use client";

import { useState, useMemo, useEffect } from "react";
import {
  X,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Send,
  Calendar,
  DollarSign,
  User,
  Phone,
  Tag,
  AlertTriangle,
  ChevronRight,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { StatusPill } from "@/components/StatusPill";
import {
  formatPrice,
  statusLabel,
  getTagCategory,
  getTagBadgeClass,
  type Reservation,
} from "@/lib/demo-data";
import {
  parseSpecialRequest,
  addMinutesToTimeString,
  parseDurationMinutes,
  type ParsedSpecialRequest,
} from "@/lib/special-request-parser";
import {
  approveReservationWithAdjustment,
  proposeAlternativeTimeForReservation,
} from "@/lib/shop-store";

interface SpecialRequestApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservation: Reservation | null;
  onApproveSuccess?: (updated: Reservation) => void;
}

export function SpecialRequestApprovalModal({
  isOpen,
  onClose,
  reservation,
  onApproveSuccess,
}: SpecialRequestApprovalModalProps) {
  const analysis: ParsedSpecialRequest = useMemo(() => {
    return parseSpecialRequest(reservation || {});
  }, [reservation]);

  // Adjustments state
  const [selectedDuration, setSelectedDuration] = useState<number>(
    analysis.recommendedDurationMinutes || 60,
  );
  const [includeExtraPrice, setIncludeExtraPrice] = useState<boolean>(analysis.totalExtraPrice > 0);
  const [waiveDeposit, setWaiveDeposit] = useState<boolean>(reservation?.depositStatus === "waived");
  const [approvalNote, setApprovalNote] = useState<string>("");

  // Alternative proposal state
  const [showAlternativePanel, setShowAlternativePanel] = useState(false);
  const [proposedTime, setProposedTime] = useState<string>(() => {
    return addMinutesToTimeString(reservation?.time || "14:00", 30);
  });
  const [proposedDate, setProposedDate] = useState<string>(reservation?.date || "9월 30일");
  const [customProposalMsg, setCustomProposalMsg] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync state whenever reservation changes
  useEffect(() => {
    if (!isOpen || !reservation) return;
    setSelectedDuration(analysis.recommendedDurationMinutes || 60);
    setIncludeExtraPrice(analysis.totalExtraPrice > 0);
    setWaiveDeposit(reservation.depositStatus === "waived");
    setApprovalNote(
      analysis.items.length > 0
        ? `[특이사항 승인: ${analysis.items.map((i) => i.title).join(", ")}]`
        : "[특이사항 승인 완료]",
    );
    setProposedTime(addMinutesToTimeString(reservation.time || "14:00", 30));
    setProposedDate(reservation.date || "9월 30일");
    setShowAlternativePanel(false);
  }, [isOpen, reservation, analysis]);

  // Calculate real-time end time based on selected duration
  const calculatedEndTime = useMemo(() => {
    return addMinutesToTimeString(reservation?.time || "14:00", selectedDuration);
  }, [reservation?.time, selectedDuration]);

  // Calculate final total price
  const extraPriceAmount = includeExtraPrice ? analysis.totalExtraPrice : 0;
  const finalPrice = (reservation?.price || 0) + extraPriceAmount;

  // Render check AFTER all hooks have executed
  if (!isOpen || !reservation) return null;

  // Handle Action 1: Approve with recommended (or custom) extended duration
  const handleApproveWithExtension = () => {
    setIsSubmitting(true);
    try {
      const extraTags = analysis.items.map((i) => i.title.split(" ")[0]);
      const res = approveReservationWithAdjustment(reservation.id, {
        durationMinutes: selectedDuration,
        extraPrice: extraPriceAmount,
        approvalNote: approvalNote.trim() || undefined,
        waiveDeposit,
        tags: extraTags,
      });

      if (res.success && res.reservation) {
        toast.success(`🎉 ${reservation.customer} 고객님의 예약이 승인 및 확정되었습니다!`, {
          description: `시술 시간 ${selectedDuration}분 (${reservation.time} ~ ${calculatedEndTime}) · ${formatPrice(finalPrice)}`,
        });
        onApproveSuccess?.(res.reservation);
        onClose();
      } else {
        toast.error("예약 승인 처리에 실패했습니다. 다시 시도해 주세요.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Action 2: Approve with default base duration (no extension)
  const handleApproveWithDefaultDuration = () => {
    setIsSubmitting(true);
    try {
      const baseMinutes = analysis.baseDurationMinutes || 60;
      const res = approveReservationWithAdjustment(reservation.id, {
        durationMinutes: baseMinutes,
        extraPrice: 0,
        approvalNote: "[기본 시간으로 승인 완료]",
        waiveDeposit,
      });

      if (res.success && res.reservation) {
        toast.success(`✓ ${reservation.customer} 고객님 기본 시간으로 승인되었습니다.`, {
          description: `시술 시간 ${baseMinutes}분 · ${formatPrice(reservation.price)}`,
        });
        onApproveSuccess?.(res.reservation);
        onClose();
      } else {
        toast.error("예약 승인 처리에 실패했습니다.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Action 3: Send alternative time proposal to customer
  const handleSendAlternativeProposal = () => {
    setIsSubmitting(true);
    try {
      const res = proposeAlternativeTimeForReservation(reservation.id, {
        proposedTime,
        proposedDate,
        reasonText: customProposalMsg.trim() || undefined,
      });

      if (res.success && res.reservation) {
        toast.success("고객 대화창으로 대안 시간 제안이 전송되었습니다.", {
          description: `제안 일정: ${proposedDate} ${proposedTime}`,
        });
        onApproveSuccess?.(res.reservation);
        onClose();
      } else {
        toast.error("대안 시간 제안 전송에 실패했습니다.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl transition-all flex flex-col animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-foreground">
                  체크온 특이사항 분석 & 승인
                </h2>
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
                  스마트 승인
                </span>
              </div>
              <p className="text-[0.6875rem] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
                고객 메모와 특이사항을 분석하여 소요 시간과 슬롯을 안전하게 자동 연장합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4.5 flex-1">
          {/* Customer & Booking Header Card */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-800/40 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="h-10 w-10 shrink-0 rounded-full bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-black text-base flex items-center justify-center">
                  {(reservation.customer || "고").slice(0, 1)}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-extrabold text-foreground">
                      {reservation.customer} 님
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.6875rem] font-bold border ${
                        (reservation.customerTier || "new") === "vip"
                          ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                          : (reservation.customerTier || "new") === "regular"
                            ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                            : (reservation.customerTier || "new") === "warning"
                              ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800"
                              : (reservation.customerTier || "new") === "blacklisted"
                                ? "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800"
                                : "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
                      }`}
                    >
                      {(reservation.customerTier || "new") === "vip"
                        ? "⭐ 단골 VIP"
                        : (reservation.customerTier || "new") === "regular"
                          ? "단골"
                          : (reservation.customerTier || "new") === "warning"
                            ? "⚠️ 주의 고객"
                            : (reservation.customerTier || "new") === "blacklisted"
                              ? "🚨 블랙리스트"
                              : "신규 (NEW)"}
                      <span>· {reservation.customerVisitCount || 1}회</span>
                    </span>
                    {reservation.customerPhone && (
                      <span className="text-xs font-mono text-zinc-500 bg-white dark:bg-zinc-800 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
                        {reservation.customerPhone}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 mt-1 flex-wrap">
                    <span className="font-semibold text-foreground">{reservation.menu}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-mono">
                      <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                      {reservation.date} {reservation.time}
                    </span>
                    <span>•</span>
                    <span className="font-mono font-bold text-foreground">
                      기본 {analysis.baseDurationMinutes}분
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-200 dark:border-zinc-700">
                <StatusPill status={reservation.status} />
                <span className="text-sm font-black text-foreground tabular-nums">
                  {formatPrice(reservation.price)}
                </span>
              </div>
            </div>
          </div>

          {/* 3대 핵심 요약 카드 그리드 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Card 1: 특이사항 핵심 요청 */}
            <div className="rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/50 dark:bg-amber-950/20 p-3.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-amber-900 dark:text-amber-200">
                  <span className="flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    1. 특이사항 핵심 요청
                  </span>
                  <span className="text-[10px] bg-amber-200/80 dark:bg-amber-900/80 text-amber-900 dark:text-amber-100 px-1.5 py-0.2 rounded font-bold">
                    {analysis.items.length}건 감지
                  </span>
                </div>
                <div className="mt-2.5 space-y-1.5">
                  {analysis.items.length === 0 ? (
                    <p className="text-xs text-zinc-500">기본 시술 요청 (특이사항 없음)</p>
                  ) : (
                    analysis.items.map((item) => (
                      <div
                        key={item.id}
                        className="text-xs bg-white dark:bg-zinc-800/80 rounded-lg p-2 border border-amber-200/60 dark:border-amber-900/40"
                      >
                        <div className="flex items-center justify-between font-bold text-foreground">
                          <span className="flex items-center gap-1">
                            <span>{item.icon}</span>
                            <span>{item.title}</span>
                          </span>
                          {item.extraMinutes > 0 && (
                            <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                              +{item.extraMinutes}분
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 leading-snug">
                          {item.detail}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
              {analysis.cautionNotes.length > 0 && (
                <div className="mt-2 text-[10px] font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 p-1.5 rounded border border-rose-200 dark:border-rose-900/50">
                  ⚠️ {analysis.cautionNotes[0]}
                </div>
              )}
            </div>

            {/* Card 2: 시술 시간 스마트 연장 */}
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    2. 시술 시간 변경 권장
                  </span>
                  {analysis.totalExtraMinutes > 0 && (
                    <span className="text-[10px] bg-emerald-200 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-100 px-1.5 py-0.2 rounded font-bold animate-pulse">
                      +{analysis.totalExtraMinutes}분 연장
                    </span>
                  )}
                </div>
                <div className="mt-2.5 space-y-2">
                  <div className="bg-white dark:bg-zinc-800/80 rounded-lg p-2.5 border border-emerald-200/60 dark:border-emerald-900/40">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500">기본 소요 시간:</span>
                      <span className="font-mono text-zinc-600 dark:text-zinc-400">
                        {analysis.baseDurationMinutes}분 ({reservation.time} ~{" "}
                        {analysis.originalEndTime})
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-300 mt-1.5 pt-1.5 border-t border-zinc-100 dark:border-zinc-700/60">
                      <span>체크온 권장 시간:</span>
                      <span className="font-mono text-sm">
                        {selectedDuration}분 ({reservation.time} ~ {calculatedEndTime})
                      </span>
                    </div>
                  </div>

                  {/* Quick duration selection chips */}
                  <div className="flex items-center gap-1 flex-wrap pt-0.5">
                    {[60, 75, 80, 90, 100, 120].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setSelectedDuration(mins)}
                        className={`text-[10px] font-bold px-2 py-1 rounded-md transition-all cursor-pointer ${
                          selectedDuration === mins
                            ? "bg-emerald-600 text-white shadow-2xs"
                            : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 border border-zinc-200 dark:border-zinc-700"
                        }`}
                      >
                        {mins}분
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[10px] text-emerald-800 dark:text-emerald-300 flex items-center gap-1 font-medium">
                <Check className="h-3 w-3 text-emerald-600" />
                승인 시 캘린더 슬롯이 자동 잠금되어 다음 예약 충돌을 방지합니다.
              </p>
            </div>

            {/* Card 3: 예상 추가 요금 산정 */}
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/50 dark:bg-indigo-950/20 p-3.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-indigo-900 dark:text-indigo-200">
                  <span className="flex items-center gap-1.5">
                    <DollarSign className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    3. 예상 추가 요금 산정
                  </span>
                  {analysis.totalExtraPrice > 0 && (
                    <span className="text-[10px] bg-indigo-200 dark:bg-indigo-900 text-indigo-900 dark:text-indigo-100 px-1.5 py-0.2 rounded font-bold">
                      +{analysis.totalExtraPrice.toLocaleString()}원
                    </span>
                  )}
                </div>
                <div className="mt-2.5 space-y-2">
                  <div className="bg-white dark:bg-zinc-800/80 rounded-lg p-2.5 border border-indigo-200/60 dark:border-indigo-900/40 text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-zinc-500">
                      <span>기본 시술 금액:</span>
                      <span className="font-mono tabular-nums">
                        {formatPrice(reservation.price)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-zinc-500">
                      <span>특이사항 추가금:</span>
                      <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400 font-bold">
                        +{analysis.totalExtraPrice.toLocaleString()}원
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-black text-foreground pt-1.5 border-t border-zinc-100 dark:border-zinc-700/60 text-sm">
                      <span>최종 결제 예정:</span>
                      <span className="font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                        {formatPrice(finalPrice)}
                      </span>
                    </div>
                  </div>

                  {/* Toggle: Include extra price */}
                  {analysis.totalExtraPrice > 0 && (
                    <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer select-none pt-0.5">
                      <input
                        type="checkbox"
                        checked={includeExtraPrice}
                        onChange={(e) => setIncludeExtraPrice(e.target.checked)}
                        className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer"
                      />
                      <span className="font-semibold text-[11px]">
                        추가 요금(+{analysis.totalExtraPrice.toLocaleString()}원) 결제액에 자동 합산
                      </span>
                    </label>
                  )}
                </div>
              </div>
              <p className="mt-2 text-[10px] text-zinc-500 dark:text-zinc-400">
                시술 현장 상황에 따라 추가 요금은 언제든 수정 가능합니다.
              </p>
            </div>
          </div>

          {/* Alternative Schedule Proposal Section (Collapsible) */}
          {showAlternativePanel ? (
            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-3 animate-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-amber-600" />
                  고객에게 대안 시간 제안하기 (일정 조율)
                </span>
                <button
                  type="button"
                  onClick={() => setShowAlternativePanel(false)}
                  className="text-xs text-zinc-400 hover:text-zinc-600 cursor-pointer"
                >
                  닫기
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
                    제안 일자
                  </label>
                  <input
                    type="text"
                    value={proposedDate}
                    onChange={(e) => setProposedDate(e.target.value)}
                    placeholder="예: 9월 30일"
                    className="mt-1 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
                    제안 시작 시간
                  </label>
                  <input
                    type="time"
                    value={proposedTime}
                    onChange={(e) => setProposedTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
                  고객 대화창으로 발송될 친절한 안내 메시지 (수정 가능)
                </label>
                <textarea
                  rows={2}
                  value={customProposalMsg}
                  onChange={(e) => setCustomProposalMsg(e.target.value)}
                  placeholder={`안녕하세요 ${reservation.customer} 고객님! 요청해주신 추가 시술(쏙오프/연장)을 꼼꼼히 진행해 드리기 위해 약 20~30분의 추가 시술 시간이 필요합니다. 기존 예약 시간(${reservation.time}) 뒤에 예약이 있어, [${proposedDate} ${proposedTime}]으로 시간을 조정해 드려도 괜찮으실까요?`}
                  className="mt-1 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 text-xs text-foreground placeholder:text-zinc-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAlternativePanel(false)}
                  className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSendAlternativeProposal}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>대안 시간 메시지 발송</span>
                </button>
              </div>
            </div>
          ) : null}

          {/* Admin Approval Note Input */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                원장님 승인 메모 (내부 기록용)
              </label>
              {!showAlternativePanel && (
                <button
                  type="button"
                  onClick={() => setShowAlternativePanel(true)}
                  className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer flex items-center gap-1"
                >
                  <Clock className="h-3 w-3" />뒤 예약 겹침? 대안 시간 제안하기 →
                </button>
              )}
            </div>
            <input
              type="text"
              value={approvalNote}
              onChange={(e) => setApprovalNote(e.target.value)}
              placeholder="예: 타샵 쏙오프 및 찢어진 손톱 보수 확인 완료"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/60 px-3.5 py-2.5 text-sm sm:text-xs text-foreground placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
        </div>

        {/* Modal Footer: 1-Click Fast Action Buttons with Safe-Area & Touch Target */}
        <div className="sticky bottom-0 z-10 flex flex-col sm:flex-row items-center justify-between gap-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 py-3 sm:px-5 sm:py-4 safe-area-bottom">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-95 cursor-pointer transition-colors"
            >
              닫기
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleApproveWithDefaultDuration}
              className="min-h-[44px] flex-[1.5] sm:flex-none px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-300 text-xs font-bold cursor-pointer transition-all active:scale-95 disabled:opacity-50"
              title="시간 연장 없이 기본 소요 시간으로 확정 승인"
            >
              기본 시간 승인 ({analysis.baseDurationMinutes}분)
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Primary Recommended Button: Approve & Auto Extend Duration */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleApproveWithExtension}
              className="min-h-[46px] w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>✓ 승인 &amp; 시간 자동 연장 ({selectedDuration}분 적용)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
