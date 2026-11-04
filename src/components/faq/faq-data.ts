export interface FaqItem {
  id: string;
  indexStr: string;
  category: "intro" | "admin-ai" | "operation" | "integration";
  categoryLabel: string;
  badge: string;
  badgeTone: "emerald" | "blue" | "amber" | "zinc";
  q: string;
  summary: string;
  content: string[];
  hasInteractiveSimulator?: boolean;
}

export const FAQ_CATEGORIES = [
  { id: "all", label: "전체 질문", count: 9 },
  { id: "intro", label: "서비스 소개", count: 3 },
  { id: "admin-ai", label: "원장님 전담 파트너", count: 2 },
  { id: "operation", label: "운영 및 안심 정책", count: 3 },
  { id: "integration", label: "외부 연동", count: 1 },
] as const;

export const FAQ_DATA: FaqItem[] = [
  {
    id: "service-intro",
    indexStr: "01",
    category: "intro",
    categoryLabel: "서비스 소개",
    badge: "예약 전담 파트너",
    badgeTone: "emerald",
    q: "CheckOn은 어떤 서비스인가요?",
    summary:
      "고객 문의 응대부터 예약 조건 조율, 최종 접수까지 사장님을 돕는 전담 업무 파트너입니다.",
    content: [
      "CheckOn은 고객 문의 응대부터 예약 조건 조율, 예약 접수까지 도와주는 전담 파트너입니다.",
      "원장님이 시술이나 다른 업무에 집중하는 동안 고객 문의에 응답하고, 예약에 필요한 내용을 확인해 예약이 진행되도록 돕습니다. 반복되는 응대와 예약 조율에 쓰는 시간을 줄여 원장님이 본업에 더 집중할 수 있도록 하는 것이 목표입니다.",
    ],
  },
  {
    id: "target-shops",
    indexStr: "02",
    category: "intro",
    categoryLabel: "서비스 소개",
    badge: "1인샵 & 소규모 매장",
    badgeTone: "emerald",
    q: "어떤 사업장에서 사용할 수 있나요?",
    summary:
      "시술 중 메시지 확인이 어려운 네일·속눈썹·피부관리 등 1인샵부터 소규모 예약제 매장에 최적화되어 있습니다.",
    content: [
      "CheckOn은 네일·속눈썹·피부관리 등 예약 기반 업종의 1인 사업장부터 직원이 있는 소규모 사업장까지 활용할 수 있도록 개발하고 있습니다.",
      "고객 문의가 잦거나 업무 중 메시지에 답하기 어렵고, 예약 시간과 서비스 조건을 일일이 조율하느라 번거로움을 느끼는 사업장에 적합합니다.",
    ],
  },
  {
    id: "diff-traditional",
    indexStr: "03",
    category: "intro",
    categoryLabel: "서비스 소개",
    badge: "조율 자동화 차별점",
    badgeTone: "blue",
    q: "기존 예약 프로그램과 무엇이 다른가요?",
    summary:
      "단순히 일정을 기록하는 캘린더를 넘어, 예약 확정 전 가장 번거로운 '고객 대화와 조건 조율'을 직접 해결합니다.",
    content: [
      "기존 예약 프로그램이 예약 정보를 등록하고 관리하는 데 초점을 둔다면, CheckOn은 예약이 성사되기까지 필요한 고객 응대와 조건 조율을 줄이는 것에 초점을 둡니다.",
      "단순히 문의에 답하는 데 그치지 않고, 고객이 원하는 서비스와 날짜·시간 등 예약에 필요한 내용을 확인해 실제 예약 접수까지 이어지도록 돕습니다.",
    ],
  },
  {
    id: "why-checkon",
    indexStr: "04",
    category: "admin-ai",
    categoryLabel: "원장님 전담 파트너",
    badge: "학습 없는 자연어",
    badgeTone: "emerald",
    q: "왜 CheckOn이 필요한가요?",
    summary:
      "복잡한 메뉴나 사용법을 따로 배울 필요 없이, 평소 대화하듯 질문하고 원하는 정보를 즉시 확인합니다.",
    content: [
      "새로운 업무 프로그램을 도입하면 기능과 메뉴를 익히고, 복잡한 설정과 사용 방법을 배우는 데에도 시간과 노력이 필요합니다.",
      "CheckOn은 이러한 번거로움까지 줄이고자 합니다. 고객 응대뿐 아니라 관리자 페이지에도 자연스러운 대화 방식을 적용해, 필요한 정보를 복잡한 메뉴에서 일일이 찾는 대신 평소 말하듯 질문하고 확인할 수 있는 환경을 제공합니다.",
      "원장님이 새로운 프로그램을 익히는 데 시간을 쓰기보다, 익숙하고 간단한 방식으로 업무를 처리할 수 있도록 하는 것이 CheckOn의 방향입니다.",
    ],
  },
  {
    id: "admin-ai-queries",
    indexStr: "05",
    category: "admin-ai",
    categoryLabel: "원장님 전담 파트너",
    badge: "⚡ 실시간 질의 시뮬레이터",
    badgeTone: "blue",
    q: "관리자 페이지에서 체크온으로 어떤 일을 할 수 있나요?",
    summary:
      "“오늘 예약자 알려줘”, “내일 몇 건이야?” 등 자연어로 묻기만 하면 체크온이 의도를 분석해 필요한 정보를 찾아 안내합니다.",
    hasInteractiveSimulator: true,
    content: [
      "예를 들어 관리자 페이지에서 다음과 같이 질문하는 방식입니다.",
      "체크온이 질문의 의도를 파악해 관련 예약 정보를 찾아 안내하는 방식으로, 원장님이 필요한 정보를 더 빠르고 편리하게 확인할 수 있도록 돕는 것이 목표입니다. 실제로 제공되는 질문과 기능은 예약 데이터 연동 및 개발 범위에 따라 달라질 수 있습니다.",
    ],
  },
  {
    id: "shop-rules",
    indexStr: "06",
    category: "operation",
    categoryLabel: "운영 및 안심 정책",
    badge: "매장별 기준 반영",
    badgeTone: "zinc",
    q: "우리 사업장의 메뉴와 운영 규칙도 반영할 수 있나요?",
    summary:
      "매장의 서비스 메뉴, 시술 가격, 소요 시간, 운영 시간 규칙을 그대로 탑재하여 일관되게 응대합니다.",
    content: [
      "서비스 메뉴와 가격, 소요 시간, 운영 시간 등 사업장별 정보를 바탕으로 고객을 안내하는 방식입니다.",
      "사업장별 운영 기준에 맞춘 응대를 통해 원장님이 매번 같은 내용을 설명하거나 예약 조건을 직접 확인해야 하는 번거로움을 줄이고자 합니다.",
    ],
  },
  {
    id: "safety-discount",
    indexStr: "07",
    category: "operation",
    categoryLabel: "운영 및 안심 정책",
    badge: "안전 통제 기준",
    badgeTone: "amber",
    q: "체크온이 임의로 할인하거나 예약을 확정하지는 않나요?",
    summary:
      "체크온은 독단적으로 결정하지 않습니다. 정해진 규칙 내 기준만 처리하며 판단이 필요한 사항은 원장님께 안내합니다.",
    content: [
      "CheckOn은 모든 상황을 독단적으로 결정하는 방식이 아닙니다. 등록된 정보와 운영 규칙을 기준으로 응대하고, 정해진 기준에 따라 처리할 수 있는 예약은 진행하며 별도 판단이 필요한 상황은 원장님이 확인할 수 있도록 구분하는 방향으로 설계하고 있습니다.",
    ],
  },
  {
    id: "exception-handling",
    indexStr: "08",
    category: "operation",
    categoryLabel: "운영 및 안심 정책",
    badge: "예외 상황 즉시 알림",
    badgeTone: "amber",
    q: "혼자 판단하기 어려운 예외 상황은 어떻게 처리하나요?",
    summary:
      "할인 예외나 특이 요청은 전체 대화 맥락과 확인 사유를 정리해 원장님께 즉시 알림을 발송합니다.",
    content: [
      "할인 예외 요청이나 등록된 규칙만으로 판단하기 어려운 문의가 발생하면, 원장님께 알림을 보내 확인을 요청하는 방식으로 구현할 계획입니다.",
      "필요한 대화 내용과 확인 사유를 함께 전달해 원장님이 상황을 다시 파악하는 수고를 줄이고, 원장님의 판단이 필요한 일에 집중할 수 있도록 돕는 것이 목표입니다.",
    ],
  },
  {
    id: "naver-integration",
    indexStr: "09",
    category: "integration",
    categoryLabel: "외부 연동",
    badge: "연동 개발 검토 중",
    badgeTone: "zinc",
    q: "네이버 플레이스와 연동할 수 있나요?",
    summary:
      "네이버 플레이스 및 네이버 예약과의 지원 범위와 연동 방식을 현재 면밀히 검토하고 있습니다.",
    content: [
      "네이버 플레이스 및 네이버 예약과의 연동 가능 여부와 지원 범위는 현재 검토 중입니다. 연동 방식과 실제 제공할 수 있는 기능이 확정되면 별도로 안내해 드리겠습니다.",
    ],
  },
];

