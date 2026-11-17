export type ReservationStatus =
  "ai-coordinating" | "coordinated" | "confirmed" | "owner-review" | "done" | "failed";

export const statusLabel: Record<ReservationStatus, string> = {
  "ai-coordinating": "조율중",
  coordinated: "입금대기",
  confirmed: "예약확정",
  "owner-review": "확인필요",
  done: "시술완료",
  failed: "취소/실패",
};

export const statusTone: Record<ReservationStatus, string> = {
  "ai-coordinating": "border-border text-body",
  coordinated: "border-amber-400 text-amber-700 dark:text-amber-300",
  confirmed:
    "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  "owner-review": "border-foreground text-foreground",
  done: "border-border text-subtle",
  failed: "border-destructive/40 text-destructive",
};

export type Reservation = {
  id: string;
  time: string;
  date: string;
  isoDate?: string;
  customer: string;
  customerPhone?: string;
  customerTier?: CustomerTier;
  customerVisitCount?: number;
  menu: string;
  price: number;
  status: ReservationStatus;
  summary?: string; // 예약 내용 요약 (예: 기본 젤네일 (제거 없음 · 90분))
  duration?: string; // 소요 시간 (예: 90분)
  soakOff?: string; // 쏙오프/제거 여부 (예: 제거 없음, 타샵 젤제거, 자샵 젤제거)
  note?: string; // 예약/조율 관련 메모
  tags?: string[];
  shopSlug?: string;
  conversationId?: string;
  depositStatus?: "pending" | "paid" | "waived";
  depositAmount?: string;
  depositConfirmedAt?: string;
  confirmedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  rescheduledAt?: string;
  refundAmount?: number;
  penaltyAmount?: number;
};

export type ReservationTagCategory = "warning" | "vip" | "schedule" | "info";

export function getTagCategory(tag: string): ReservationTagCategory {
  if (
    tag.includes("주의") ||
    tag.includes("알러지") ||
    tag.includes("노쇼") ||
    tag.includes("확인") ||
    tag.includes("얇음") ||
    tag.includes("예민") ||
    tag.includes("내성") ||
    tag.includes("조심")
  ) {
    return "warning";
  }
  if (
    tag.includes("아트") ||
    tag.includes("파츠") ||
    tag.includes("연장") ||
    tag.includes("원톤") ||
    tag.includes("속눈썹") ||
    tag.includes("제거") ||
    tag.includes("케어") ||
    tag.includes("영양") ||
    tag.includes("진정")
  ) {
    return "schedule";
  }
  if (tag.includes("VIP") || tag.includes("단골") || tag.includes("웨딩")) {
    return "vip";
  }
  return "info";
}

export function getTagBadgeClass(category: ReservationTagCategory): string {
  switch (category) {
    case "warning":
      return "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300";
    case "vip":
      return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300";
    case "schedule":
      return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300";
    case "info":
    default:
      return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300";
  }
}

/**
 * 캘린더직접예약, 파트너조율예약, AI조율예약, AI예약 등 불필요한 예약 방식 표기 완전 제거
 */
export function cleanReservationSummaryText(text?: string): string {
  if (!text) return "";
  return (
    text
      // Remove all booking channel/method patterns in parentheses or brackets
      .replace(
        /\s*\(\s*(캘린더\s*(직접\s*)?예약|캘린더\s*직접|파트너\s*조율(\s*예약)?|ai\s*조율(\s*예약)?|AI\s*조율(\s*예약)?|ai\s*예약|AI\s*예약|온라인\s*예약|온라인\s*접수|조율\s*예약|조율예약|체크온\s*예약)\s*\)/gi,
        "",
      )
      .replace(
        /\s*\[\s*(캘린더\s*(직접\s*)?예약|캘린더\s*직접|파트너\s*조율(\s*예약)?|ai\s*조율(\s*예약)?|AI\s*조율(\s*예약)?|ai\s*예약|AI\s*예약|온라인\s*예약|온라인\s*접수|조율\s*예약|조율예약|체크온\s*예약)\s*\]/gi,
        "",
      )
      .replace(
        /(캘린더\s*(직접\s*)?예약|캘린더\s*직접|파트너\s*조율(\s*예약)?|ai\s*조율(\s*예약)?|AI\s*조율(\s*예약)?|ai\s*예약|AI\s*예약|온라인\s*예약|온라인\s*접수|조율\s*예약|조율예약)/gi,
        "",
      )
      // Remove redundant tier/visit info in summary since it is already displayed on the customer badge
      .replace(
        /\s*\[\s*(신규|단골\s*VIP|단골|주의\s*고객|블랙리스트)\s*·\s*방문\s*\d+회차\s*\]/gi,
        "",
      )
      .replace(/\s{2,}/g, " ")
      .trim()
  );
}

/**
 * 조율 정보 / 예약 메모에서 불필요한 군더더기(전화번호, 중복 회원등급, generic 문구)를 제거하고
 * 관리자가 시술 준비에 필요한 핵심 특이사항(손톱상태, 제거여부, 예약금, 시간요청 등)만 추출
 */
