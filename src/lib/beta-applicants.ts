import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { supabase, isSupabaseConfigured } from "./supabase";
import { MASTER_ADMIN_EMAIL } from "./auth-store";

export interface BetaApplicant {
  id: string;
  createdAt: string;
  name: string; // 이름 또는 호칭 (필수)
  industry: string; // 업종 (필수)
  region?: string | undefined; // 지역 (선택)
  operationType: "1인 운영" | "직원과 함께 운영"; // 사업장 운영 형태 (필수)
  bookingMethods: string[]; // 현재 예약 관리 방식 (선택)
  painPoint: string; // 가장 번거로운 고객 응대 또는 예약 업무 (필수)
  contactMethod: "카카오톡" | "문자" | "전화" | "이메일"; // 선호 연락 방법
  contactInfo: string; // 연락처 (전화번호 또는 이메일) (필수)
  privacyAgreed: boolean; // 개인정보 수집·이용 동의 (필수)
  syncedToFirestore?: boolean | undefined;
  syncedToSupabase?: boolean | undefined;
}

const STORAGE_KEY = "checkon_beta_applicants";
const FIRESTORE_COLLECTION = "beta_applicants";

/**
 * 로컬 캐시에서 신청자 목록 가져오기 (오프라인/즉시 로딩용)
 */
export function getBetaApplicants(): BetaApplicant[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as BetaApplicant[];
  } catch (err) {
    console.error("Failed to parse beta applicants from localStorage", err);
    return [];
  }
}

/**
 * 로컬 캐시 업데이트
 */
function updateLocalCache(newApplicant: BetaApplicant) {
  if (typeof window === "undefined") return;
  try {
    const current = getBetaApplicants();
    const updated = [newApplicant, ...current.filter((item) => item.id !== newApplicant.id)];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("Failed to update localStorage", err);
  }
}

/**
 * 마스터 계정으로 이메일 알림 자동 발송
 */
