"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-store";
import { useShopProfile, CUSTOMERS_EVENT } from "@/lib/shop-store";
import {
  Users,
  Search,
  Filter,
  User,
  UserCheck,
  UserX,
  ShieldAlert,
  Sparkles,
  Tag,
  Plus,
  Edit3,
  Clock,
  Phone,
  Calendar,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronRight,
  AlertTriangle,
  Flame,
  Check,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import {
  initialCustomers,
  getCustomerTierInfo,
  formatPrice,
  type Customer,
  type CustomerTier,
} from "@/lib/demo-data";
import {
  fetchCustomersFromSupabase,
  upsertCustomerToSupabase,
  subscribeRealtimeCustomers,
} from "@/lib/supabase-db";

export default function CustomersPage() {
  const { user } = useAuth();
  const { shop } = useShopProfile(user?.uid);
  const isRegistered = !!shop.isRegistered;

  const storageKey = user?.uid ? `checkon_customers_data_${user.uid}` : "checkon_customers_data";

  // 등록된 매장은 클린 모드(빈 배열로 시작), 미등록 둘러보기는 예시 고객 표시
  const [customers, setCustomers] = useState<Customer[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(storageKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // ignore
      }
    }
    return isRegistered ? [] : initialCustomers;
  });

  const [selectedId, setSelectedId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [tierFilter, setTierFilter] = useState<"all" | CustomerTier>("all");

  // State for in-line manager note editing
  const [editingNotes, setEditingNotes] = useState("");
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");

  // State for Blacklist Modal
  const [blacklistModalOpen, setBlacklistModalOpen] = useState(false);
  const [blacklistTarget, setBlacklistTarget] = useState<Customer | null>(null);
  const [blacklistReasonInput, setBlacklistReasonInput] = useState("");

  // State for Add New Customer Modal
  const [addCustomerModalOpen, setAddCustomerModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [newCustTier, setNewCustTier] = useState<CustomerTier>("new");
  const [newCustNotes, setNewCustNotes] = useState("");

  // Load from LocalStorage on mount & Fetch from Supabase + Subscribe Realtime
  useEffect(() => {
    const syncFromLocal = () => {
      try {
        const stored = localStorage.getItem(storageKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setCustomers(parsed);
            if (parsed.length > 0) {
              setSelectedId((prev) => prev || parsed[0].id);
            }
            return;
          }
        }
        if (isRegistered) {
          setCustomers([]);
        } else {
          setCustomers(initialCustomers);
          setSelectedId("c-1");
        }
      } catch {
        // ignore
      }
    };

    syncFromLocal();
    window.addEventListener(CUSTOMERS_EVENT, syncFromLocal);
    window.addEventListener("storage", syncFromLocal);

    // Fetch from Supabase
    fetchCustomersFromSupabase(shop?.slug).then((remoteCusts) => {
      if (remoteCusts.length > 0) {
        setCustomers((prev) => {
          const map = new Map<string, Customer>();
          prev.forEach((c) => map.set(c.id, c));
          remoteCusts.forEach((c) => map.set(c.id, c));
          const merged = Array.from(map.values());
          try {
            localStorage.setItem(storageKey, JSON.stringify(merged));
          } catch (_err) {
            // ignore
          }
          return merged;
        });
        setSelectedId((prev) => prev || remoteCusts[0].id);
      }
    });

    // Realtime changes from other clients/devices
    const unsubscribe = subscribeRealtimeCustomers({
      shopSlug: shop?.slug,
      onUpsert: (incomingCust) => {
        setCustomers((prev) => {
          const exists = prev.some((c) => c.id === incomingCust.id);
          const next = exists
            ? prev.map((c) => (c.id === incomingCust.id ? incomingCust : c))
            : [incomingCust, ...prev];
          try {
            localStorage.setItem(storageKey, JSON.stringify(next));
          } catch (_err) {
            // ignore
          }
          return next;
        });
        setSelectedId((prev) => prev || incomingCust.id);
        toast.info(
          `👤 고객 CRM 실시간 연동: ${incomingCust.name} 님 (${incomingCust.visitCount}회차)`,
        );
      },
      onDelete: (deletedId) => {
        setCustomers((prev) => {
          const next = prev.filter((c) => c.id !== deletedId);
          try {
            localStorage.setItem(storageKey, JSON.stringify(next));
          } catch (_err) {
            // ignore
          }
          return next;
        });
      },
    });

    return () => {
      window.removeEventListener(CUSTOMERS_EVENT, syncFromLocal);
      window.removeEventListener("storage", syncFromLocal);
      unsubscribe();
    };
  }, [storageKey, isRegistered, shop?.slug]);

  // Helper to persist customers
  const saveCustomers = (newCusts: Customer[], changedCust?: Customer) => {
    setCustomers(newCusts);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(storageKey, JSON.stringify(newCusts));
      } catch (err) {
        console.error("Failed to save customers to localStorage", err);
      }
    }
    if (changedCust) {
      upsertCustomerToSupabase(changedCust, shop?.slug || "momo-nail").catch(() => {});
    }
  };

  // Check URL query parameter (e.g. ?search=김○○) to auto-select customer from reservation links
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const query = params.get("search");
      if (query) {
        setSearchTerm(query);
        const match = customers.find((c) => c.name.includes(query) || query.includes(c.name));
        if (match) {
          setSelectedId(match.id);
        }
      }
    }
  }, [customers]);

  // Selected customer
  const selectedCustomer = useMemo(() => {
    return customers.find((c) => c.id === selectedId) || customers[0];
  }, [customers, selectedId]);

  // Synchronize editing note when selected customer changes
  useEffect(() => {
    if (selectedCustomer) {
      setEditingNotes(selectedCustomer.managerNotes || "");
      setIsEditingNotes(false);
      setNewTagInput("");
    }
  }, [selectedCustomer]);

  // Filtered customer list
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      // Tier filter
      if (tierFilter === "blacklisted" && !c.isBlacklisted) return false;
      if (tierFilter !== "all" && tierFilter !== "blacklisted" && c.tier !== tierFilter) {
        return false;
      }

      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchName = c.name.toLowerCase().includes(q);
        const matchPhone = c.phone.includes(q);
        const matchAiTags = c.aiTags.some((t) => t.toLowerCase().includes(q));
        const matchMgrTags = c.managerTags.some((t) => t.toLowerCase().includes(q));
        return matchName || matchPhone || matchAiTags || matchMgrTags;
      }

      return true;
    });
  }, [customers, tierFilter, searchTerm]);

  // Statistics counters
  const stats = useMemo(() => {
    const total = customers.length;
    const vip = customers.filter((c) => c.tier === "vip").length;
    const warning = customers.filter((c) => c.tier === "warning").length;
    const blacklisted = customers.filter((c) => c.isBlacklisted).length;
    const newCust = customers.filter((c) => c.tier === "new").length;
    return { total, vip, warning, blacklisted, newCust };
  }, [customers]);

  // Handle Save Manager Notes
  const handleSaveNotes = () => {
    if (!selectedCustomer) return;
    const updatedCustomer: Customer = {
      ...selectedCustomer,
      managerNotes: editingNotes.trim(),
    };
    const updated = customers.map((c) => (c.id === selectedCustomer.id ? updatedCustomer : c));
    saveCustomers(updated, updatedCustomer);
    setIsEditingNotes(false);
    toast.success(`${selectedCustomer.name} 고객님의 원장님 특징 메모가 저장되었습니다.`);
  };

  // Handle Add Manager Tag
  const handleAddTag = () => {
    if (!selectedCustomer || !newTagInput.trim()) return;
    const trimmed = newTagInput.trim().replace(/^#/, "");
    if (selectedCustomer.managerTags.includes(trimmed)) {
      toast.error("이미 존재하는 태그입니다.");
      return;
    }
    const updatedTags = [...selectedCustomer.managerTags, trimmed];
    const updatedCustomer: Customer = {
      ...selectedCustomer,
      managerTags: updatedTags,
    };
    const updated = customers.map((c) => (c.id === selectedCustomer.id ? updatedCustomer : c));
    saveCustomers(updated, updatedCustomer);
    setNewTagInput("");
    toast.success(`태그 [#${trimmed}]가 추가되었습니다.`);
  };

  // Handle Remove Manager Tag
  const handleRemoveTag = (tagToRemove: string) => {
    if (!selectedCustomer) return;
    const updatedTags = selectedCustomer.managerTags.filter((t) => t !== tagToRemove);
    const updatedCustomer: Customer = {
      ...selectedCustomer,
      managerTags: updatedTags,
    };
    const updated = customers.map((c) => (c.id === selectedCustomer.id ? updatedCustomer : c));
    saveCustomers(updated, updatedCustomer);
    toast.success(`태그 [#${tagToRemove}]가 삭제되었습니다.`);
  };

  // Open Blacklist Modal
  const handleOpenBlacklistModal = (cust: Customer) => {
    setBlacklistTarget(cust);
    setBlacklistReasonInput(
      cust.blacklistReason || "당일 직전 노쇼 및 반복된 예약 변경으로 인한 매장 운영 방해",
    );
    setBlacklistModalOpen(true);
  };

  // Confirm Blacklist Registration
  const handleConfirmBlacklist = () => {
    if (!blacklistTarget) return;
    const todayStr = "2026-10-21";
    const updatedCustomer: Customer = {
      ...blacklistTarget,
      isBlacklisted: true,
      tier: "blacklisted" as CustomerTier,
      blacklistReason: blacklistReasonInput.trim(),
      blacklistDate: todayStr,
    };
    const updated = customers.map((c) => (c.id === blacklistTarget.id ? updatedCustomer : c));
    saveCustomers(updated, updatedCustomer);
    setBlacklistModalOpen(false);
    toast.error(`${blacklistTarget.name} 고객님이 블랙리스트로 등록되었습니다.`, {
      description: "체크온 예약 접수 시 자동 반려되거나 원장님 확인 건으로 처리됩니다.",
    });
  };

  // Release from Blacklist
  const handleReleaseBlacklist = (cust: Customer) => {
    const updatedCustomer: Customer = {
      ...cust,
      isBlacklisted: false,
      tier: "regular" as CustomerTier,
      blacklistReason: undefined,
      blacklistDate: undefined,
    };
    const updated = customers.map((c) => (c.id === cust.id ? updatedCustomer : c));
    saveCustomers(updated, updatedCustomer);
    toast.success(`${cust.name} 고객님의 블랙리스트 등록이 해제되었습니다.`);
  };

  // Change Tier
  const handleChangeTier = (newTier: CustomerTier) => {
    if (!selectedCustomer) return;
    if (newTier === "blacklisted") {
      handleOpenBlacklistModal(selectedCustomer);
      return;
    }
    const updatedCustomer: Customer = {
      ...selectedCustomer,
      tier: newTier,
      isBlacklisted: false,
      blacklistReason: undefined,
    };
    const updated = customers.map((c) => (c.id === selectedCustomer.id ? updatedCustomer : c));
    saveCustomers(updated, updatedCustomer);
    toast.success(`회원 등급이 [${getCustomerTierInfo(newTier).label}]로 변경되었습니다.`);
  };

  // Add New Customer
  const handleAddNewCustomer = () => {
    if (!newCustName.trim() || !newCustPhone.trim()) {
      toast.error("고객 이름과 연락처를 입력해주세요.");
      return;
    }

    const newCustomerObj: Customer = {
      id: `c-${Date.now()}`,
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
      tier: newCustTier,
      avatarText: newCustName.trim().slice(0, 1),
      visitCount: 1,
      totalSpent: 0,
      lastVisitDate: "2026-10-21",
      aiSummary: "신규 등록된 고객입니다. 첫 시술 및 상담을 진행해 주세요.",
      aiTags: ["신규 등록", "첫 방문"],
      managerNotes: newCustNotes.trim() || "신규 고객 상담 진행 예정",
      managerTags: ["신규 고객"],
      isBlacklisted: newCustTier === "blacklisted",
      blacklistReason: newCustTier === "blacklisted" ? "관리자 직접 지정" : undefined,
      recentMenus: ["신규 상담"],
    };

    const updated = [newCustomerObj, ...customers];
    saveCustomers(updated, newCustomerObj);
    setSelectedId(newCustomerObj.id);
    setAddCustomerModalOpen(false);
    setNewCustName("");
    setNewCustPhone("");
    setNewCustNotes("");
    toast.success(`${newCustomerObj.name} 고객님이 신규 등록되었습니다.`);
  };

  // Reset to initial demo data
  const handleResetData = () => {
    saveCustomers(initialCustomers);
    setSelectedId("c-1");
    toast.info("회원 데이터가 초기 데모 상태로 초기화되었습니다.");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Header with Stats & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-zinc-100 flex items-center gap-2">
              <Users className="h-7 w-7 text-[#10B981]" />
              회원 관리
            </h1>
            <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-600/20">
              총 {customers.length}명
            </span>
          </div>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-zinc-400">
            고객별 자동 분석 특이사항과 원장님 전용 관리 노트를 확인하고, 고객 데이터를 안전하게
            관리하세요.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleResetData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-2xs cursor-pointer"
            title="데모 데이터 초기화"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            초기화
          </button>
          <button
            type="button"
            onClick={() => setAddCustomerModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white px-4 py-2 text-xs font-bold transition-all shadow-xs hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            신규 회원 등록
          </button>
        </div>
      </div>

      {/* 2. Top Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {/* Total Customers */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-zinc-500 text-xs font-medium">
            <span>전체 회원</span>
            <Users className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {stats.total}명
          </p>
          <p className="mt-1 text-[0.6875rem] text-zinc-500">신규 회원 {stats.newCust}명 포함</p>
        </div>

        {/* VIP Customers */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 text-xs font-medium">
            <span>단골 VIP</span>
            <UserCheck className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {stats.vip}명
          </p>
          <p className="mt-1 text-[0.6875rem] text-emerald-600 dark:text-emerald-400 font-medium">
            매출 기여도 최상위
          </p>
        </div>

        {/* Warning Customers */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 text-xs font-medium">
            <span>주의 필요</span>
            <AlertTriangle className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {stats.warning}명
          </p>
          <p className="mt-1 text-[0.6875rem] text-amber-600 dark:text-amber-400 font-medium">
            손톱 얇음 · 알러지 등
          </p>
        </div>

        {/* Blacklisted Customers */}
        <div
          onClick={() => setTierFilter("blacklisted")}
          className="rounded-2xl border border-rose-300 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 p-4 shadow-2xs cursor-pointer hover:border-rose-400 transition-colors"
        >
          <div className="flex items-center justify-between text-rose-600 dark:text-rose-400 text-xs font-bold">
            <span className="flex items-center gap-1">
              <ShieldAlert className="h-4 w-4" />
              블랙리스트 관리
            </span>
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-rose-700 dark:text-rose-300 tabular-nums">
            {stats.blacklisted}명
          </p>
          <p className="mt-1 text-[0.6875rem] text-rose-600 dark:text-rose-400 font-medium">
            노쇼 상습 · 자동 예약 차단
          </p>
        </div>
      </div>

      {/* 3. Search & Category Filter Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Category Pill Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTierFilter("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              tierFilter === "all"
                ? "bg-[#111111] dark:bg-white text-white dark:text-zinc-900 shadow-xs"
                : "border border-border bg-white dark:bg-zinc-800 text-body hover:bg-zinc-100 dark:hover:bg-zinc-700"
            }`}
          >
            전체 ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setTierFilter("vip")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              tierFilter === "vip"
                ? "bg-emerald-600 text-white shadow-xs"
                : "border border-border bg-white dark:bg-zinc-800 text-body hover:bg-zinc-100 dark:hover:bg-zinc-700"
            }`}
          >
            단골 VIP ({stats.vip})
          </button>
          <button
            type="button"
            onClick={() => setTierFilter("warning")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              tierFilter === "warning"
                ? "bg-amber-600 text-white shadow-xs"
                : "border border-border bg-white dark:bg-zinc-800 text-body hover:bg-zinc-100 dark:hover:bg-zinc-700"
            }`}
          >
            주의 고객 ({stats.warning})
          </button>
          <button
            type="button"
            onClick={() => setTierFilter("new")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              tierFilter === "new"
                ? "bg-indigo-600 text-white shadow-xs"
                : "border border-border bg-white dark:bg-zinc-800 text-body hover:bg-zinc-100 dark:hover:bg-zinc-700"
            }`}
          >
            신규 ({stats.newCust})
          </button>
          <button
            type="button"
            onClick={() => setTierFilter("blacklisted")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              tierFilter === "blacklisted"
                ? "bg-rose-600 text-white shadow-xs ring-2 ring-rose-400/40"
                : "border border-rose-300 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100"
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            🚨 블랙리스트 ({stats.blacklisted})
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="회원명, 연락처, 태그 검색"
            className="w-full rounded-xl border border-border bg-white dark:bg-zinc-800/80 pl-9 pr-3 py-1.5 text-xs text-foreground placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 shadow-2xs"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4. Main Split View or Empty State */}
      {customers.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-12 text-center shadow-2xs">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 mx-auto mb-4">
            <Users className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            아직 등록된 단골 고객이 없습니다
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto mt-2 leading-relaxed">
            고객이 대표님의 고유 예약 링크를 통해 처음 예약을 접수하면 방문 이력과 시술 이력 태그가
            담긴 고객 프로필이 자동 생성됩니다. 기존 단골 고객이 있으시다면 아래 버튼을 눌러 직접
            추가하실 수도 있습니다.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setAddCustomerModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-zinc-900 px-4 py-2.5 text-xs font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-all shadow-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>단골 고객 직접 등록하기</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Customer Cards List (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] overflow-hidden shadow-2xs flex flex-col">
            <div className="border-b border-[#E5E7EB] dark:border-zinc-800 p-3.5 bg-zinc-50/60 dark:bg-zinc-900/40 text-xs font-semibold text-zinc-500 flex items-center justify-between">
              <span>회원 목록 ({filteredCustomers.length}명)</span>
              <span className="text-[0.6875rem] text-zinc-400">클릭하여 특이사항 확인</span>
            </div>

            <div className="divide-y divide-[#F3F4F6] dark:divide-zinc-800 max-h-[640px] overflow-y-auto">
              {filteredCustomers.map((cust) => {
                const isSelected = selectedCustomer?.id === cust.id;
                const tierInfo = getCustomerTierInfo(cust.tier);

                return (
                  <div
                    key={cust.id}
                    onClick={() => setSelectedId(cust.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setSelectedId(cust.id);
                    }}
                    className={`p-3.5 transition-all cursor-pointer flex flex-col gap-2 select-none ${
                      isSelected
                        ? "bg-emerald-500/[0.06] dark:bg-emerald-500/[0.12] ring-2 ring-inset ring-[#10B981]"
                        : cust.isBlacklisted
                          ? "bg-rose-50/40 dark:bg-rose-950/20 hover:bg-rose-50/70"
                          : "hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white shadow-2xs ${
                            cust.isBlacklisted ? "bg-rose-600" : "bg-zinc-900 dark:bg-zinc-700"
                          }`}
                        >
                          {cust.avatarText}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-foreground">{cust.name}</span>
                            <span
                              className={`text-[0.625rem] font-semibold px-2 py-0.5 rounded-full border ${tierInfo.badgeClass}`}
                            >
                              {tierInfo.label}
                            </span>
                          </div>
                          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                            {cust.phone}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-xs font-bold text-foreground tabular-nums">
                          방문 {cust.visitCount}회
                        </p>
                        <p className="text-[0.6875rem] text-zinc-400 tabular-nums">
                          {formatPrice(cust.totalSpent)}
                        </p>
                      </div>
                    </div>

                    {/* Feature Tags Preview */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {cust.aiTags.slice(0, 3).map((t, idx) => (
                        <span
                          key={idx}
                          className={`text-[0.625rem] font-medium px-1.5 py-0.5 rounded ${
                            cust.isBlacklisted
                              ? "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold"
                              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                          }`}
                        >
                          #{t}
                        </span>
                      ))}
                      {cust.aiTags.length > 3 && (
                        <span className="text-[0.5625rem] text-zinc-400">
                          +{cust.aiTags.length - 3}
                        </span>
                      )}
                    </div>

                    {/* Blacklist Warning Snippet if applicable */}
                    {cust.isBlacklisted && cust.blacklistReason && (
                      <div className="text-[0.6875rem] font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1 bg-rose-100/70 dark:bg-rose-950/60 p-1.5 rounded-lg border border-rose-200 dark:border-rose-900">
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span className="truncate">사유: {cust.blacklistReason}</span>
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredCustomers.length === 0 && (
                <div className="py-16 text-center text-xs text-zinc-400 space-y-1">
                  <Users className="h-8 w-8 mx-auto text-zinc-300 dark:text-zinc-600 mb-2" />
                  <p className="font-semibold text-foreground">조건에 맞는 회원이 없습니다.</p>
                  <p>검색어를 변경하거나 필터를 초기화해 보세요.</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Customer Comprehensive Profile & Note Inspector (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {selectedCustomer ? (
              <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 shadow-2xs space-y-6">
                {/* Profile Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E5E7EB] dark:border-zinc-800 pb-5">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl text-base font-bold text-white shadow-md ${
                        selectedCustomer.isBlacklisted
                          ? "bg-rose-600"
                          : "bg-zinc-900 dark:bg-zinc-700"
                      }`}
                    >
                      {selectedCustomer.avatarText}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-bold text-foreground">
                          {selectedCustomer.name}
                        </h2>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                            getCustomerTierInfo(selectedCustomer.tier).badgeClass
                          }`}
                        >
                          {getCustomerTierInfo(selectedCustomer.tier).label}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5 flex items-center gap-2">
                        <span>{selectedCustomer.phone}</span>
                        <span>·</span>
                        <span>최근 방문: {selectedCustomer.lastVisitDate}</span>
                      </p>
                    </div>
                  </div>

                  {/* Tier Selection & Blacklist Toggle Button */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      aria-label="회원 등급 변경"
                      value={selectedCustomer.tier}
                      onChange={(e) => handleChangeTier(e.target.value as CustomerTier)}
                      className="rounded-xl border border-border bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-foreground hover:border-zinc-400 cursor-pointer shadow-2xs"
                    >
                      <option value="vip">단골 VIP</option>
                      <option value="regular">일반 회원</option>
                      <option value="new">신규 고객</option>
                      <option value="warning">주의 고객</option>
                      <option value="blacklisted">🚨 블랙리스트 등록</option>
                    </select>

                    {selectedCustomer.isBlacklisted ? (
                      <button
                        type="button"
                        onClick={() => handleReleaseBlacklist(selectedCustomer)}
                        className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-3 py-1.5 text-xs font-bold hover:bg-black transition-all shadow-xs cursor-pointer"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        블랙리스트 해제
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenBlacklistModal(selectedCustomer)}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 px-3 py-1.5 text-xs font-bold hover:bg-rose-100 transition-all cursor-pointer shadow-2xs"
                      >
                        <UserX className="h-3.5 w-3.5" />
                        블랙리스트 등록
                      </button>
                    )}
                  </div>
                </div>

                {/* Blacklist Alert Banner if applicable */}
                {selectedCustomer.isBlacklisted && (
                  <div className="rounded-xl border border-rose-300 dark:border-rose-900 bg-rose-50/80 dark:bg-rose-950/50 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
                        <ShieldAlert className="h-4 w-4 text-rose-600" />
                        블랙리스트 지정 회원입니다
                      </span>
                      <span className="text-[0.6875rem] font-semibold text-rose-600 dark:text-rose-400">
                        지정일: {selectedCustomer.blacklistDate}
                      </span>
                    </div>
                    <p className="text-xs text-rose-700 dark:text-rose-300 font-medium">
                      <strong>사유:</strong> {selectedCustomer.blacklistReason || "사유 미입력"}
                    </p>
                    <p className="text-[0.6875rem] text-rose-600 dark:text-rose-400 bg-white/70 dark:bg-black/30 p-2 rounded-lg border border-rose-200/80 dark:border-rose-900/60">
                      💡 체크온이 해당 고객의 예약 문의 접수 시 일정을 자동 반려하거나 원장님 확인
                      보류로 전환합니다.
                    </p>
                  </div>
                )}

                {/* Quick Info Grid */}
                <div className="grid grid-cols-3 gap-3 rounded-xl bg-zinc-50/70 dark:bg-zinc-900/50 p-3.5 border border-zinc-200/60 dark:border-zinc-800 text-center">
                  <div>
                    <span className="text-[0.6875rem] text-zinc-500">누적 방문</span>
                    <p className="text-sm font-bold text-foreground tabular-nums">
                      {selectedCustomer.visitCount}회
                    </p>
                  </div>
                  <div>
                    <span className="text-[0.6875rem] text-zinc-500">누적 결제액</span>
                    <p className="text-sm font-bold text-foreground tabular-nums">
                      {formatPrice(selectedCustomer.totalSpent)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[0.6875rem] text-zinc-500">주요 시술</span>
                    <p className="text-xs font-semibold text-foreground truncate px-1">
                      {selectedCustomer.recentMenus.join(", ")}
                    </p>
                  </div>
                </div>

                {/* 5-1. Customer Analysis & Special Notes */}
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-[#10B981]" />
                      체크온 고객 특이사항 요약 (자동 추출)
                    </span>
                    <span className="text-[0.625rem] text-emerald-600 font-semibold bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-full">
                      대화·예약 이력 기반
                    </span>
                  </div>

                  <p className="text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed bg-white/80 dark:bg-zinc-900/80 p-3 rounded-lg border border-emerald-100 dark:border-emerald-900/40">
                    {selectedCustomer.aiSummary}
                  </p>

                  {/* Extracted Tags */}
                  <div>
                    <span className="text-[0.6875rem] font-semibold text-zinc-500 mb-1.5 block">
                      주요 특징 키워드 태그:
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {selectedCustomer.aiTags.slice(0, 3).map((tag, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-zinc-800 border border-emerald-200/70 dark:border-emerald-800/60 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 shadow-2xs"
                        >
                          <Tag className="h-3 w-3 text-emerald-500" />#{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 5-2. Manager Written Characteristics & Notes (원장님 관리자 수기 작성 메모) */}
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Edit3 className="h-4 w-4 text-[#10B981]" />
                      원장님 전용 특징 메모 (수기 관리)
                    </span>
                    {!isEditingNotes && (
                      <button
                        type="button"
                        onClick={() => setIsEditingNotes(true)}
                        className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" />
                        메모 편집
                      </button>
                    )}
                  </div>

                  {isEditingNotes ? (
                    <div className="space-y-2">
                      <textarea
                        value={editingNotes}
                        onChange={(e) => setEditingNotes(e.target.value)}
                        placeholder="고객의 성향, 선호 음료, 시술 스타일, 주의점 등을 자유롭게 작성하세요."
                        rows={3}
                        className="w-full rounded-xl border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 p-3 text-xs text-foreground placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 shadow-2xs"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNotes(selectedCustomer.managerNotes || "");
                            setIsEditingNotes(false);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-border bg-white dark:bg-zinc-800 text-xs font-medium text-body hover:bg-zinc-100 cursor-pointer"
                        >
                          취소
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveNotes}
                          className="px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                          메모 저장
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-white dark:bg-zinc-900 p-3.5 border border-zinc-200/80 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed min-h-[60px]">
                      {selectedCustomer.managerNotes ? (
                        selectedCustomer.managerNotes
                      ) : (
                        <span className="text-zinc-400 italic">
                          아직 등록된 원장님 관리 메모가 없습니다. [메모 편집]을 눌러 기록해 보세요.
                        </span>
                      )}
                    </div>
                  )}

                  {/* Manager Custom Tags */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[0.6875rem] font-semibold text-zinc-500 block">
                      원장님 직접 등록 태그:
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {selectedCustomer.managerTags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-2 py-0.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                        >
                          #{tag}
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            className="hover:text-rose-500 text-zinc-400 cursor-pointer ml-0.5"
                            title="태그 삭제"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}

                      {/* Add Tag Input */}
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="text"
                          value={newTagInput}
                          onChange={(e) => setNewTagInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddTag();
                            }
                          }}
                          placeholder="+ 태그 입력 후 엔터"
                          className="h-6 w-28 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-[0.6875rem] text-foreground placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                        {newTagInput && (
                          <button
                            type="button"
                            onClick={handleAddTag}
                            className="h-6 px-1.5 rounded-md bg-zinc-800 text-white text-[0.625rem] font-bold cursor-pointer"
                          >
                            추가
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="pt-2 flex items-center justify-between text-xs text-zinc-400 border-t border-[#E5E7EB] dark:border-zinc-800">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    모든 변경사항은 실시간으로 안전하게 동기화됩니다.
                  </span>
                  <Link
                    href="/admin/reservations"
                    className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    예약 캘린더에서 조회 <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-white dark:bg-[#121215] p-16 text-center text-zinc-400">
                좌측 목록에서 회원을 선택해주세요.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Blacklist Registration Modal */}
      {blacklistModalOpen && blacklistTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl border border-rose-300 dark:border-rose-900 bg-white dark:bg-[#121215] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-base">
                <ShieldAlert className="h-5 w-5" />
                <span>블랙리스트 등록</span>
              </div>
              <button
                type="button"
                onClick={() => setBlacklistModalOpen(false)}
                className="text-zinc-400 hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-foreground">
                <strong className="text-base text-rose-600 font-bold">
                  {blacklistTarget.name}
                </strong>{" "}
                ({blacklistTarget.phone}) 고객님을 블랙리스트로 등록하시겠습니까?
              </p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                블랙리스트로 지정된 회원은 향후 체크온이 예약 접수 시 자동으로 거절하거나 원장님
                확인 보류로 전환됩니다.
              </p>
            </div>

            {/* Reason Presets */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-foreground block">
                블랙리스트 등록 사유:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "당일 직전 노쇼 2회 이상",
                  "상습적 시간 변경 및 무단 취소",
                  "예약금 규정 불응 및 폭언",
                  "매장 영업 방해 컴플레인",
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setBlacklistReasonInput(preset)}
                    className="text-[0.6875rem] font-medium px-2 py-1 rounded-lg border border-border bg-zinc-50 dark:bg-zinc-800 text-body hover:bg-zinc-100 cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                value={blacklistReasonInput}
                onChange={(e) => setBlacklistReasonInput(e.target.value)}
                placeholder="상세 사유를 입력해 주세요."
                rows={3}
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-rose-500 shadow-2xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setBlacklistModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-border bg-white dark:bg-zinc-800 text-xs font-semibold text-body hover:bg-zinc-100 cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmBlacklist}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                블랙리스트로 확정
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Add New Customer Modal */}
      {addCustomerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl border border-border bg-white dark:bg-[#121215] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 text-foreground font-bold text-base">
                <Plus className="h-5 w-5 text-[#10B981]" />
                <span>신규 회원 등록</span>
              </div>
              <button
                type="button"
                onClick={() => setAddCustomerModalOpen(false)}
                className="text-zinc-400 hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-foreground block mb-1">고객명 *</label>
                <input
                  type="text"
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="예: 송○○ 또는 송지민"
                  className="w-full rounded-xl border border-border bg-white dark:bg-zinc-900 p-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="font-bold text-foreground block mb-1">연락처 *</label>
                <input
                  type="text"
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="예: 010-1234-5678"
                  className="w-full rounded-xl border border-border bg-white dark:bg-zinc-900 p-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="font-bold text-foreground block mb-1">회원 등급</label>
                <select
                  value={newCustTier}
                  onChange={(e) => setNewCustTier(e.target.value as CustomerTier)}
                  className="w-full rounded-xl border border-border bg-white dark:bg-zinc-900 p-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="new">신규 고객</option>
                  <option value="regular">일반 회원</option>
                  <option value="vip">단골 VIP</option>
                  <option value="warning">주의 필요</option>
                  <option value="blacklisted">🚨 블랙리스트</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-foreground block mb-1">
                  초기 원장님 특징 메모
                </label>
                <textarea
                  value={newCustNotes}
                  onChange={(e) => setNewCustNotes(e.target.value)}
                  placeholder="신규 고객의 특징, 유입 경로, 요청사항 등을 작성하세요."
                  rows={2}
                  className="w-full rounded-xl border border-border bg-white dark:bg-zinc-900 p-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setAddCustomerModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-border bg-white dark:bg-zinc-800 text-xs font-semibold text-body hover:bg-zinc-100 cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleAddNewCustomer}
                className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                등록 완료
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
