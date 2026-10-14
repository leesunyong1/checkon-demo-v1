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
}

const STORAGE_KEY = "checkon_beta_applicants";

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

export function addBetaApplicant(data: Omit<BetaApplicant, "id" | "createdAt">): BetaApplicant {
  const newApplicant: BetaApplicant = {
    ...data,
    id: `applicant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      const current = getBetaApplicants();
      const updated = [newApplicant, ...current];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error("Failed to save beta applicant to localStorage", err);
    }
  }

  return newApplicant;
}
