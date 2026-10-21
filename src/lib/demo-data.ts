export type ReservationStatus =
  "ai-coordinating" | "coordinated" | "owner-review" | "done" | "failed";

export const statusLabel: Record<ReservationStatus, string> = {
  "ai-coordinating": "업무 파트너 조율 중",
  coordinated: "조율 완료",
  "owner-review": "원장 확인 필요",
  done: "예약 완료",
  failed: "예약 실패",
};

export const statusTone: Record<ReservationStatus, string> = {
  "ai-coordinating": "border-border text-body",
  coordinated: "border-brand/40 text-brand",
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
  menu: string;
  price: number;
  status: ReservationStatus;
  note?: string;
  tags?: string[];
};

export type ReservationTagCategory = "warning" | "vip" | "schedule" | "info";

export function getTagCategory(tag: string): ReservationTagCategory {
  if (
    tag.includes("주의") ||
    tag.includes("알러지") ||
    tag.includes("노쇼") ||
    tag.includes("확인") ||
    tag.includes("얇음") ||
    tag.includes("내성") ||
    tag.includes("조심") ||
    tag.includes("안내 필요")
  ) {
    return "warning";
  }
  if (
    tag.includes("VIP") ||
    tag.includes("단골") ||
    tag.includes("첫") ||
    tag.includes("신규") ||
    tag.includes("웨딩")
  ) {
    return "vip";
  }
  if (
    tag.includes("연장") ||
    tag.includes("조율") ||
    tag.includes("지연") ||
    tag.includes("동시") ||
    tag.includes("시간")
  ) {
    return "schedule";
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

export function getReservationTags(r: Reservation): string[] {
  if (r.tags && r.tags.length > 0) return r.tags;
  const autoTags: string[] = [];
  if (r.note) {
    if (r.note.includes("신규")) autoTags.push("신규 고객");
    if (r.note.includes("알러지")) autoTags.push("알러지 주의");
    if (r.note.includes("연장")) autoTags.push("시술 연장");
    if (r.note.includes("조율")) autoTags.push("시간 조율");
    if (r.note.includes("확인")) autoTags.push("원장 확인");
    if (r.note.includes("노쇼")) autoTags.push("노쇼 주의");
  }
  if (autoTags.length === 0) {
    if (r.menu.includes("웨딩")) autoTags.push("웨딩 고객");
    else if (r.price >= 80000) autoTags.push("VIP 케어");
    else autoTags.push("일반 예약");
  }
  return autoTags;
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
    tags: ["단골 VIP", "젤 제거 없음"],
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
    tags: ["손톱 얇음 주의", "타샵 젤제거"],
    note: "손톱이 매우 얇아 드릴 오프 시 각별한 주의 필요",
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
    tags: ["신규 고객", "예약금 안내 필요"],
    note: "신규 고객, 예약금 안내 필요",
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
    tags: ["첫 방문", "자연스러운 컬 선호"],
    note: "인위적인 느낌 싫어하심, JC컬 10mm 추천",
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
    tags: ["퇴근 후 방문", "시간 조율 중"],
    note: "18:30 / 19:00 중 시간 조율 중",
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
    tags: ["피부 극건성", "수분 집중 케어"],
    note: "환절기 홍조 심함, 진정 팩 추가 요망",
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
    tags: ["디자인 지참", "컬러 테스트 희망"],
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
    tags: ["빠른 시술 희망", "점심시간 방문"],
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
    tags: ["노쇼 이력 주의", "시간 미스매칭"],
    note: "가능한 시간이 없어 안내 후 종료",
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
    tags: ["손톱 찢어짐 케어"],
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
    tags: ["아트 추가", "시술 30분 연장"],
    note: "아트 추가 문의, 시술 시간 30분 연장 필요",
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
    tags: ["개천절 공휴일 예약", "파츠 추가"],
    note: "공휴일 방문, 이달의 아트 3번 지정",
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
    tags: ["속눈썹 펌 2회차", "바짝 올리는 뷰러컬"],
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
    tags: ["대체공휴일 방문", "어깨 결림 집중"],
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
    tags: ["파츠 재고 확인", "디자인 상담"],
    note: "디자인 상담 및 재고 확인 중",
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
    tags: ["자연네일 유지 희망"],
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
    tags: ["시럽 그라데이션 선호"],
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
    tags: ["알러지 주의", "글루 패치테스트"],
    note: "이전 시술 알러지 이력 확인 필요",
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
    tags: ["웨딩 D-3", "화려한 스톤아트", "VIP"],
    note: "토요일 예비신부님 시술, 촬영용 최고급 스와로브스키 사용",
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
    tags: ["토요일 주말", "내성발톱 조심"],
    note: "오른쪽 엄지발가락 내성발톱 통증 주의",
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
    tags: ["큐티클 연약함 주의"],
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
    tags: ["피치 톤 선호", "단골"],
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
    tags: ["도착 시간 유동적", "야근 가능성"],
    note: "18:00~18:30 중 도착 시간 조율 중",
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
    tags: ["VIP 단골", "리프팅 앰플 요청"],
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
    tags: ["토요일 피크", "동시 시술 확인 필요"],
    note: "동시 시술 가능 여부 확인 필요",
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
    tags: ["화이트 딥프렌치"],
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
    tags: ["손톱 휴식기", "영양제 추천"],
  },
];

export const conversationStages = [
  "문의",
  "예약 의사",
  "조건 조율",
  "원장 확인",
  "예약 완료",
] as const;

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
        text: "확인했습니다. 신규 고객이라 예약금 안내가 필요해 원장님 확인 후 알려드릴게요.",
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
