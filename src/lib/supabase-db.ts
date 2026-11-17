/* eslint-disable @typescript-eslint/no-explicit-any */
import { supabase, isSupabaseConfigured } from "./supabase";
import type { ShopProfile, CustomerConversation } from "./shop-store";
import type { Reservation, ReservationStatus, Customer, CustomerTier } from "./demo-data";

let realtimeChannelCounter = 0;
function getUniqueChannelName(prefix: string, shopSlug?: string): string {
  realtimeChannelCounter += 1;
  const rand = Math.random().toString(36).substring(2, 8);
  return `${prefix}-${shopSlug || "all"}-${Date.now()}-${realtimeChannelCounter}-${rand}`;
}

/**
 * -----------------------------------------------------------------------------
 * 1. SHOPS DATABASE OPS
 * -----------------------------------------------------------------------------
 */

export function mapRowToShopProfile(row: Record<string, unknown>): ShopProfile {
  return {
    id: String(row["id"] || "shop-default"),
    name: String(row["name"] || "모모네일 신사본점"),
    slug: String(row["slug"] || "momo-nail"),
    category: String(row["category"] || "네일아트"),
    phone: String(row["phone"] || ""),
    address: String(row["address"] || ""),
    hours: String(row["hours"] || "10:00 ~ 20:00"),
    openTime: (row["open_time"] as string) || "10:00",
    closeTime: (row["close_time"] as string) || "20:00",
    breakTime: (row["break_time"] as string) || "13:00 ~ 14:00",
    breakTimeEnabled: row["break_time_enabled"] !== false,
    breakTimeStart: (row["break_time_start"] as string) || "13:00",
    breakTimeEnd: (row["break_time_end"] as string) || "14:00",
    slotIntervalMinutes: Number(row["slot_interval_minutes"]) || 30,
    bufferTimeEnabled: row["buffer_time_enabled"] !== false,
    bufferTimeMinutes: Number(row["buffer_time_minutes"]) || 15,
    leadTimeEnabled: Boolean(row["lead_time_enabled"]),
    leadTimeHours: Number(row["lead_time_hours"]) || 1,
    closedDays: Array.isArray(row["closed_days"]) ? (row["closed_days"] as string[]) : ["일"],
    bio: String(row["bio"] || ""),
    imageUrl: (row["image_url"] as string) || undefined,
    instagram: (row["instagram"] as string) || undefined,
    menuItems: Array.isArray(row["menu_items"]) ? (row["menu_items"] as any) : [],
    isRegistered: Boolean(row["is_registered"]),
    hasEvent: Boolean(row["has_event"]),
    eventTitle: (row["event_title"] as string) || undefined,
    eventDescription: (row["event_description"] as string) || undefined,
    eventBadge: (row["event_badge"] as string) || undefined,
    depositSettings: (row["deposit_settings"] as any) || undefined,
    updatedAt: (row["updated_at"] as string) || new Date().toISOString(),
  };
}

export async function fetchShopBySlugFromSupabase(slug: string): Promise<ShopProfile | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const client = supabase as any;
    const { data, error } = await client.from("shops").select("*").eq("slug", slug).maybeSingle();

    if (error) {
      console.warn("Supabase fetchShopBySlug notice:", error.message);
      return null;
    }
    return data ? mapRowToShopProfile(data as Record<string, unknown>) : null;
  } catch (err) {
    console.warn("Failed to fetch shop by slug from Supabase:", err);
    return null;
  }
}

export async function fetchShopByOwnerFromSupabase(ownerUid: string): Promise<ShopProfile | null> {
  if (!isSupabaseConfigured || !ownerUid) return null;
  try {
    const client = supabase as any;
    const { data, error } = await client
      .from("shops")
      .select("*")
      .eq("owner_uid", ownerUid)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.warn("Supabase fetchShopByOwner notice:", error.message);
      return null;
    }
    return data ? mapRowToShopProfile(data as Record<string, unknown>) : null;
  } catch (err) {
    console.warn("Failed to fetch shop by owner from Supabase:", err);
    return null;
  }
}

