"use client";

import { Suspense, useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/StatusPill";
import { conversations as dummyConversations, conversationStages } from "@/lib/demo-data";
import { useAuth } from "@/lib/auth-store";
import {
  useShopProfile,
  getCustomerConversations,
  getCustomerBookings,
  saveCustomerConversation,
  updateCustomerConversationStatus,
  confirmReservationDeposit,
  deleteCustomerConversation,
  CONVERSATIONS_EVENT,
  type CustomerConversation,
  getShopBookingUrl,
} from "@/lib/shop-store";
import type { Reservation } from "@/lib/demo-data";
import {
  MessageSquare,
  Link as LinkIcon,
  Send,
  Phone,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  Copy,
  ExternalLink,
  User,
  Tag,
  Search,
  Trash2,
  X,
  AlertCircle,
  Bell,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { fetchConversationsFromSupabase, subscribeRealtimeConversations } from "@/lib/supabase-db";
import { ReminderModal } from "@/components/admin/ReminderModal";
import { SpecialRequestApprovalModal } from "@/components/admin/SpecialRequestApprovalModal";

function ConversationsContent() {
  const { user } = useAuth();
  const { shop } = useShopProfile(user?.uid);
  const isRegistered = !!shop.isRegistered;
  const searchParams = useSearchParams();
  const filterParam = searchParams.get("filter") as
    "all" | "owner-review" | "ai-coordinating" | "done" | null;
  const idParam = searchParams.get("id");

  const [statusFilter, setStatusFilter] = useState<
    "all" | "owner-review" | "ai-coordinating" | "done"
  >(filterParam || "all");
  const [customerConvs, setCustomerConvs] = useState<CustomerConversation[]>([]);
  const [activeId, setActiveId] = useState<string>(idParam || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [showDemoPreview, setShowDemoPreview] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [linkCopied, setLinkCopied] = useState(false);
  // [5단계] 노쇼 방지 알림톡 / 리마인더 모달
  const [selectedReminderReservation, setSelectedReminderReservation] = useState<Reservation | null>(null);
  // [7단계] 체크온 특이사항 분석 & 승인 파이프라인 모달
  const [selectedApprovalReservation, setSelectedApprovalReservation] = useState<Reservation | null>(null);

  useEffect(() => {
    if (filterParam) {
      setStatusFilter(filterParam);
    }
  }, [filterParam]);

  useEffect(() => {
    if (idParam) {
      setActiveId(idParam);
    }
  }, [idParam]);

  // Sync real customer conversations: 로컬스토리지 우선 로딩 + Supabase DB & Realtime 실시간 동기화
  useEffect(() => {
    const sync = () => {
      const list = getCustomerConversations(shop.slug);
      setCustomerConvs(list);
      if (list.length > 0) {
        setActiveId((prev) => idParam || prev || list[0].id);
      }
    };

    sync();
    window.addEventListener(CONVERSATIONS_EVENT, sync);
    window.addEventListener("storage", sync);

    // 1. Asynchronously fetch from Supabase cloud DB
    fetchConversationsFromSupabase(shop.slug).then((remoteConvs) => {
      if (remoteConvs && remoteConvs.length > 0) {
        setCustomerConvs((prev) => {
          const ids = new Set(prev.map((c) => c.id));
          const merged = [...prev];
          for (const c of remoteConvs) {
            if (!ids.has(c.id)) {
              merged.push(c);
              ids.add(c.id);
            }
          }
          return merged;
        });
      }
    });

    // 2. Realtime WebSocket listener
    const unsubscribeRealtime = subscribeRealtimeConversations({
      shopSlug: shop.slug,
      onUpsert: (conv) => {
        setCustomerConvs((prev) => {
          const index = prev.findIndex((c) => c.id === conv.id);
          if (index >= 0) {
            const next = [...prev];
            next[index] = conv;
            return next;
          }
          return [conv, ...prev];
        });
        if (conv.status === "owner-review") {
          toast.warning(`⚠️ [대표님 확인 필요] ${conv.customer} 님의 직접 문의 수신!`);
        } else {
          toast.info(`💬 고객 실시간 대화 수신: ${conv.customer} 님`);
        }
      },
      onDelete: (deletedId) => {
        setCustomerConvs((prev) => prev.filter((c) => c.id !== deletedId));
      },
    });

    return () => {
      window.removeEventListener(CONVERSATIONS_EVENT, sync);
      window.removeEventListener("storage", sync);
      unsubscribeRealtime();
    };
  }, [shop.slug]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(getShopBookingUrl(shop.slug));
    setLinkCopied(true);
    toast.success("예약 링크가 복사되었습니다!");
    setTimeout(() => setLinkCopied(false), 2000);
  };

  // Delete conversation handler
  const handleDeleteConversation = (id: string, name?: string) => {
    if (!id) return;
    const confirmed = window.confirm(
      `'${name || "고객"}' 님과의 대화 내역을 정말 삭제하시겠습니까?\n삭제된 대화는 복구할 수 없습니다.`,
    );
    if (!confirmed) return;

    deleteCustomerConversation(id);
    setCustomerConvs((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      const remaining = customerConvs.filter((c) => c.id !== id);
      setActiveId(remaining.length > 0 ? remaining[0].id : "");
    }
    toast.success("고객 대화가 삭제되었습니다.");
  };

  // Decide conversations list based on registered status and availability
  const hasRealConvs = isRegistered && customerConvs.length > 0;
  const isUsingReal = hasRealConvs && !showDemoPreview;

  // Status counts
  const allCount = isUsingReal ? customerConvs.length : dummyConversations.length;
  const ownerReviewCount = isUsingReal
    ? customerConvs.filter((c) => c.status === "owner-review").length
    : dummyConversations.filter((c) => c.status === "owner-review").length;
  const coordinatingCount = isUsingReal
    ? customerConvs.filter((c) => c.status === "ai-coordinating").length
    : dummyConversations.filter((c) => c.status === "ai-coordinating").length;
  const doneCount = isUsingReal
    ? customerConvs.filter((c) => c.status === "done").length
    : dummyConversations.filter((c) => c.status === "done" || c.status === "coordinated").length;

  // Search & Status filtering
  const filteredCustomerConvs = useMemo(() => {
    let list = customerConvs;
    if (statusFilter === "owner-review") {
      list = list.filter((c) => c.status === "owner-review");
    } else if (statusFilter === "ai-coordinating") {
      list = list.filter((c) => c.status === "ai-coordinating");
    } else if (statusFilter === "done") {
      list = list.filter((c) => c.status === "done");
    }

    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();
    const queryDigits = q.replace(/[^0-9]/g, "");

    return list.filter((c) => {
      const nameMatch = c.customer?.toLowerCase().includes(q);
      const phoneDigits = (c.customerPhone || "").replace(/[^0-9]/g, "");
      const phoneMatch = queryDigits ? phoneDigits.includes(queryDigits) : false;
      const lastMsgMatch = c.lastMessage?.toLowerCase().includes(q);
      const anyMsgMatch = c.messages?.some((m) => m.content?.toLowerCase().includes(q));
      const menuMatch = c.summary?.menuName?.toLowerCase().includes(q);
      return nameMatch || phoneMatch || lastMsgMatch || anyMsgMatch || menuMatch;
    });
  }, [customerConvs, statusFilter, searchQuery]);

  const filteredDummyConvs = useMemo(() => {
    let list = dummyConversations;
    if (statusFilter === "owner-review") {
      list = list.filter((c) => c.status === "owner-review");
    } else if (statusFilter === "ai-coordinating") {
      list = list.filter((c) => c.status === "ai-coordinating");
    } else if (statusFilter === "done") {
      list = list.filter((c) => c.status === "done" || c.status === "coordinated");
    }

    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();

    return list.filter((c) => {
      const nameMatch = c.customer?.toLowerCase().includes(q);
      const previewMatch = c.preview?.toLowerCase().includes(q);
      const anyMsgMatch = c.messages?.some((m) => m.text?.toLowerCase().includes(q));
      return nameMatch || previewMatch || anyMsgMatch;
    });
  }, [statusFilter, searchQuery]);

  // Selected conversation
  const activeCustom =
    customerConvs.find((c) => c.id === activeId) ?? filteredCustomerConvs[0] ?? customerConvs[0];
  const activeDummy =
    dummyConversations.find((c) => c.id === activeId) ??
    filteredDummyConvs[0] ??
    dummyConversations[0];

  // Send admin reply
  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !activeCustom) return;

    const newReply = {
      id: `admin-reply-${Date.now()}`,
      role: "assistant" as const,
      content: `[원장님 직접 답변] ${replyText.trim()}`,
      timestamp: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
    };

    const updated: CustomerConversation = {
      ...activeCustom,
      lastMessage: `[원장님 답변] ${replyText.trim()}`,
      timestamp: "방금 전",
      messages: [...activeCustom.messages, newReply],
    };

    saveCustomerConversation(updated);
    setReplyText("");
    toast.success("고객 대화창으로 원장님 답변이 전송되었습니다.");
  };

  const handleUpdateStatus = (id: string, status: "done" | "ai-coordinating" | "owner-review") => {
    const label =
      status === "done" ? "조율완료" : status === "ai-coordinating" ? "조율중" : "확인필요";
    updateCustomerConversationStatus(id, status, label);
    toast.success(`대화 상태가 '${label}'(으)로 변경되었습니다.`);
  };

  // [2단계] 고객 대화창에서 원장님 예약금 입금 확인 & 원클릭 최종 확정
  const handleConfirmDepositForConv = (c: CustomerConversation) => {
    let resId = c.reservationId;
    if (!resId) {
      const bookings = getCustomerBookings<Reservation>();
      const matched = bookings.find(
        (b) => b.conversationId === c.id || b.customer === c.customer,
      );
      resId = matched?.id;
    }

    if (resId) {
      const result = confirmReservationDeposit(resId);
      if (result.success) {
        toast.success(
          `🎉 ${c.customer} 고객님의 예약금이 확인되어 예약이 최종 확정되었습니다!`,
          {
            description: "고객 대화창에 확정 안내가 자동 전송되었습니다.",
          },
        );
        return;
      }
    }

    // fallback if no direct booking record found
    updateCustomerConversationStatus(c.id, "done", "예약확정");
    toast.success(`🎉 ${c.customer} 고객님의 예약이 최종 확정되었습니다!`);
  };

  // [5단계] 대화와 연결된 예약 객체 조회 헬퍼
  const getReservationForConv = (c: CustomerConversation): Reservation | null => {
    const bookings = getCustomerBookings<Reservation>();
    const matched = bookings.find(
      (b) => b.conversationId === c.id || b.customer === c.customer,
    );
    if (matched) return matched;
    if (c.summary) {
      return {
        id: c.reservationId || `conv-res-${c.id}`,
        customer: c.customer,
        customerPhone: c.customerPhone,
        date: c.summary.date || "오늘 (9월 30일)",
        time: c.summary.time || "14:00",
        price: c.summary.totalPrice || 60000,
        status: (c.status as any) || "confirmed",
        menu: c.summary.menuName || "기본 시술",
        depositAmount: c.depositAmount || "20,000",
        depositStatus: c.depositStatus || "paid",
        duration: c.summary.durationMinutes ? `${c.summary.durationMinutes}분` : "60분",
      };
    }
    return null;
  };

  // If registered and absolutely no conversations yet (Empty State)
  if (isRegistered && customerConvs.length === 0 && !showDemoPreview) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="border-b border-[#E5E7EB] dark:border-zinc-800 pb-5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-zinc-100">
            고객 대화
          </h1>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-zinc-400">
            고객 문의와 실시간 조건 조율 진행 상태를 확인합니다.
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 sm:p-14 text-center shadow-2xs space-y-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mx-auto shadow-2xs">
            <MessageSquare className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              아직 접수된 고객 대화가 없습니다
            </h3>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
              대표님의 고유 매장 링크(<strong>checkon.kr/{shop.slug}</strong>)를 고객에게 공유해
              보세요. 고객이 체크온 파트너와 나눈 1:1 일정 문의 및 시술 조율 내역이 이곳에
              실시간으로 표시됩니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
            >
              {linkCopied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{linkCopied ? "링크 복사 완료 ✓" : "내 예약 링크 복사하기"}</span>
            </button>

            <Link
              href={`/${shop.slug}`}
              target="_blank"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-emerald-500 px-4 py-2.5 text-xs font-semibold transition-all shadow-2xs"
            >
              <ExternalLink className="h-4 w-4" />
              <span>고객 예약 화면 테스트하기</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowDemoPreview(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300 px-3.5 py-2.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              <span>예시 대화 샘플 미리보기</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E5E7EB] dark:border-zinc-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-zinc-100">
              고객 대화
            </h1>
            {isUsingReal ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                실제 고객 실시간 연동 중 ({customerConvs.length}건)
              </span>
            ) : (
              <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-0.5 text-[0.6875rem] font-medium text-zinc-500 border border-zinc-200 dark:border-zinc-700">
                예시 대화 모드
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-zinc-400">
            고객 문의와 실시간 조건 조율 진행 상태를 확인하고 직접 답변할 수 있습니다.
          </p>
        </div>

        {isRegistered && (
          <div className="flex items-center gap-2">
            {showDemoPreview && customerConvs.length > 0 && (
              <button
                type="button"
                onClick={() => setShowDemoPreview(false)}
                className="text-xs font-bold text-emerald-600 hover:underline px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 cursor-pointer"
              >
                실제 고객 대화함으로 돌아가기 ({customerConvs.length}건)
              </button>
            )}
            <Link
              href={`/${shop.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:border-emerald-500 transition-colors shadow-2xs"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>고객 예약창 열기</span>
            </Link>
          </div>
        )}
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        {/* Left: Conversation List */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs flex flex-col">
          <div className="border-b border-[#E5E7EB] dark:border-zinc-800 px-5 py-3.5 bg-zinc-50/50 dark:bg-zinc-950/40 flex items-center justify-between">
            <span className="text-xs font-bold text-[#374151] dark:text-zinc-300">
              {isUsingReal ? `접수된 대화 (${customerConvs.length})` : "예시 대화 목록"}
            </span>
            <span className="text-[0.6875rem] text-emerald-600 dark:text-emerald-400 font-semibold">
              실시간 자동 동기화 ✓
            </span>
          </div>

          {/* Status Filter Tabs */}
          <div className="p-2 border-b border-[#E5E7EB] dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/30 flex items-center gap-1 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                statusFilter === "all"
                  ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              전체 ({allCount})
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("owner-review")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1 ${
                statusFilter === "owner-review"
                  ? "bg-amber-500 text-white shadow-2xs font-extrabold"
                  : ownerReviewCount > 0
                    ? "text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-950/50 hover:bg-amber-200/80"
                    : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <AlertCircle className="h-3 w-3" />
              <span>확인필요</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  statusFilter === "owner-review"
                    ? "bg-amber-600 text-white"
                    : "bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200"
                }`}
              >
                {ownerReviewCount}
              </span>
              {ownerReviewCount > 0 && statusFilter !== "owner-review" && (
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("ai-coordinating")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1 ${
                statusFilter === "ai-coordinating"
                  ? "bg-blue-600 text-white shadow-2xs font-extrabold"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <span>조율중</span>
              <span className="text-[10px] opacity-70">({coordinatingCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("done")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1 ${
                statusFilter === "done"
                  ? "bg-emerald-600 text-white shadow-2xs font-extrabold"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              <span>조율완료</span>
              <span className="text-[10px] opacity-70">({doneCount})</span>
            </button>
          </div>

          {/* Search Input Box */}
          <div className="p-3 border-b border-[#E5E7EB] dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-950/40">
            <div className="relative flex items-center">
              <Search className="absolute left-3 h-3.5 w-3.5 text-zinc-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="고객명, 연락처, 대화 내용 검색..."
                className="w-full h-9 pl-8.5 pr-8 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/80 text-xs text-foreground placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 p-0.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-400 hover:text-zinc-600 transition-colors cursor-pointer"
                  title="검색어 지우기"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            {searchQuery && (
              <div className="flex items-center justify-between text-[0.6875rem] text-zinc-500 pt-1.5 px-1">
                <span>
                  검색 결과:{" "}
                  <strong>
                    {(isUsingReal ? filteredCustomerConvs : filteredDummyConvs).length}건
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  초기화
                </button>
              </div>
            )}
          </div>

          <ul className="divide-y divide-[#F3F4F6] dark:divide-zinc-800 max-h-[600px] overflow-y-auto flex-1">
            {isUsingReal ? (
              filteredCustomerConvs.length === 0 ? (
                <li className="p-8 text-center text-xs text-zinc-400 space-y-2">
                  <Search className="h-6 w-6 mx-auto text-zinc-300 dark:text-zinc-600" />
                  <p className="font-semibold text-zinc-600 dark:text-zinc-300">
                    &apos;{searchQuery}&apos; 검색 결과가 없습니다
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
                  >
                    전체 대화 보기
                  </button>
                </li>
              ) : (
                filteredCustomerConvs.map((c) => (
                  <li key={c.id} className="group relative">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setActiveId(c.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setActiveId(c.id);
                        }
                      }}
                      className={`block w-full p-4 text-left transition-colors cursor-pointer select-none ${
                        c.id === (activeCustom?.id || activeId)
                          ? "bg-zinc-50 dark:bg-zinc-800/70 border-l-3 border-[#10B981]"
                          : "hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 text-emerald-600" />
                          {c.customer}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[0.6875rem] text-[#9CA3AF] dark:text-zinc-500 font-mono">
                            {c.timestamp}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteConversation(c.id, c.customer);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                            title="이 대화 삭제"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-1.5 truncate text-xs text-[#4B5563] dark:text-zinc-300 font-medium">
                        {c.lastMessage}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between">
                        <StatusPill status={c.status} />
                        {c.customerPhone && (
                          <span className="text-[0.625rem] text-zinc-400 font-mono">
                            {c.customerPhone}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                ))
              )
            ) : filteredDummyConvs.length === 0 ? (
              <li className="p-8 text-center text-xs text-zinc-400 space-y-2">
                <Search className="h-6 w-6 mx-auto text-zinc-300 dark:text-zinc-600" />
                <p className="font-semibold text-zinc-600 dark:text-zinc-300">
                  &apos;{searchQuery}&apos; 검색 결과가 없습니다
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
                >
                  전체 대화 보기
                </button>
              </li>
            ) : (
              filteredDummyConvs.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(c.id)}
                    className={`block w-full p-4 text-left transition-colors cursor-pointer ${
                      c.id === (activeDummy?.id || activeId)
                        ? "bg-zinc-50 dark:bg-zinc-800/70 border-l-3 border-[#10B981]"
                        : "hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-[#111111] dark:text-zinc-100">
                        {c.customer}
                      </span>
                      <span className="text-xs text-[#9CA3AF] dark:text-zinc-500 tabular-nums">
                        {c.updatedAt}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-xs text-[#4B5563] dark:text-zinc-400">
                      {c.preview}
                    </p>
                    <div className="mt-2.5">
                      <StatusPill status={c.status} />
                    </div>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>

        {/* Right: Chat View & Coordination Detail */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs flex flex-col justify-between min-h-[580px]">
          <div>
            {/* Header */}
            <div className="border-b border-[#E5E7EB] dark:border-zinc-800 px-5 py-4 sm:px-6 bg-zinc-50/40 dark:bg-zinc-950/40">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 font-bold text-sm shadow-2xs">
                    {(
                      (isUsingReal ? activeCustom?.customer : activeDummy?.customer) || "고객"
                    ).slice(0, 1)}
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-zinc-100 flex items-center gap-2">
                      <span>
                        {(isUsingReal ? activeCustom?.customer : activeDummy?.customer) || "고객"}
                      </span>
                      {isUsingReal && activeCustom?.customerPhone && (
                        <span className="text-xs font-mono font-medium text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                          {activeCustom.customerPhone}
                        </span>
                      )}
                    </h2>
                    <p className="text-[0.6875rem] text-zinc-400 mt-0.5">체크온 1:1 예약 채널</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <StatusPill
                    status={
                      isUsingReal ? activeCustom?.status || "ai-coordinating" : activeDummy?.status
                    }
                  />
                  {isUsingReal && activeCustom && (
                    <div className="flex items-center gap-1.5">
                      {/* [5단계] 노쇼 방지 알림톡 모달 버튼 */}
                      {activeCustom.summary && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = getReservationForConv(activeCustom);
                            if (res) setSelectedReminderReservation(res);
                          }}
                          className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 px-2.5 py-1 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
                          title="노쇼 방지 카카오 알림톡/문자 리마인더 발송"
                        >
                          <Bell className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                          <span>알림톡</span>
                        </button>
                      )}
                      {/* [7단계] 특이사항 분석 & 스마트 승인 버튼 */}
                      {activeCustom.status !== "done" && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = getReservationForConv(activeCustom);
                            if (res) setSelectedApprovalReservation(res);
                          }}
                          className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-2.5 py-1 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer"
                          title="체크온 특이사항 분석 & 소요 시간/요금 스마트 승인"
                        >
                          <Sparkles className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                          <span>특이사항 승인</span>
                        </button>
                      )}
                      {activeCustom.status !== "done" && (
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(activeCustom.id, "done")}
                          className="text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-2.5 py-1 rounded-lg hover:bg-emerald-100 cursor-pointer"
                        >
                          완료 처리 ✓
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteConversation(activeCustom.id, activeCustom.customer)
                        }
                        className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 px-2.5 py-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors cursor-pointer"
                        title="이 고객과의 대화 내역 영구 삭제"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>대화 삭제</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Real Summary Banner if available */}
              {isUsingReal && activeCustom?.summary && (
                <div className="mt-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/30 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between font-bold text-emerald-900 dark:text-emerald-300">
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                      예약 조율 조건 요약
                    </span>
                    {activeCustom.summary.totalPrice && (
                      <span className="font-mono text-emerald-700 dark:text-emerald-400">
                        {activeCustom.summary.totalPrice.toLocaleString()}원
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[0.6875rem] text-zinc-600 dark:text-zinc-300 pt-0.5">
                    {activeCustom.summary.menuName && (
                      <span>
                        • 시술: <strong>{activeCustom.summary.menuName}</strong>
                      </span>
                    )}
                    {activeCustom.summary.date && <span>• 일자: {activeCustom.summary.date}</span>}
                    {activeCustom.summary.time && <span>• 시간: {activeCustom.summary.time}</span>}
                    {activeCustom.summary.durationMinutes && (
                      <span>({activeCustom.summary.durationMinutes}분)</span>
                    )}
                    {activeCustom.depositStatus === "paid" ? (
                      <span className="text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-100 dark:bg-emerald-950/60 px-1.5 py-0.2 rounded">
                        ✓ 예약금 확인완료
                      </span>
                    ) : activeCustom.depositStatus === "waived" ? (
                      <span className="text-zinc-600 dark:text-zinc-400 bg-zinc-200 dark:bg-zinc-800 px-1.5 py-0.2 rounded">
                        예약금 면제
                      </span>
                    ) : (
                      <span className="text-amber-700 dark:text-amber-300 font-bold bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.2 rounded">
                        💰 예약금 입금대기 ({activeCustom.depositAmount || "20,000"}원)
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* [2단계] 원장님 예약금 입금 확인 & 원클릭 최종 확정 배너 */}
              {isUsingReal &&
                activeCustom &&
                (activeCustom.depositStatus === "pending" ||
                  activeCustom.status === "coordinated") &&
                activeCustom.status !== "done" && (
                  <div className="mx-5 sm:mx-6 mt-3.5 p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs animate-in fade-in">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white shadow-xs text-sm">
                        💰
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-xs font-bold text-amber-900 dark:text-amber-200">
                            예약금 입금 확인 대기 ({activeCustom.depositAmount || "20,000"}원)
                          </strong>
                          <span className="text-[10px] bg-amber-200/80 dark:bg-amber-900/80 text-amber-800 dark:text-amber-200 px-1.5 py-0.2 rounded font-bold">
                            입금 확인 필요
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                          계좌로 예약금이 입금되었는지 확인하신 후 아래 버튼을 누르면 즉시 예약이
                          최종 확정되고 고객에게 안내됩니다.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => handleConfirmDepositForConv(activeCustom)}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>💰 입금 확인 & 최종 확정</span>
                      </button>
                    </div>
                  </div>
                )}
              {/* Owner Review Alert Callout Banner */}
              {isUsingReal && activeCustom?.status === "owner-review" && (
                <div className="mx-5 sm:mx-6 mt-3.5 p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white shadow-xs">
                      <AlertCircle className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-xs font-bold text-amber-900 dark:text-amber-200">
                          ⚠️ 대표님 직접 확인 필요 건
                        </strong>
                        <span className="text-[10px] bg-amber-200/80 dark:bg-amber-900/80 text-amber-800 dark:text-amber-200 px-1.5 py-0.2 rounded font-bold">
                          답변 대기
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                        고객이 이벤트 또는 개인 문의사항을 남겨 원장님의 확인을 대기 중입니다. 아래
                        입력창에서 답변을 작성해 주세요.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        const res = getReservationForConv(activeCustom);
                        if (res) setSelectedApprovalReservation(res);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>⚡ 특이사항 요약 &amp; 스마트 승인</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(activeCustom.id, "done")}
                      className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-300 font-semibold text-xs transition-all cursor-pointer flex items-center gap-1"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>확인 완료</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Messages Stream */}
            <div className="space-y-3.5 p-5 sm:p-6 bg-zinc-50/20 dark:bg-zinc-950/20 max-h-[460px] overflow-y-auto">
              {isUsingReal
                ? (activeCustom?.messages || []).map((m, i) => {
                    const isAi = m.role === "assistant";
                    return (
                      <div
                        key={m.id || i}
                        className={isAi ? "flex justify-start" : "flex justify-end"}
                      >
                        {isAi ? (
                          <div className="max-w-[85%] rounded-2xl rounded-tl-xs border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-800/80 p-3.5 shadow-2xs">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-[0.625rem] font-bold tracking-wider text-[#10B981]">
                                CHECKON
                              </span>
                              <span className="text-[0.5625rem] text-zinc-400 font-mono">
                                {m.timestamp}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm leading-relaxed text-[#111111] dark:text-zinc-200 whitespace-pre-wrap">
                              {m.content}
                            </p>
                          </div>
                        ) : (
                          <div className="max-w-[85%] rounded-2xl rounded-tr-xs bg-[#111111] dark:bg-emerald-600 px-4 py-3 text-xs sm:text-sm leading-relaxed text-white shadow-2xs">
                            <div className="flex items-center justify-between gap-2 mb-0.5 text-zinc-300 dark:text-emerald-100 text-[0.5625rem]">
                              <span>고객</span>
                              <span>{m.timestamp}</span>
                            </div>
                            <p className="whitespace-pre-wrap">{m.content}</p>
                          </div>
                        )}
                      </div>
                    );
                  })
                : (activeDummy?.messages || []).map((m, i) => (
                    <div
                      key={i}
                      className={m.from === "ai" ? "flex justify-start" : "flex justify-end"}
                    >
                      {m.from === "ai" ? (
                        <div className="max-w-[85%] rounded-2xl rounded-tl-xs border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-800/80 p-3.5 shadow-2xs">
                          <p className="mb-1 text-[0.625rem] font-bold tracking-wider text-[#10B981]">
                            CHECKON
                          </p>
                          <p className="text-xs sm:text-sm leading-relaxed text-[#111111] dark:text-zinc-200">
                            {m.text}
                          </p>
                        </div>
                      ) : (
                        <div className="max-w-[85%] rounded-2xl rounded-tr-xs bg-[#111111] dark:bg-emerald-600 px-4 py-3 text-xs sm:text-sm leading-relaxed text-white shadow-2xs">
                          {m.text}
                        </div>
                      )}
                    </div>
                  ))}
            </div>
          </div>

          {/* Direct Reply Form (When using real conversations) */}
          {isUsingReal && activeCustom ? (
            <form
              onSubmit={handleSendReply}
              className="border-t border-[#E5E7EB] dark:border-zinc-800 p-3.5 sm:p-4 bg-white dark:bg-zinc-900 flex items-center gap-2"
            >
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="원장님 직접 답변을 입력하세요 (고객 대화창에 실시간 반영)..."
                className="flex-1 h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-xs text-foreground placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800"
              />
              <button
                type="submit"
                disabled={!replyText.trim()}
                className="h-10 px-4 rounded-xl bg-[#111111] dark:bg-emerald-500 text-white dark:text-zinc-950 text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:bg-black dark:hover:bg-emerald-400 cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
                <span>답변</span>
              </button>
            </form>
          ) : null}
        </div>
      </div>

      {/* [5단계] 노쇼 방지 알림톡 / 문자 리마인더 모달 */}
      <ReminderModal
        isOpen={!!selectedReminderReservation}
        onClose={() => setSelectedReminderReservation(null)}
        reservation={selectedReminderReservation}
      />

      {/* [7단계] 체크온 특이사항 분석 & 승인 파이프라인 모달 */}
      <SpecialRequestApprovalModal
        isOpen={!!selectedApprovalReservation}
        onClose={() => setSelectedApprovalReservation(null)}
        reservation={selectedApprovalReservation}
        onApproveSuccess={() => {
          // Sync conversations
          const list = getCustomerConversations(shop.slug);
          setCustomerConvs(list);
        }}
      />
    </div>
  );
}

export default function Conversations() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-zinc-400">고객 대화 목록을 불러오는 중...</div>
      }
    >
      <ConversationsContent />
    </Suspense>
  );
}
