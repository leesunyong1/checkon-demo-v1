"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Bell,
  MessageSquare,
  Clock,
  MapPin,
  Calendar,
  CheckCircle2,
  Send,
  AlertTriangle,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Smartphone,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import {
  type Reservation,
  getReservationSummary,
} from "@/lib/demo-data";
import {
  type ReminderType,
  type ReminderChannel,
  type ReminderNotification,
  getReminderNotifications,
  sendReminderNotification,
  generateReminderTemplate,
  REMINDERS_EVENT,
  useShopProfile,
} from "@/lib/shop-store";
import { playNotificationSound } from "@/lib/notification-sound";
import { shareReservationViaKakao } from "@/lib/kakao-share";

interface ReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservation: Reservation | null;
}

export function ReminderModal({ isOpen, onClose, reservation }: ReminderModalProps) {
  const { shop } = useShopProfile();
  const [activeType, setActiveType] = useState<ReminderType>("confirmed");
  const [activeChannel, setActiveChannel] = useState<ReminderChannel>("kakao_alimtalk");
  const [reminders, setReminders] = useState<ReminderNotification[]>([]);
  const [isSending, setIsSending] = useState(false);

  // Sync reminders for this reservation
  useEffect(() => {
    if (!isOpen || !reservation) return;
    const sync = () => {
      setReminders(getReminderNotifications(reservation.id));
    };
    sync();
    window.addEventListener(REMINDERS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(REMINDERS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [isOpen, reservation]);

  // Generate current preview
  const preview = useMemo(() => {
    if (!reservation) return null;
    return generateReminderTemplate(activeType, {
      id: reservation.id,
      customer: reservation.customer,
      date: reservation.date,
      time: reservation.time,
      treatment: (reservation as any).treatment || reservation.menu,
      customerPhone: reservation.customerPhone,
      depositAmount: reservation.depositAmount,
      shopName: shop?.name,
      shopAddress: shop?.address,
      shopPhone: shop?.phone,
      shopSlug: shop?.slug,
    });
  }, [activeType, reservation, shop]);

  if (!isOpen || !reservation || !preview) return null;

  const handleSendReminder = () => {
    setIsSending(true);
    try {
      playNotificationSound();
    } catch {}

    setTimeout(() => {
      sendReminderNotification({
        reservation,
        type: activeType,
        channel: activeChannel,
        shopProfile: {
          name: shop?.name,
          address: shop?.address,
          phone: shop?.phone,
          slug: shop?.slug,
        },
      });

      // 백엔드 자동 발송 API 비동기 호출 (0-클릭 문자/알림톡 연동)
      fetch("/api/send-notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: reservation.customer,
          customerPhone: reservation.customerPhone,
          shopName: shop?.name || "체크온 공식 파트너",
          shopAddress: shop?.address || "",
          shopPhone: shop?.phone,
          date: reservation.date,
          time: reservation.time,
          menu: (reservation as any).treatment || reservation.menu,
          depositAmount: reservation.depositAmount,
          type: activeType,
          channel: activeChannel,
        }),
      }).catch(() => {});

      setIsSending(false);

      const typeLabel =
        activeType === "confirmed"
          ? "예약 확정 알림톡"
          : activeType === "d-1"
            ? "D-1 전일 리마인더"
            : "D-Day 당일 출발 리마인더";

      toast.success(`📢 [${typeLabel}]이 고객님께 정상 발송되었습니다!`, {
        description: `${reservation.customer} (${reservation.customerPhone || "010-****-****"}) 발송 완료`,
      });
    }, 400);
  };

  const handleKakaoDirectShare = async () => {
    if (!reservation) return;
    const bookingUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/${shop?.slug || "momo-nail"}`
        : `https://checkon.kr/${shop?.slug || "momo-nail"}`;

    await shareReservationViaKakao({
      shopName: shop?.name || "체크온 공식 파트너",
      shopAddress: shop?.address || "서울 강남구 역삼로 123",
      shopPhone: shop?.phone,
      customerName: reservation.customer,
      customerPhone: reservation.customerPhone,
      date: reservation.date,
      time: reservation.time,
      menu: (reservation as any).treatment || reservation.menu,
      price: reservation.price,
      depositAmount: reservation.depositAmount,
      bookingUrl,
    });
  };

  const hasSentThisType = reminders.some((r) => r.type === activeType);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl max-h-[92vh] flex flex-col rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/70 dark:bg-zinc-900/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400 flex items-center justify-center shadow-xs">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-zinc-900 dark:text-white">
                  노쇼 방지 알림톡 · 리마인더 시뮬레이터
                </h3>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400">
                  5단계 연동
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {reservation.customer} 고객님 · {reservation.date} {reservation.time} ({reservation.menu})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* 100% 무인 자동 발송 시스템 작동 배너 */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100 flex items-start gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs text-xs font-bold mt-0.5">
              ✓
            </span>
            <div className="text-xs space-y-0.5">
              <strong className="font-extrabold block text-emerald-900 dark:text-emerald-200">
                100% 전자동 무인 발송 시스템 작동 중
              </strong>
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300 leading-relaxed">
                원장님이 일일이 누르지 않아도, <strong>[1차 즉시 확정 ➜ 2차 전일 D-1 ➜ 3차 당일 2시간 전]</strong> 3단계 리마인더가 고객 휴대폰으로 시계태엽처럼 자동 발송됩니다.
              </p>
            </div>
          </div>

          {/* Reminder Step Tabs */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block">
              발송 단계 확인 (3단계 노쇼 방어선)
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setActiveType("confirmed")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeType === "confirmed"
                    ? "border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 shadow-xs ring-1 ring-amber-400/50"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                }`}
              >
                <div className="flex items-center gap-1">
                  <span>1차: 예약 확정</span>
                  {reminders.some((r) => r.type === "confirmed") && (
                    <span className="text-[9px] text-emerald-600 font-black">✓완료</span>
                  )}
                </div>
                <span className="text-[10px] font-medium opacity-75">입금 확인 즉시 (자동)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveType("d-1")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeType === "d-1"
                    ? "border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 shadow-xs ring-1 ring-amber-400/50"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                }`}
              >
                <div className="flex items-center gap-1">
                  <span>2차: D-1 리마인더</span>
                  {reminders.some((r) => r.type === "d-1") && (
                    <span className="text-[9px] text-emerald-600 font-black">✓완료</span>
                  )}
                </div>
                <span className="text-[10px] font-medium opacity-75">전날 18:00 (자동)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveType("d-day")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  activeType === "d-day"
                    ? "border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 shadow-xs ring-1 ring-amber-400/50"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                }`}
              >
                <div className="flex items-center gap-1">
                  <span>3차: 당일 리마인더</span>
                  {reminders.some((r) => r.type === "d-day") && (
                    <span className="text-[9px] text-emerald-600 font-black">✓완료</span>
                  )}
                </div>
                <span className="text-[10px] font-medium opacity-75">방문 2시간 전 (자동)</span>
              </button>
            </div>
          </div>

          {/* Channel Selector */}
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800">
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-zinc-500" />
              발송 채널
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveChannel("kakao_alimtalk")}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeChannel === "kakao_alimtalk"
                    ? "bg-[#FEE500] text-[#191919] shadow-xs"
                    : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200"
                }`}
              >
                카카오 알림톡 (기본)
              </button>
              <button
                type="button"
                onClick={() => setActiveChannel("sms")}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeChannel === "sms"
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200"
                }`}
              >
                LMS / SMS 문자
              </button>
            </div>
          </div>

          {/* Kakao Alimtalk Preview Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block">
                실제 고객 수신 화면 미리보기
              </span>
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                카카오 비즈니스 공식 규격 템플릿
              </span>
            </div>

            <div className="rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-[#BACEE0] dark:bg-zinc-950 p-3.5 sm:p-4 shadow-inner">
              {/* Phone Mock Card */}
              <div className="max-w-sm mx-auto rounded-2xl bg-white dark:bg-zinc-900 shadow-lg border border-black/5 dark:border-zinc-800 overflow-hidden text-zinc-900 dark:text-zinc-100">
                {/* Kakao Header */}
                <div className="bg-[#FEE500] text-[#191919] px-3.5 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#3C1E1E]" />
                    <span className="font-extrabold text-xs tracking-tight">알림톡 도착</span>
                  </div>
                  <span className="text-[10px] font-bold opacity-80">
                    {shop?.name || "체크온 공식 파트너"}
                  </span>
                </div>

                {/* Bubble Body */}
                <div className="p-3.5 space-y-3 text-xs">
                  <div>
                    <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white leading-tight">
                      {preview.title}
                    </h4>
                  </div>

                  <div className="whitespace-pre-line leading-relaxed text-zinc-700 dark:text-zinc-300 font-sans text-[11px] bg-zinc-50 dark:bg-zinc-800/40 p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-800/80">
                    {preview.body}
                  </div>

                  {/* Actions */}
                  <div className="space-y-1.5 pt-1">
                    {preview.actions.map((act, i) => (
                      <div
                        key={i}
                        className="w-full py-2 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-center font-bold text-xs text-zinc-900 dark:text-white transition-colors flex items-center justify-center gap-1"
                      >
                        <span>{act.label}</span>
                        <ChevronRight className="w-3 h-3 opacity-60" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Trigger Buttons */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={isSending}
              onClick={handleSendReminder}
              className="w-full py-2.5 px-4 rounded-2xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-[0.99]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {isSending
                  ? "문자 재발송 중..."
                  : hasSentThisType
                    ? "📢 고객 요청 시 문자/알림톡 수동 재전송"
                    : "📢 고객 휴대폰으로 문자/알림톡 즉시 수동 발송"}
              </span>
            </button>

            {/* 실제 카카오톡 다이렉트 전송 (비용 0원) */}
            <button
              type="button"
              onClick={handleKakaoDirectShare}
              className="w-full py-2.5 px-4 rounded-2xl border-2 border-[#FEE500] bg-[#FEE500]/15 hover:bg-[#FEE500]/25 text-[#191919] dark:text-amber-300 font-extrabold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
            >
              <MessageSquare className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>💬 카카오톡으로 예약증 바로 쏘기 (비용 0원 무료)</span>
            </button>

            <p className="text-[11px] text-center text-zinc-500">
              * 평상시에는 3단계 스케줄러가 100% 무인 자동 발송하며, 위 버튼은 고객이 문자를 지웠을 때 사용하는 수동 기능입니다.
            </p>
          </div>

          {/* History Timeline */}
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block">
              이 예약의 발송 이력 ({reminders.length}건)
            </span>

            {reminders.length === 0 ? (
              <p className="text-xs text-zinc-400 py-2 text-center bg-zinc-50 dark:bg-zinc-800/40 rounded-xl">
                아직 발송된 리마인더가 없습니다.
              </p>
            ) : (
              <div className="space-y-1.5">
                {reminders.map((r) => {
                  const label =
                    r.type === "confirmed"
                      ? "1차 확정 알림"
                      : r.type === "d-1"
                        ? "2차 D-1 리마인더"
                        : "3차 당일 리마인더";

                  return (
                    <div
                      key={r.id}
                      className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <div className="min-w-0">
                          <span className="font-bold text-zinc-900 dark:text-white">
                            [{label}]
                          </span>
                          <span className="ml-1 text-zinc-500 truncate">
                            {r.customerName} ({r.channel === "kakao_alimtalk" ? "알림톡" : "문자"})
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] text-zinc-400 font-mono shrink-0">
                        {new Date(r.sentAt).toLocaleTimeString("ko-KR", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/70 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