export async function upsertShopToSupabase(shop: ShopProfile, ownerUid?: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const payload = {
      id: shop.id || `shop-${Date.now()}`,
      owner_uid: ownerUid || null,
      name: shop.name,
      slug: shop.slug,
      category: shop.category,
      phone: shop.phone,
      address: shop.address,
      hours: shop.hours,
      open_time: shop.openTime || "10:00",
      close_time: shop.closeTime || "20:00",
      break_time: shop.breakTime || "13:00 ~ 14:00",
      break_time_enabled: shop.breakTimeEnabled !== false,
      break_time_start: shop.breakTimeStart || "13:00",
      break_time_end: shop.breakTimeEnd || "14:00",
      slot_interval_minutes: shop.slotIntervalMinutes || 30,
      buffer_time_enabled: shop.bufferTimeEnabled !== false,
      buffer_time_minutes: shop.bufferTimeMinutes || 15,
      lead_time_enabled: Boolean(shop.leadTimeEnabled),
      lead_time_hours: shop.leadTimeHours || 1,
      closed_days: shop.closedDays || ["일"],
      bio: shop.bio || "",
      image_url: shop.imageUrl || null,
      instagram: shop.instagram || null,
      menu_items: shop.menuItems || [],
      is_registered: shop.isRegistered ?? true,
      has_event: Boolean(shop.hasEvent),
      event_title: shop.eventTitle || null,
      event_description: shop.eventDescription || null,
      event_badge: shop.eventBadge || null,
      deposit_settings: shop.depositSettings || null,
      updated_at: new Date().toISOString(),
    };

    const client = supabase as any;
    const { error } = await client.from("shops").upsert(payload, { onConflict: "slug" });
    if (error) {
      console.warn("Supabase upsertShop notice:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Failed to upsert shop to Supabase:", err);
    return false;
  }
}

/**
 * -----------------------------------------------------------------------------
 * 2. RESERVATIONS DATABASE OPS & REALTIME
 * -----------------------------------------------------------------------------
 */

export function mapRowToReservation(row: Record<string, unknown>): Reservation {
  const tags = Array.isArray(row["tags"]) ? (row["tags"] as string[]) : [];
  const note = row["note"] ? String(row["note"]) : "";
  const summary = row["summary"] ? String(row["summary"]) : "";

  // Extract customer tier from tags, note, or summary
  let customerTier: CustomerTier = "new";
  if (tags.some((t) => t.includes("VIP")) || note.includes("VIP") || summary.includes("VIP")) {
    customerTier = "vip";
  } else if (
    tags.some((t) => t.includes("단골") || t.includes("regular")) ||
    note.includes("단골") ||
    summary.includes("단골")
  ) {
    customerTier = "regular";
  } else if (tags.some((t) => t.includes("주의")) || note.includes("주의")) {
    customerTier = "warning";
  } else if (tags.some((t) => t.includes("블랙리스트")) || note.includes("블랙리스트")) {
    customerTier = "blacklisted";
  } else {
    customerTier = "new";
  }

  // Extract visit count if available (e.g. "방문2회차", "방문 1회차")
  let customerVisitCount = 1;
  const visitMatch = (tags.join(" ") + " " + note + " " + summary).match(/방문\s*(\d+)회/);
  if (visitMatch && visitMatch[1]) {
    customerVisitCount = Number(visitMatch[1]);
  }

  return {
    id: String(row["id"]),
    time: String(row["time"]),
    date: String(row["date"]),
    isoDate: row["iso_date"] ? String(row["iso_date"]) : undefined,
    customer: String(row["customer"]),
    customerPhone: row["customer_phone"] ? String(row["customer_phone"]) : undefined,
    customerTier,
    customerVisitCount,
    menu: String(row["menu"]),
    price: Number(row["price"]) || 0,
    status: (row["status"] as ReservationStatus) || "owner-review",
    summary: row["summary"] ? String(row["summary"]) : undefined,
    duration: row["duration"] ? String(row["duration"]) : undefined,
    soakOff: row["soak_off"] ? String(row["soak_off"]) : undefined,
    note: row["note"] ? String(row["note"]) : undefined,
    tags,
    shopSlug: row["shop_slug"] ? String(row["shop_slug"]) : undefined,
  };
}