async function sendEmailNotificationToMaster(data: Omit<BetaApplicant, "id" | "createdAt">) {
  try {
    await fetch(`https://formsubmit.co/ajax/${MASTER_ADMIN_EMAIL}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        _subject: `[CheckOn 1기 베타테스터 신청] ${data.name} 원장님 (${data.industry})`,
        이름_호칭: data.name,
        업종: data.industry,
        지역: data.region || "미기재",
        운영형태: data.operationType,
        현재예약방식: data.bookingMethods.length > 0 ? data.bookingMethods.join(", ") : "없음",
        가장_번거로운_업무: data.painPoint,
        선호연락방법: data.contactMethod,
        연락처: data.contactInfo,
        신청일시: new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }),
      }),
    });
  } catch (error) {
    console.warn("Email alert dispatch skipped/failed:", error);
  }
}

/**
 * 베타테스터 신청서 저장:
 * 1) Supabase (설정된 경우) or Firebase Firestore에 저장
 * 2) 마스터 계정으로 이메일 알림 발송
 * 3) 로컬 캐시 동기화
 */
export async function addBetaApplicant(
  data: Omit<BetaApplicant, "id" | "createdAt">,
): Promise<BetaApplicant> {
  const nowIso = new Date().toISOString();
  let assignedId = `applicant-${Date.now()}`;
  let syncedSb = false;
  let syncedFb = false;

  // 1. Supabase 저장 시도
  if (isSupabaseConfigured) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from("beta_applicants") as any).insert([
        {
          name: data.name,
          industry: data.industry,
          region: data.region || null,
          operation_type: data.operationType,
          booking_methods: data.bookingMethods,
          pain_point: data.painPoint,
          contact_method: data.contactMethod,
          contact_info: data.contactInfo,
          privacy_agreed: data.privacyAgreed,
          created_at: nowIso,
        },
      ]);

      if (!error) {
        syncedSb = true;
      } else {
        console.warn("Supabase insert error:", error);
      }
    } catch (sbErr) {
      console.warn("Supabase insert warning:", sbErr);
    }
  }

  // 2. Firebase Firestore 백업 저장 시도
  try {
    const docRef = await addDoc(collection(db, FIRESTORE_COLLECTION), {
      ...data,
      createdAt: nowIso,
      timestamp: serverTimestamp(),
    });
    if (!syncedSb) assignedId = docRef.id;
    syncedFb = true;
  } catch (firestoreErr) {
    console.warn("Firestore save warning (falling back to cache):", firestoreErr);
  }

  const applicant: BetaApplicant = {
    ...data,
    id: assignedId,
    createdAt: nowIso,
    syncedToFirestore: syncedFb,
    syncedToSupabase: syncedSb,
  };

  // 3. 로컬 캐시 저장
  updateLocalCache(applicant);

  // 4. 마스터 계정으로 이메일 발송
  sendEmailNotificationToMaster(data).catch(() => {});

  return applicant;
}

function parseApplicantDoc(id: string, d: Record<string, unknown>): BetaApplicant {
  const createdAt = typeof d["createdAt"] === "string" ? d["createdAt"] : new Date().toISOString();
  const name = typeof d["name"] === "string" ? d["name"] : "";
  const industry = typeof d["industry"] === "string" ? d["industry"] : "";
  const region = typeof d["region"] === "string" ? d["region"] : undefined;
  const operationType = d["operationType"] === "직원과 함께 운영" ? "직원과 함께 운영" : "1인 운영";
  const bookingMethods = Array.isArray(d["bookingMethods"])
    ? (d["bookingMethods"] as string[])
    : [];
  const painPoint = typeof d["painPoint"] === "string" ? d["painPoint"] : "";
  const contactMethod =
    d["contactMethod"] === "문자" ||
    d["contactMethod"] === "전화" ||
    d["contactMethod"] === "이메일"
      ? d["contactMethod"]
      : "카카오톡";
  const contactInfo = typeof d["contactInfo"] === "string" ? d["contactInfo"] : "";
  const privacyAgreed = Boolean(d["privacyAgreed"]);

  return {
    id,
    createdAt,
    name,
    industry,
    region,
    operationType,
    bookingMethods,
    painPoint,
    contactMethod,
    contactInfo,
    privacyAgreed,
    syncedToFirestore: true,
  };
}

/**
 * 실시간 신청자 목록 구독 (마스터 관리자용)
 */
export function subscribeBetaApplicants(
  callback: (applicants: BetaApplicant[], fromDatabase: boolean) => void,
) {
  // 1. 로컬 캐시 데이터 우선 반환
  const cached = getBetaApplicants();
  if (cached.length > 0) {
    callback(cached, false);
  }

  // 2. Supabase가 설정된 경우 Supabase Realtime/Fetch
  let sbChannel: ReturnType<typeof supabase.channel> | null = null;
  if (isSupabaseConfigured) {
    const fetchSb = () => {
      supabase
        .from("beta_applicants")
        .select("*")
        .order("created_at", { ascending: false })
        .then(({ data, error }) => {
          if (!error && data && data.length > 0) {
            const mapped: BetaApplicant[] = (data as Record<string, unknown>[]).map((d) => ({
              id: String(d["id"]),
              createdAt: String(d["created_at"]),
              name: String(d["name"]),
              industry: String(d["industry"]),
              region: d["region"] ? String(d["region"]) : undefined,
              operationType:
                d["operation_type"] === "직원과 함께 운영" ? "직원과 함께 운영" : "1인 운영",
              bookingMethods: Array.isArray(d["booking_methods"])
                ? (d["booking_methods"] as string[])
                : [],
              painPoint: String(d["pain_point"]),
              contactMethod: (d["contact_method"] as BetaApplicant["contactMethod"]) || "카카오톡",
              contactInfo: String(d["contact_info"]),
              privacyAgreed: Boolean(d["privacy_agreed"]),
              syncedToSupabase: true,
            }));
            callback(mapped, true);
          }
        });
    };

    fetchSb();

    sbChannel = supabase
      .channel(`realtime-beta-applicants-${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "beta_applicants",
        },
        () => {
          fetchSb();
        },
      )
      .subscribe();
  }

  // 3. Firestore 실시간 리스너 연결
  let fbUnsubscribe: (() => void) | null = null;
  try {
    const q = query(collection(db, FIRESTORE_COLLECTION), orderBy("createdAt", "desc"));
    fbUnsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const firestoreList: BetaApplicant[] = [];
        snapshot.forEach((docSnap) => {
          firestoreList.push(
            parseApplicantDoc(docSnap.id, docSnap.data() as Record<string, unknown>),
          );
        });

        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(firestoreList));
          } catch {
            // ignore
          }
        }

        callback(firestoreList, true);
      },
      (error) => {
        console.warn("Firestore snapshot listener issue:", error);
        callback(getBetaApplicants(), false);
      },
    );
  } catch (err) {
    console.warn("Failed to subscribe Firestore:", err);
    callback(cached, false);
  }

  return () => {
    if (sbChannel) {
      supabase.removeChannel(sbChannel);
    }
    if (fbUnsubscribe) {
      fbUnsubscribe();
    }
  };
}