export function extractCoreReservationNote(text?: string): string {
  if (!text) return "";
  let cleaned = text
    // 1. Remove phone numbers
    .replace(/(연락처|전화번호|핸드폰)?\s*:?\s*01[0-9]-?[0-9]{3,4}-?[0-9]{4}/gi, "")
    // 2. Remove tier & visit count
    .replace(/\[\s*(신규|단골\s*VIP|단골|주의\s*고객|블랙리스트)\s*·\s*방문\s*\d+회차\s*\]/gi, "")
    // 3. Remove booking mechanism & partner/AI keywords
    .replace(/\s*\[\s*파트너\s*조율:\s*[^\]]+\]/gi, "")
    .replace(
      /\s*\[\s*(캘린더\s*(직접\s*)?예약|캘린더\s*직접|파트너\s*조율(\s*예약)?|ai\s*조율(\s*예약)?|AI\s*조율(\s*예약)?|ai\s*예약|AI\s*예약|온라인\s*예약|온라인\s*접수|조율\s*예약|조율예약)\s*\]/gi,
      "",
    )
    .replace(
      /\s*\(\s*(캘린더\s*(직접\s*)?예약|캘린더\s*직접|파트너\s*조율(\s*예약)?|ai\s*조율(\s*예약)?|AI\s*조율(\s*예약)?|ai\s*예약|AI\s*예약|온라인\s*예약|온라인\s*접수|조율\s*예약|조율예약)\s*\)/gi,
      "",
    )
    .replace(
      /(캘린더\s*(직접\s*)?예약|캘린더\s*직접|파트너\s*조율(\s*예약)?|ai\s*조율(\s*예약)?|AI\s*조율(\s*예약)?|ai\s*예약|AI\s*예약|온라인\s*예약|온라인\s*접수|조율\s*예약|조율예약)/gi,
      "",
    )
    // 4. Remove generic fluff
    .replace(/[^/]*님\s*\([^)]*\)\s*예약\s*조율\s*완료/gi, "")
    .replace(/[^/]*\s*예약\s*조율\s*완료/gi, "")
    .replace(/[^/]*\s*조율\s*완료/gi, "")
    .replace(/메모\s*:\s*/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  // Strip leading/trailing punctuation & dividers
  cleaned = cleaned.replace(/^[\s/,\-:;]+|[\s/,\-:;]+$/g, "").trim();

  return cleaned;
}

export function cleanReservationNoteText(text?: string): string {
  return extractCoreReservationNote(text);
}