export const SIMULATOR_QUESTIONS = [
  {
    id: "q1",
    label: "오늘 예약자 명단",
    query: "오늘 예약자 명단 알려줘.",
    answer:
      "원장님, 오늘 예약은 총 5건입니다.\n\n• 10:00 김○○님 (젤 네일 - 기본케어 포함)\n• 13:00 박○○님 (젤 제거 + 신규 젤)\n• 15:30 이○○님 (속눈썹 연장 - 원장 확인 필요)\n• 17:30 정○○님 (속눈썹 연장)\n• 19:00 최○○님 (네일 아트 & 파츠)\n\n현재 15:30 예약 건에 대한 원장님 확인이 필요합니다.",
    tag: "예약자 목록",
  },
  {
    id: "q2",
    label: "내일 예약 건수",
    query: "내일 예약은 몇 건이야?",
    answer:
      "내일(수요일)은 총 4건의 예약이 확정되어 있습니다.\n\n• 11:00 (오전 1건)\n• 14:00, 16:30, 18:00 (오후 3건)\n\n내일 오전 10시 타임과 15시 타임은 현재 비어 있어 추가 예약 문의 조율이 가능합니다.",
    tag: "일정 집계",
  },
  {
    id: "q3",
    label: "이번 주 취소 현황",
    query: "이번 주 취소된 예약 알려줘.",
    answer:
      "이번 주 취소(노쇼 방지 취소 포함) 건은 총 1건입니다.\n\n• 9/28 (일) 14:00 강○○님 (개인 사정으로 전날 18시 취소 접수)\n• 해당 시간대는 당일 대기 중이던 고객님으로 대체 배정 완료되었습니다.",
    tag: "취소 내역",
  },
  {
    id: "q4",
    label: "오늘 남은 가능 시간",
    query: "오늘 예약 가능한 시간이 있어?",
    answer:
      "오늘 남은 시술 가능 시간 슬롯은 다음과 같습니다.\n\n• 16:30 ~ 17:30 (1시간 시술 가능)\n• 20:00 이후 야간 타임\n\n현재 고객 문의 시 해당 시간대를 우선으로 체크온이 안내하고 있습니다.",
    tag: "실시간 슬롯",
  },
] as const;