export async function fetchReservationsFromSupabase(shopSlug?: string): Promise<Reservation[]> {
  if (!isSupabaseConfigured) return [];
  try {
    let q = supabase.from("reservations").select("*").order("created_at", { ascending: false });

    if (shopSlug) {
      q = q.eq("shop_slug", shopSlug);
    }

    const { data, error } = await q;
    if (error) {
      console.warn("Supabase fetchReservations notice:", error.message);
      return [];
    }
    return (data || []).map((row) => mapRowToReservation(row as Record<string, unknown>));
  } catch (err) {
    console.warn("Failed to fetch reservations from Supabase:", err);
    return [];
  }
}

export async function insertReservationToSupabase(
  res: Reservation,
  shopSlug: string = "momo-nail",
): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const payload = {
      id: res.id,
      shop_slug: shopSlug,
      customer: res.customer,
      customer_phone: (res as any).customerPhone || (res as any).phone || null,
      date: res.date,
      time: res.time,
      iso_date: res.isoDate || null,
      duration: res.duration || "60분",
      menu: res.menu,
      price: res.price,
      status: res.status,
      summary: res.summary || null,
      soak_off: res.soakOff || null,
      note: res.note || null,
      tags: res.tags || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const client = supabase as any;
    const { error } = await client.from("reservations").upsert(payload, { onConflict: "id" });
    if (error) {
      console.warn("Supabase insertReservation notice:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Failed to insert reservation to Supabase:", err);
    return false;
  }
}

export async function updateReservationInSupabase(res: Reservation): Promise<boolean> {
  if (!isSupabaseConfigured || !res?.id) return false;
  try {
    const payload = {
      status: res.status,
      note: res.note || null,
      price: res.price,
      time: res.time,
      date: res.date,
      summary: res.summary || null,
      tags: res.tags || [],
      updated_at: new Date().toISOString(),
    };

    const client = supabase as any;
    const { error } = await client.from("reservations").update(payload).eq("id", res.id);

    if (error) {
      console.warn("Supabase updateReservation notice:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Failed to update reservation in Supabase:", err);
    return false;
  }
}

/**
 * 매장 슬러그 일치 여부 판별 (원장님 고유 등록 슬러그 및 데모 슬러그 momo-nail 상호 호환)
 */
export function isSlugMatch(targetSlug?: string, rowSlug?: string): boolean {
  if (!targetSlug || !rowSlug) return true;
  if (rowSlug === targetSlug) return true;
  // 데모/체험 호환: 등록된 매장이 있더라도 데모 페이지(momo-nail) 예약 접수 허용
  if (rowSlug === "momo-nail" || targetSlug === "momo-nail") return true;
  return false;
}

/**
 * 실시간 예약 변경 구독 (PostgreSQL WebSocket)
 */
export function subscribeRealtimeReservations(params: {
  shopSlug?: string;
  onInsert?: (res: Reservation) => void;
  onUpdate?: (res: Reservation) => void;
  onDelete?: (id: string) => void;
}): () => void {
  if (!isSupabaseConfigured) return () => {};

  try {
    const channelName = getUniqueChannelName("realtime-reservations", params.shopSlug);
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "reservations",
        },
        (payload) => {
          try {
            const row = (payload.new || payload.old) as Record<string, unknown> | undefined;
            const rowSlug = row ? String(row["shop_slug"] || "") : "";
            if (!isSlugMatch(params.shopSlug, rowSlug)) return;

            if (payload.eventType === "INSERT" && params.onInsert && payload.new) {
              params.onInsert(mapRowToReservation(payload.new as Record<string, unknown>));
            } else if (payload.eventType === "UPDATE" && params.onUpdate && payload.new) {
              params.onUpdate(mapRowToReservation(payload.new as Record<string, unknown>));
            } else if (payload.eventType === "DELETE" && params.onDelete) {
              const old = payload.old as { id?: string };
              if (old?.id) params.onDelete(old.id);
            }
          } catch (err) {
            console.warn("[Realtime Reservation] Payload handling notice:", err);
          }
        },
      )
      .subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch {
        /* ignore channel unsubscribe error */
      }
    };
  } catch (err) {
    console.warn("[Realtime Reservation] Channel initialization notice:", err);
    return () => {};
  }
}