export function cleanReservationTagsList(tags?: string[]): string[] {
  if (!tags || !Array.isArray(tags)) return [];
  const banned = [
    "캘린더",
    "파트너",
    "온라인",
    "ai",
    "조율",
    "예약",
    "접수",
    "상담",
    "방문",
    "회차",
    "신규",
    "단골",
    "vip",
    "체크온",
  ];
  return tags
    .map((t) => (t || "").trim().replace(/^#/, ""))
    .filter((t) => {
      if (!t) return false;
      const lower = t.toLowerCase();
      return !banned.some((b) => lower.includes(b));
    })
    .slice(0, 3);
}

export function getReservationSummary(r: Reservation): string {
  const base = r.summary || (r.menu ? `${r.menu}${r.duration ? ` · ${r.duration}` : ""}` : "");
  const cleaned = cleanReservationSummaryText(base);
  if (cleaned) return cleaned;
  const details: string[] = [];
  if (r.soakOff && r.soakOff !== "해당 없음") details.push(r.soakOff);
  if (r.duration) details.push(r.duration);
  return details.length > 0 ? `${r.menu} (${details.join(" · ")})` : r.menu;
}

/**
 * 예약 정보에서 관리자가 한눈에 파악할 수 있는 시술 및 특이사항 핵심 키워드만 추출
 */
export function getReservationTags(r: Reservation): string[] {
  const keywords: string[] = [];

  // 1. 기존 태그 중 정제된 핵심 키워드가 있다면 우선 반영
  if (r.tags && Array.isArray(r.tags)) {
    const cleaned = cleanReservationTagsList(r.tags);
    for (const c of cleaned) {
      if (!keywords.includes(c)) keywords.push(c);
    }
  }

  // 2. 시술 / 제거 / 옵션 관련 핵심 키워드 자동 추출
  const textToScan = `${r.menu || ""} ${r.summary || ""} ${r.soakOff || ""} ${r.note || ""}`;

  if (
    textToScan.includes("타샵 젤제거") ||
    textToScan.includes("타샵제거") ||
    textToScan.includes("타샵")
  ) {
    if (!keywords.includes("타샵제거")) keywords.push("타샵제거");
  } else if (
    textToScan.includes("자샵 젤제거") ||
    textToScan.includes("자샵제거") ||
    textToScan.includes("자샵 쏙오프") ||
    textToScan.includes("쏙오프")
  ) {
    if (!keywords.includes("자샵제거")) keywords.push("자샵제거");
  }

  if (textToScan.includes("파츠 추가") || textToScan.includes("파츠추가")) {
    if (!keywords.includes("파츠추가")) keywords.push("파츠추가");
  } else if (textToScan.includes("파츠 제거") || textToScan.includes("파츠제거")) {
    if (!keywords.includes("파츠제거")) keywords.push("파츠제거");
  }

  if (textToScan.includes("이달의 아트") || textToScan.includes("이달의아트")) {
    if (!keywords.includes("이달의아트")) keywords.push("이달의아트");
  } else if (
    textToScan.includes("원톤") ||
    textToScan.includes("기본 젤네일") ||
    textToScan.includes("젤 네일") ||
    textToScan.includes("젤네일")
  ) {
    if (!keywords.includes("원톤젤") && !keywords.includes("이달의아트")) keywords.push("원톤젤");
  }

  if (textToScan.includes("속눈썹 연장") || textToScan.includes("속눈썹연장")) {
    if (!keywords.includes("속눈썹연장")) keywords.push("속눈썹연장");
  } else if (textToScan.includes("속눈썹 리터치") || textToScan.includes("속눈썹리터치")) {
    if (!keywords.includes("속눈썹리터치")) keywords.push("속눈썹리터치");
  }

  if (
    textToScan.includes("손톱 연장") ||
    textToScan.includes("연장 시술") ||
    textToScan.includes("손톱연장")
  ) {
    if (!keywords.includes("손톱연장")) keywords.push("손톱연장");
  }

  if (
    textToScan.includes("큐티클") ||
    textToScan.includes("영양") ||
    textToScan.includes("기본 케어")
  ) {
    if (!keywords.includes("케어영양")) keywords.push("케어영양");
  }

  // 3. 시술 시 주의사항 및 관리자 확인 필수 키워드 추출
  if (textToScan.includes("알러지")) {
    if (!keywords.includes("알러지주의")) keywords.push("알러지주의");
  }
  if (
    textToScan.includes("얇음") ||
    textToScan.includes("손톱 얇") ||
    textToScan.includes("손톱이 얇")
  ) {
    if (!keywords.includes("손톱얇음")) keywords.push("손톱얇음");
  }
  if (textToScan.includes("노쇼")) {
    if (!keywords.includes("노쇼주의")) keywords.push("노쇼주의");
  }
  if (textToScan.includes("예약금")) {
    if (!keywords.includes("예약금확인")) keywords.push("예약금확인");
  }
  if (textToScan.includes("퇴근")) {
    if (!keywords.includes("퇴근후방문")) keywords.push("퇴근후방문");
  }
  if (textToScan.includes("JC컬")) {
    if (!keywords.includes("JC컬")) keywords.push("JC컬");
  }
  if (textToScan.includes("수분") || textToScan.includes("진정")) {
    if (!keywords.includes("피부진정")) keywords.push("피부진정");
  }
  if (textToScan.includes("예민")) {
    if (!keywords.includes("예민피부주의")) keywords.push("예민피부주의");
  }

  // 불필요한 예약 방식이나 중복 정보 필터링
  const banned = [
    "캘린더",
    "파트너",
    "온라인",
    "ai",
    "조율",
    "예약",
    "접수",
    "상담",
    "방문",
    "회차",
    "신규",
    "단골",
    "vip",
    "체크온",
  ];

  const filtered = keywords.filter((k) => {
    const lower = k.toLowerCase();
    return !banned.some((b) => lower.includes(b));
  });

  return filtered.slice(0, 3);
}

export function getReservationIsoDate(r: Reservation, defaultYear = 2026): string {
  if (r.isoDate) return r.isoDate;
  // Parse "9월 30일" or "10월 1일"
  const match = r.date.match(/(\d+)월\s*(\d+)일/);
  if (match) {
    const month = match[1].padStart(2, "0");
    const day = match[2].padStart(2, "0");
    return `${defaultYear}-${month}-${day}`;
  }
  return `${defaultYear}-09-30`;
}

export const todayReservations: Reservation[] = [
  {
    id: "r1",
    time: "10:00",
    date: "9월 30일",
    isoDate: "2026-09-30",
    customer: "김○○",
    menu: "젤 네일",
    price: 60000,
    status: "done",
    summary: "기본 젤네일 (제거 없음 · 90분)",
    duration: "90분",
    soakOff: "제거 없음",
    tags: ["원톤젤", "손톱얇음"],
  },
  {
    id: "r2",
    time: "13:00",
    date: "9월 30일",
    isoDate: "2026-09-30",
    customer: "박○○",
    menu: "제거 + 젤",
    price: 70000,
    status: "done",
    summary: "타샵 젤제거 + 기본 젤네일 (120분)",
    duration: "120분",
    soakOff: "타샵 젤제거",
    note: "타샵 파츠 제거 동반",
    tags: ["타샵제거", "파츠제거", "원톤젤"],
  },
  {
    id: "r3",
    time: "15:30",
    date: "9월 30일",
    isoDate: "2026-09-30",
    customer: "이○○",
    menu: "제거 + 젤 네일",
    price: 70000,
    status: "owner-review",
    summary: "자샵 젤제거 + 원톤 젤 (120분)",
    duration: "120분",
    soakOff: "자샵 젤제거",
    note: "신규 예약금 20,000원 확인 필요",
    tags: ["자샵제거", "원톤젤", "예약금확인"],
  },
  {
    id: "r4",
    time: "17:00",
    date: "9월 30일",
    isoDate: "2026-09-30",
    customer: "정○○",
    menu: "속눈썹 연장",
    price: 55000,
    status: "coordinated",
    summary: "속눈썹 연장 JC컬 10mm (60분)",
    duration: "60분",
    soakOff: "제거 없음",
    tags: ["속눈썹연장", "JC컬"],
  },
  {
    id: "r5",
    time: "18:30",
    date: "9월 30일",
    isoDate: "2026-09-30",
    customer: "최○○",
    menu: "젤 네일",
    price: 60000,
    status: "ai-coordinating",
    summary: "원톤 젤네일 (90분)",
    duration: "90분",
    soakOff: "제거 없음",
    note: "18:30 / 19:00 도착 희망 시간 확인",
    tags: ["원톤젤", "퇴근후방문"],
  },
  {
    id: "r6",
    time: "20:00",
    date: "9월 30일",
    isoDate: "2026-09-30",
    customer: "한○○",
    menu: "에스테틱 60분",
    price: 80000,
    status: "ai-coordinating",
    summary: "수분 집중 진정 케어 (60분)",
    duration: "60분",
    soakOff: "해당 없음",
    tags: ["피부진정", "예민피부주의"],
  },
];

export const upcomingReservations: Reservation[] = [
  {
    id: "r7",
    time: "11:00",
    date: "10월 1일",
    isoDate: "2026-10-01",
    customer: "윤○○",
    menu: "젤 네일",
    price: 60000,
    status: "coordinated",
    summary: "젤 네일 + 컬러 테스트 (90분)",
    duration: "90분",
    soakOff: "제거 없음",
    tags: ["원톤젤", "컬러테스트"],
  },
  {
    id: "r8",
    time: "14:00",
    date: "10월 1일",
    isoDate: "2026-10-01",
    customer: "오○○",
    menu: "제거",
    price: 10000,
    status: "coordinated",
    summary: "자샵 쏙오프 젤제거 (30분)",
    duration: "30분",
    soakOff: "자샵 젤제거",
    tags: ["자샵제거"],
  },
  {
    id: "r9",
    time: "16:00",
    date: "10월 1일",
    isoDate: "2026-10-01",
    customer: "서○○",
    menu: "속눈썹 리터치",
    price: 40000,
    status: "failed",
    summary: "속눈썹 리터치 2주차 (40분)",
    duration: "40분",
    soakOff: "해당 없음",
    note: "가능한 시간이 없어 안내 후 종료",
    tags: ["속눈썹리터치"],
  },
  {
    id: "r10",
    time: "11:30",
    date: "10월 2일",
    isoDate: "2026-10-02",
    customer: "송○○",
    menu: "기본 케어 + 영양",
    price: 30000,
    status: "done",
    summary: "큐티클 케어 + 단백질 영양 (45분)",
    duration: "45분",
    soakOff: "제거 없음",
    tags: ["케어영양"],
  },
  {
    id: "r11",
    time: "15:00",
    date: "10월 2일",
    isoDate: "2026-10-02",
    customer: "강○○",
    menu: "젤 패디큐어",
    price: 65000,
    status: "owner-review",
    summary: "젤 패디 + 포인트 아트 추가 (90분)",
    duration: "90분",
    soakOff: "제거 없음",
    note: "아트 추가로 시술 시간 30분 연장 필요",
    tags: ["시술 연장", "포인트 아트", "원장 확인"],
  },
  {
    id: "r12",
    time: "13:00",
    date: "10월 3일",
    isoDate: "2026-10-03",
    customer: "임○○",
    menu: "이달의 아트",
    price: 75000,
    status: "done",
    summary: "이달의 아트 #3 + 파츠 추가 (120분)",
    duration: "120분",
    soakOff: "제거 없음",
    note: "공휴일 방문, 이달의 아트 3번 지정",
    tags: ["공휴일 방문", "이달의 아트", "단골 VIP"],
  },
  {
    id: "r13",
    time: "16:30",
    date: "10월 3일",
    isoDate: "2026-10-03",
    customer: "조○○",
    menu: "속눈썹 펌",
    price: 45000,
    status: "coordinated",
    summary: "속눈썹 뷰러 펌 C컬 (50분)",
    duration: "50분",
    soakOff: "해당 없음",
    tags: ["속눈썹 펌", "C컬"],
  },
  {
    id: "r14",
    time: "14:00",
    date: "10월 5일",
    isoDate: "2026-10-05",
    customer: "유○○",
    menu: "에스테틱 수분케어",
    price: 90000,
    status: "done",
    summary: "에스테틱 수분 + 데콜테 케어 (80분)",
    duration: "80분",
    soakOff: "해당 없음",
    tags: ["VIP 케어", "데콜테 케어"],
  },
  {
    id: "r15",
    time: "17:30",
    date: "10월 5일",
    isoDate: "2026-10-05",
    customer: "문○○",
    menu: "젤 네일 + 파츠",
    price: 85000,
    status: "ai-coordinating",
    summary: "젤 네일 풀컬러 + 파츠 2개 (100분)",
    duration: "100분",
    soakOff: "제거 없음",
    note: "원하는 파츠 재고 확인 필요",
    tags: ["파츠 재고 확인", "시간 조율"],
  },
  {
    id: "r16",
    time: "11:00",
    date: "10월 7일",
    isoDate: "2026-10-07",
    customer: "백○○",
    menu: "젤 제거 + 기본케어",
    price: 35000,
    status: "done",
    summary: "쏙오프 제거 + 프리미엄 영양 케어 (60분)",
    duration: "60분",
    soakOff: "자샵 젤제거",
    tags: ["쏙오프 제거", "영양 케어"],
  },
  {
    id: "r17",
    time: "15:00",
    date: "10월 7일",
    isoDate: "2026-10-07",
    customer: "황○○",
    menu: "젤 네일 그라데이션",
    price: 70000,
    status: "coordinated",
    summary: "시럽 그라데이션 젤네일 (90분)",
    duration: "90분",
    soakOff: "제거 없음",
    tags: ["시럽 그라", "단골 VIP"],
  },
  {
    id: "r18",
    time: "16:00",
    date: "10월 8일",
    isoDate: "2026-10-08",
    customer: "안○○",
    menu: "속눈썹 연장 볼륨",
    price: 60000,
    status: "owner-review",
    summary: "볼륨 속눈썹 연장 + 패치 테스트 (70분)",
    duration: "70분",
    soakOff: "해당 없음",
    note: "글루 패치 테스트 10분 선진행 필요",
    tags: ["패치 테스트", "원장 확인", "알러지 주의"],
  },
  {
    id: "r19",
    time: "10:30",
    date: "10월 10일",
    isoDate: "2026-10-10",
    customer: "고○○",
    menu: "웨딩 네일 풀패키지",
    price: 130000,
    status: "done",
    summary: "웨딩 스와로브스키 풀패키지 (150분)",
    duration: "150분",
    soakOff: "제거 없음",
    note: "토요일 예비신부님 최고급 스와로브스키",
    tags: ["웨딩 D-3", "VIP 케어", "스와로브스키"],
  },
  {
    id: "r20",
    time: "14:00",
    date: "10월 10일",
    isoDate: "2026-10-10",
    customer: "신○○",
    menu: "젤 패디큐어",
    price: 65000,
    status: "coordinated",
    summary: "기본 젤 패디큐어 원톤 (80분)",
    duration: "80분",
    soakOff: "제거 없음",
    tags: ["젤 패디", "원톤"],
  },
  {
    id: "r21",
    time: "17:00",
    date: "10월 10일",
    isoDate: "2026-10-10",
    customer: "민○○",
    menu: "기본 케어 + 큐티클 영양",
    price: 30000,
    status: "done",
    summary: "기본 케어 + 큐티클 보습 영양 (45분)",
    duration: "45분",
    soakOff: "제거 없음",
    tags: ["큐티클 케어", "보습 영양"],
  },
  {
    id: "r22",
    time: "15:00",
    date: "10월 14일",
    isoDate: "2026-10-14",
    customer: "배○○",
    menu: "젤 네일 원톤",
    price: 60000,
    status: "coordinated",
    summary: "피치 시럽 젤네일 원톤 (90분)",
    duration: "90분",
    soakOff: "제거 없음",
    tags: ["피치 시럽", "시간 조율"],
  },
  {
    id: "r23",
    time: "18:00",
    date: "10월 16일",
    isoDate: "2026-10-16",
    customer: "권○○",
    menu: "속눈썹 펌 + 틴팅",
    price: 50000,
    status: "ai-coordinating",
    summary: "속눈썹 블랙 틴팅 펌 (60분)",
    duration: "60분",
    soakOff: "해당 없음",
    note: "18:00~18:30 중 도착 시간 조율 중",
    tags: ["속눈썹 펌", "블랙 틴팅"],
  },
  {
    id: "r24",
    time: "13:30",
    date: "10월 20일",
    isoDate: "2026-10-20",
    customer: "곽○○",
    menu: "에스테틱 탄력케어",
    price: 95000,
    status: "done",
    summary: "리프팅 앰플 탄력 케어 (80분)",
    duration: "80분",
    soakOff: "해당 없음",
    tags: ["리프팅 앰플", "VIP 케어"],
  },
  {
    id: "r25",
    time: "11:00",
    date: "10월 24일",
    isoDate: "2026-10-24",
    customer: "류○○",
    menu: "네일 + 패디 세트",
    price: 120000,
    status: "owner-review",
    summary: "손·발 동시 젤 세트 (150분)",
    duration: "150분",
    soakOff: "타샵 젤제거",
    note: "동시 시술 가능 여부 확인 필요",
    tags: ["손발 동시 시술", "원장 확인", "타샵 젤제거"],
  },
  {
    id: "r26",
    time: "15:00",
    date: "10월 24일",
    isoDate: "2026-10-24",
    customer: "전○○",
    menu: "프렌치 젤 네일",
    price: 65000,
    status: "coordinated",
    summary: "화이트 딥프렌치 젤네일 (100분)",
    duration: "100분",
    soakOff: "제거 없음",
    tags: ["딥프렌치", "단골 VIP"],
  },
  {
    id: "r27",
    time: "16:30",
    date: "10월 28일",
    isoDate: "2026-10-28",
    customer: "심○○",
    menu: "젤 제거 + 기본 케어",
    price: 35000,
    status: "done",
    summary: "자샵 쏙오프 + 손톱강화 케어 (60분)",
    duration: "60분",
    soakOff: "자샵 젤제거",
    tags: ["자샵 쏙오프", "손톱강화 케어"],
  },
];

export const conversationStages = ["문의", "예약 의사", "조건 조율", "확인필요", "완료"] as const;

export type Conversation = {
  id: string;
  customer: string;
  preview: string;
  stageIndex: number;
  status: ReservationStatus;
  updatedAt: string;
  messages: { from: "customer" | "ai"; text: string }[];
};

export const conversations: Conversation[] = [
  {
    id: "c1",
    customer: "이○○",
    preview: "젤 제거하고 다시 하고 싶어요.",
    stageIndex: 3,
    status: "owner-review",
    updatedAt: "9분 전",
    messages: [
      { from: "ai", text: "안녕하세요. 어떤 시술을 원하시나요?" },
      { from: "customer", text: "젤 제거하고 다시 하고 싶어요." },
      { from: "ai", text: "좋아요. 제거 후 젤 네일 예약으로 안내해드릴게요." },
      { from: "customer", text: "9월 30일 오후에 가능할까요?" },
      { from: "ai", text: "9월 30일에는 오후 3:00 / 오후 5:30이 가능합니다." },
      { from: "customer", text: "3시로 할게요." },
      {
        from: "ai",
        text: "확인했습니다. 신규 고객이라 예약금 안내가 필요해 대표님 확인 후 알려드릴게요.",
      },
    ],
  },
  {
    id: "c2",
    customer: "최○○",
    preview: "퇴근하고 바로 가고 싶은데 몇 시까지 되나요?",
    stageIndex: 2,
    status: "ai-coordinating",
    updatedAt: "방금",
    messages: [
      { from: "customer", text: "퇴근하고 바로 가고 싶은데 몇 시까지 되나요?" },
      { from: "ai", text: "오늘은 저녁 8시까지 예약이 가능합니다. 시술은 어떤 걸로 도와드릴까요?" },
      { from: "customer", text: "젤 네일이요." },
      { from: "ai", text: "18:30 또는 19:00에 가능합니다. 어느 시간이 편하실까요?" },
    ],
  },
  {
    id: "c3",
    customer: "정○○",
    preview: "속눈썹 연장 처음인데 얼마나 걸려요?",
    stageIndex: 2,
    status: "coordinated",
    updatedAt: "32분 전",
    messages: [
      { from: "customer", text: "속눈썹 연장 처음인데 얼마나 걸려요?" },
      { from: "ai", text: "약 90분 정도 소요됩니다. 오늘 오후 5시에 자리가 있어요." },
      { from: "customer", text: "그때 갈게요." },
      { from: "ai", text: "속눈썹 연장 9월 30일 17:00으로 정리했어요. 내용 확인해주세요." },
    ],
  },
  {
    id: "c4",
    customer: "서○○",
    preview: "이번 주말에 되나요?",
    stageIndex: 1,
    status: "failed",
    updatedAt: "어제",
    messages: [
      { from: "customer", text: "이번 주말에 되나요?" },
      { from: "ai", text: "죄송해요, 주말은 예약이 모두 마감되었습니다. 평일 저녁은 어떠실까요?" },
      { from: "customer", text: "평일은 어려워요." },
    ],
  },
];

export const menuItems = [
  { name: "젤 네일", price: 60000, minutes: 90 },
  { name: "제거", price: 10000, minutes: 30 },
  { name: "속눈썹 연장", price: 55000, minutes: 90 },
  { name: "속눈썹 리터치", price: 40000, minutes: 60 },
  { name: "에스테틱 60분", price: 80000, minutes: 60 },
];

export const formatPrice = (won: number) => `${won.toLocaleString("ko-KR")}원`;

export type Shop = { slug: string; name: string; category: string; hours: string };

export const shops: Shop[] = [
  { slug: "momonail", name: "Momo Nail", category: "네일", hours: "10:00 – 20:00" },
  { slug: "lashroom", name: "Lash Room", category: "속눈썹", hours: "11:00 – 21:00" },
  { slug: "beautyroom", name: "Beauty Room", category: "에스테틱", hours: "10:00 – 19:00" },
];

/* ============================================================
   Customer Management Data Model & Demo Customers
   ============================================================ */

export type CustomerTier = "vip" | "regular" | "new" | "warning" | "blacklisted";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  tier: CustomerTier;
  avatarText: string;
  visitCount: number;
  totalSpent: number;
  lastVisitDate: string;
  aiSummary: string; // AI 자동 분석 특이사항 및 성향
  aiTags: string[]; // AI 추출 키워드 태그
  managerNotes: string; // 원장님 수기 관리 메모
  managerTags: string[]; // 원장님 수기 태그
  isBlacklisted: boolean;
  blacklistReason?: string;
  blacklistDate?: string;
  recentMenus: string[];
}

export const initialCustomers: Customer[] = [
  {
    id: "c-1",
    name: "김○○",
    phone: "010-3841-9281",
    tier: "vip",
    avatarText: "김",
    visitCount: 14,
    totalSpent: 840000,
    lastVisitDate: "2026-09-30",
    aiSummary:
      "시술 속도와 마감 디테일을 중시하는 단골 고객님입니다. 주로 이달의 아트와 파츠 조합을 선호하며 예약 변경 없이 항상 5분 전 정시 도착하십니다.",
    aiTags: ["정시도착", "파츠아트", "원톤젤"],
    managerNotes:
      "커피는 달지 않은 아이스 아메리카노 좋아하심. 큐티클이 얇으므로 니퍼 시술 시 각별히 부드럽게 진행할 것.",
    managerTags: ["아이스아메리카노", "큐티클 얇음", "생일 11월"],
    isBlacklisted: false,
    recentMenus: ["젤 네일", "이달의 아트", "큐티클 영양"],
  },
  {
    id: "c-2",
    name: "박○○",
    phone: "010-7219-4820",
    tier: "warning",
    avatarText: "박",
    visitCount: 6,
    totalSpent: 380000,
    lastVisitDate: "2026-09-30",
    aiSummary:
      "잦은 젤 시술로 손톱 바디가 얇아져 열감과 통증에 매우 민감합니다. 타샵 젤 제거가 동반되는 경우가 많으며 베이스 젤 꼼꼼한 오버레이를 요청합니다.",
    aiTags: ["손톱얇음", "타샵제거", "열감민감"],
    managerNotes:
      "드릴 오프 시 샌딩 밴드 저속 사용 필수! 쏙오프 호일 감싸서 천천히 불린 후 우드스틱으로 가볍게 밀어서 제거할 것.",
    managerTags: ["드릴 저속", "저자극 오프", "오버레이 필수"],
    isBlacklisted: false,
    recentMenus: ["제거 + 젤", "손톱 영양 케어"],
  },
  {
    id: "c-3",
    name: "이○○",
    phone: "010-5542-1928",
    tier: "new",
    avatarText: "이",
    visitCount: 1,
    totalSpent: 70000,
    lastVisitDate: "2026-09-30",
    aiSummary:
      "인스타그램 포트폴리오를 보고 첫 방문하신 신규 고객님입니다. 예약금 입금 완료되었으며 매장 위치 및 주차 안내 링크를 확인했습니다.",
    aiTags: ["인스타유입", "예약금확인", "자샵제거"],
    managerNotes:
      "첫 방문 고객 카드 작성 및 알러지 여부 체크리스트 문진 진행하기. 네일 컬러 차트 먼저 보여드리고 상담 시작.",
    managerTags: ["첫 방문", "상담 10분 확보"],
    isBlacklisted: false,
    recentMenus: ["제거 + 젤 네일"],
  },
  {
    id: "c-4",
    name: "서○○",
    phone: "010-9182-3712",
    tier: "blacklisted",
    avatarText: "서",
    visitCount: 3,
    totalSpent: 80000,
    lastVisitDate: "2026-08-15",
    aiSummary:
      "당일 예약 시간 직전 2회 연속 무단 노쇼(No-Show) 발생. 체크온 예약 리마인드 및 취소 수수료 안내 문자 수신 거부 이력 있음.",
    aiTags: ["🚨 노쇼 2회", "연락두절", "예약차단"],
    managerNotes:
      "8/15 및 9/20 두 차례 당일 10분 전 노쇼로 타 고객 예약 기회 상실. 블랙리스트 등록 완료. 체크온 접수 시 자동 반려 처리.",
    managerTags: ["당일 노쇼 상습", "전화 불통"],
    isBlacklisted: true,
    blacklistReason: "2회 연속 당일 직전 노쇼 및 연락 두절로 인한 매장 영업 손실",
    blacklistDate: "2026-09-20",
    recentMenus: ["속눈썹 리터치"],
  },
  {
    id: "c-5",
    name: "안○○",
    phone: "010-4491-8821",
    tier: "warning",
    avatarText: "안",
    visitCount: 4,
    totalSpent: 240000,
    lastVisitDate: "2026-10-08",
    aiSummary:
      "타 샵 시술 시 시아노아크릴레이트 글루 성분으로 눈가 발적 및 가려움 증상 호소 이력 있습니다. 저자극 인증 글루 사용 필수.",
    aiTags: ["알러지주의", "저자극글루", "패치테스트"],
    managerNotes:
      "시술 전 무조건 패치 테스트 2가닥 진행 후 10분 대기. 테이핑 시 언더패치 전용 저자극 겔패치만 사용할 것.",
    managerTags: ["저자극 겔패치", "글루 유통기한 확인"],
    isBlacklisted: false,
    recentMenus: ["속눈썹 연장 볼륨"],
  },
  {
    id: "c-6",
    name: "고○○",
    phone: "010-8273-0912",
    tier: "vip",
    avatarText: "고",
    visitCount: 8,
    totalSpent: 620000,
    lastVisitDate: "2026-10-10",
    aiSummary:
      "10월 결혼 예정 예비 신부님입니다. 웨딩 촬영 및 본식 일정에 맞춘 프리미엄 스와로브스키 파츠 세트 시술 진행 중.",
    aiTags: ["웨딩D-Day", "스와로브스키", "프리미엄아트"],
    managerNotes:
      "촬영일과 본식 드레스 톤(아이보리 실크)에 어울리는 은은한 화이트 시럽 베이스 + 브이컷 스톤 추천.",
    managerTags: ["예비신부", "웨딩 할인 적용"],
    isBlacklisted: false,
    recentMenus: ["웨딩 네일 풀패키지", "손톱 영양"],
  },
  {
    id: "c-7",
    name: "황○○",
    phone: "010-6621-5091",
    tier: "blacklisted",
    avatarText: "황",
    visitCount: 2,
    totalSpent: 30000,
    lastVisitDate: "2026-07-22",
    aiSummary:
      "상습적인 당일 시간 변경 4회 요구 및 예약금 환불 규정 불응, 폭언성 컴플레인 이력으로 접수 제한 처리됨.",
    aiTags: ["🚨 상습변경", "폭언이력", "블랙리스트"],
    managerNotes:
      "당일 시술 30분 전 4차례 시간 변경 요구 후 환불 불가 규정에 폭언. 원장 직권으로 블랙리스트 영구 등록.",
    managerTags: ["폭언 주의", "신규 접수 절대 거절"],
    isBlacklisted: true,
    blacklistReason: "상습적 당일 시간 변경 및 매장 규정 위반 폭언으로 인한 정상 운영 방해",
    blacklistDate: "2026-07-25",
    recentMenus: ["기본 케어"],
  },
  {
    id: "c-8",
    name: "강○○",
    phone: "010-3312-7741",
    tier: "vip",
    avatarText: "강",
    visitCount: 11,
    totalSpent: 715000,
    lastVisitDate: "2026-10-02",
    aiSummary:
      "패디큐어 및 계절 아트를 정기적으로 받는 단골 고객님입니다. 아트 디테일 상담을 좋아하시며 시술 시간 30분 여유를 두는 편입니다.",
    aiTags: ["패디선호", "디자인지참", "스크럽서비스"],
    managerNotes:
      "인스타 디자인 미리 캡처해오시는 편. 발가락 굳은살 스크럽 서비스 함께 챙겨드릴 것.",
    managerTags: ["스크럽 서비스", "디자인 지참"],
    isBlacklisted: false,
    recentMenus: ["젤 패디큐어", "발 각질 케어"],
  },
  {
    id: "c-9",
    name: "정○○",
    phone: "010-9943-1284",
    tier: "regular",
    avatarText: "정",
    visitCount: 5,
    totalSpent: 275000,
    lastVisitDate: "2026-09-30",
    aiSummary:
      "속눈썹 연장 자연스러운 스타일을 추구하며 너무 화려한 컬은 부담스러워하십니다. JC컬 9~10mm 조합 선호.",
    aiTags: ["자연스러운스타일", "JC컬10mm", "조용한휴식"],
    managerNotes:
      "눈매가 길어서 눈꼬리 쪽으로 갈수록 자연스럽게 길어지는 부채꼴 디자인 추천 시 만족도 매우 높음.",
    managerTags: ["부채꼴 디자인", "조용한 분위기"],
    isBlacklisted: false,
    recentMenus: ["속눈썹 연장", "속눈썹 펌"],
  },
  {
    id: "c-10",
    name: "최○○",
    phone: "010-2184-6019",
    tier: "regular",
    avatarText: "최",
    visitCount: 7,
    totalSpent: 420000,
    lastVisitDate: "2026-09-30",
    aiSummary:
      "주중 퇴근 후 저녁 18:30~19:00 타임을 항상 선호하시는 직장인 고객님입니다. 야근으로 인해 10분 내외 유동 도착 가능성 상시 안내됨.",
    aiTags: ["퇴근후방문", "누드톤선호", "단정젤선호"],
    managerNotes:
      "회사 규정이 엄격하여 차분한 누드톤/시럽 그라데이션 주로 하심. 튀는 파츠는 피할 것.",
    managerTags: ["오피스 네일", "누드톤 선호"],
    isBlacklisted: false,
    recentMenus: ["젤 네일", "영양제 도포"],
  },
];

export function getCustomerTierInfo(tier: CustomerTier) {
  switch (tier) {
    case "vip":
      return {
        label: "단골 VIP",
        badgeClass:
          "border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300",
        pillClass: "bg-emerald-500",
      };
    case "warning":
      return {
        label: "주의 고객",
        badgeClass:
          "border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300",
        pillClass: "bg-amber-500",
      };
    case "blacklisted":
      return {
        label: "🚨 블랙리스트",
        badgeClass:
          "border-rose-400 dark:border-rose-800 bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-200 font-extrabold",
        pillClass: "bg-rose-600",
      };
    case "new":
      return {
        label: "신규 고객",
        badgeClass:
          "border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300",
        pillClass: "bg-indigo-500",
      };
    case "regular":
    default:
      return {
        label: "일반 회원",
        badgeClass:
          "border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300",
        pillClass: "bg-zinc-500",
      };
  }
}