/**
 * -----------------------------------------------------------------------------
 * 3. CONVERSATIONS DATABASE OPS & REALTIME
 * -----------------------------------------------------------------------------
 */

export function mapRowToConversation(row: Record<string, unknown>): CustomerConversation {
  const status =
    (row["status"] as "done" | "ai-coordinating" | "owner-review") || "ai-coordinating";
  const defaultLabel =
    status === "done" ? "조율완료" : status === "owner-review" ? "확인필요" : "조율중";

  return {
    id: String(row["id"]),
    customer: String(row["customer"]),
    customerPhone: row["customer_phone"] ? String(row["customer_phone"]) : undefined,
    shopSlug: String(row["shop_slug"] || "momo-nail"),
    lastMessage: String(row["last_message"] || ""),
    timestamp: String(row["timestamp"] || ""),
    date: String(row["date"] || ""),
    status,
    statusLabel: String(row["status_label"] || defaultLabel),
    summary: (row["summary"] as any) || undefined,
    messages: Array.isArray(row["messages"]) ? (row["messages"] as any) : [],
  };
}

export async function fetchConversationsFromSupabase(
  shopSlug?: string,
): Promise<CustomerConversation[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const client = supabase as any;
    let q = client.from("conversations").select("*").order("updated_at", { ascending: false });

    if (shopSlug) {
      q = q.eq("shop_slug", shopSlug);
    }

    const { data, error } = await q;
    if (error) {
      console.warn("Supabase fetchConversations notice:", error.message);
      return [];
    }
    return (data || []).map((row: any) => mapRowToConversation(row as Record<string, unknown>));
  } catch (err) {
    console.warn("Failed to fetch conversations from Supabase:", err);
    return [];
  }
}

export async function upsertConversationToSupabase(conv: CustomerConversation): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const payload = {
      id: conv.id,
      shop_slug: conv.shopSlug || "momo-nail",
      customer: conv.customer,
      customer_phone: conv.customerPhone || null,
      last_message: conv.lastMessage,
      timestamp: conv.timestamp,
      date: conv.date,
      status: conv.status,
      status_label: conv.statusLabel || null,
      summary: conv.summary || null,
      messages: conv.messages || [],
      updated_at: new Date().toISOString(),
    };

    const client = supabase as any;
    const { error } = await client.from("conversations").upsert(payload, { onConflict: "id" });
    if (error) {
      console.warn("Supabase upsertConversation notice:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Failed to upsert conversation to Supabase:", err);
    return false;
  }
}

export async function deleteConversationFromSupabase(id: string): Promise<boolean> {
  if (!isSupabaseConfigured || !id) return false;
  try {
    const client = supabase as any;
    const { error } = await client.from("conversations").delete().eq("id", id);
    if (error) {
      console.warn("Supabase deleteConversation notice:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Failed to delete conversation from Supabase:", err);
    return false;
  }
}

/**
 * 실시간 대화 변경 구독 (고객-원장님 채팅 실시간 웹소켓)
 */
export function subscribeRealtimeConversations(params: {
  shopSlug?: string;
  onUpsert: (conv: CustomerConversation) => void;
  onDelete?: (id: string) => void;
}): () => void {
  if (!isSupabaseConfigured) return () => {};

  try {
    const channelName = getUniqueChannelName("realtime-convs", params.shopSlug);
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversations",
        },
        (payload) => {
          try {
            if ((payload.eventType === "INSERT" || payload.eventType === "UPDATE") && payload.new) {
              const row = payload.new as Record<string, unknown>;
              const rowSlug = String(row["shop_slug"] || "");
              if (!isSlugMatch(params.shopSlug, rowSlug)) return;
              params.onUpsert(mapRowToConversation(row));
            } else if (payload.eventType === "DELETE" && params.onDelete) {
              const old = payload.old as { id?: string };
              if (old?.id) params.onDelete(old.id);
            }
          } catch (err) {
            console.warn("[Realtime Conversation] Payload handling notice:", err);
          }
        },
      )
      .subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch {
        /* ignore channel unsubscribe error */
      }
    };
  } catch (err) {
    console.warn("[Realtime Conversation] Channel initialization notice:", err);
    return () => {};
  }
}

/**
 * -----------------------------------------------------------------------------
 * 4. CUSTOMERS CRM DATABASE OPS & REALTIME
 * -----------------------------------------------------------------------------
 */

export function mapRowToCustomer(row: Record<string, unknown>): Customer {
  const name = String(row["name"] || "고객");
  const avatarText = name.slice(0, 1) || "고";
  const tags = Array.isArray(row["tags"]) ? (row["tags"] as string[]) : [];

  // 1. 최근 시술 메뉴: 컬럼이 있으면 우선 사용, 없으면 태그(menu:...)에서 안전하게 복원
  let recentMenus: string[] = [];
  if (Array.isArray(row["recent_menus"]) && row["recent_menus"].length > 0) {
    recentMenus = row["recent_menus"] as string[];
  } else {
    recentMenus = tags
      .filter((t) => t.startsWith("menu:") || t.startsWith("최근시술:"))
      .map((t) => t.replace(/^(menu:|최근시술:)/, ""));
  }

  // 2. 고객 요약: 컬럼이 있으면 우선 사용, 없으면 manager_notes에 백업된 데이터에서 복원
  let aiSummary = String(row["ai_summary"] || "");
  let managerNotes = String(row["manager_notes"] || "");

  if (!aiSummary && managerNotes) {
    if (managerNotes.includes("\n---체크온메모---\n")) {
      const parts = managerNotes.split("\n---체크온메모---\n");
      managerNotes = parts[0];
      aiSummary = parts[1];
    } else if (managerNotes.startsWith("[체크온]")) {
      aiSummary = managerNotes;
      managerNotes = "";
    }
  }

  const visitCount = Number(row["visit_count"]) || 1;
  if (!aiSummary) {
    aiSummary = `[체크온 예약 고객] 총 ${visitCount}회 방문 조율 완료.`;
  }

  return {
    id: String(row["id"]),
    name,
    phone: String(row["phone"] || ""),
    tier: (row["tier"] as CustomerTier) || "new",
    avatarText,
    visitCount,
    totalSpent: Number(row["total_spend"]) || 0,
    lastVisitDate: String(row["last_visit"] || ""),
    aiSummary,
    aiTags: tags.filter(
      (t) => !t.startsWith("수기:") && !t.startsWith("menu:") && !t.startsWith("최근시술:"),
    ),
    managerNotes,
    managerTags: tags.filter((t) => t.startsWith("수기:")).map((t) => t.replace("수기:", "")),
    isBlacklisted: Boolean(row["is_blacklisted"]),
    blacklistReason: row["blacklist_reason"] ? String(row["blacklist_reason"]) : undefined,
    recentMenus,
  };
}

export async function fetchCustomersFromSupabase(shopSlug?: string): Promise<Customer[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const client = supabase as any;
    let q = client.from("customers").select("*").order("updated_at", { ascending: false });

    if (shopSlug) {
      q = q.eq("shop_slug", shopSlug);
    }

    const { data, error } = await q;
    if (error) {
      console.warn("Supabase fetchCustomers notice:", error.message);
      return [];
    }
    return (data || []).map((row: any) => mapRowToCustomer(row as Record<string, unknown>));
  } catch (err) {
    console.warn("Failed to fetch customers from Supabase:", err);
    return [];
  }
}

export async function findCustomerByPhone(
  phone: string,
  shopSlug?: string,
): Promise<Customer | null> {
  if (!isSupabaseConfigured || !phone) return null;
  try {
    const cleanDigits = phone.replace(/[^0-9]/g, "");
    if (!cleanDigits) return null;

    const client = supabase as any;
    let q = client.from("customers").select("*");
    if (shopSlug) {
      q = q.eq("shop_slug", shopSlug);
    }
    const { data, error } = await q;
    if (error || !data) return null;

    const match = (data as Record<string, unknown>[]).find((row) => {
      const rowDigits = String(row["phone"] || "").replace(/[^0-9]/g, "");
      return rowDigits && rowDigits === cleanDigits;
    });

    return match ? mapRowToCustomer(match) : null;
  } catch (err) {
    console.warn("Failed to find customer by phone from Supabase:", err);
    return null;
  }
}

export async function upsertCustomerToSupabase(
  cust: Customer,
  shopSlug: string = "momo-nail",
): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const menuTags = (cust.recentMenus || []).map((m) => `menu:${m}`);
    const combinedTags = Array.from(
      new Set([...cust.aiTags, ...cust.managerTags.map((t) => `수기:${t}`), ...menuTags]),
    );

    // 컬럼 누락 시에도 안전하게 요약 내용을 manager_notes에 보존
    const safeNotes = cust.managerNotes
      ? cust.aiSummary
        ? `${cust.managerNotes}\n---체크온메모---\n${cust.aiSummary}`
        : cust.managerNotes
      : cust.aiSummary || "";

    const client = supabase as any;

    // 1차 시도: 모든 컬럼(ai_summary, recent_menus 포함) 업서트
    const fullPayload = {
      id: cust.id,
      shop_slug: shopSlug,
      name: cust.name,
      phone: cust.phone,
      tier: cust.tier,
      visit_count: cust.visitCount,
      total_spend: cust.totalSpent,
      last_visit: cust.lastVisitDate,
      ai_summary: cust.aiSummary || null,
      recent_menus: cust.recentMenus || [],
      manager_notes: cust.managerNotes || safeNotes,
      tags: combinedTags,
      is_blacklisted: cust.isBlacklisted,
      blacklist_reason: cust.blacklistReason || null,
      updated_at: new Date().toISOString(),
    };

    const res = await client.from("customers").upsert(fullPayload, { onConflict: "id" });
    if (!res.error) {
      return true;
    }

    // 2차 시도: 스키마 캐시에 해당 컬럼이 없을 경우(PGRST204) 기본 필수 컬럼들로 안전하게 폴백 업서트
    if (res.error.code === "PGRST204" || res.error.message?.includes("column")) {
      const safePayload = {
        id: cust.id,
        shop_slug: shopSlug,
        name: cust.name,
        phone: cust.phone,
        tier: cust.tier,
        visit_count: cust.visitCount,
        total_spend: cust.totalSpent,
        last_visit: cust.lastVisitDate,
        manager_notes: safeNotes,
        tags: combinedTags,
        is_blacklisted: cust.isBlacklisted,
        blacklist_reason: cust.blacklistReason || null,
        updated_at: new Date().toISOString(),
      };
      const retryRes = await client.from("customers").upsert(safePayload, { onConflict: "id" });
      if (retryRes.error) {
        console.warn("Supabase upsertCustomer fallback notice:", retryRes.error.message);
        return false;
      }
      return true;
    }

    console.warn("Supabase upsertCustomer notice:", res.error.message);
    return false;
  } catch (err) {
    console.warn("Failed to upsert customer to Supabase:", err);
    return false;
  }
}

export function subscribeRealtimeCustomers(params: {
  shopSlug?: string;
  onUpsert: (cust: Customer) => void;
  onDelete?: (id: string) => void;
}): () => void {
  if (!isSupabaseConfigured) return () => {};

  try {
    const channelName = getUniqueChannelName("realtime-customers", params.shopSlug);
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "customers",
        },
        (payload) => {
          try {
            if ((payload.eventType === "INSERT" || payload.eventType === "UPDATE") && payload.new) {
              const row = payload.new as Record<string, unknown>;
              const rowSlug = String(row["shop_slug"] || "");
              if (!isSlugMatch(params.shopSlug, rowSlug)) return;
              params.onUpsert(mapRowToCustomer(row));
            } else if (payload.eventType === "DELETE" && params.onDelete) {
              const old = payload.old as { id?: string };
              if (old?.id) params.onDelete(old.id);
            }
          } catch (err) {
            console.warn("[Realtime Customer] Payload handling notice:", err);
          }
        },
      )
      .subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch {
        /* ignore channel unsubscribe error */
      }
    };
  } catch (err) {
    console.warn("[Realtime Customer] Channel initialization notice:", err);
    return () => {};
  }
}
