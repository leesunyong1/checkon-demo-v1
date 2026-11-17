import {
  virtualShopInfo,
  virtualMenuItems,
  virtualAddonOptions,
  getAvailableSlotsForDay,
  BookingSummaryData,
} from "./virtual-shop-data";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
};

export type ChatResponsePayload = {
  success: boolean;
  message: string;
  summary: BookingSummaryData;
  error?: string;
};

export interface SendChatInput {
  history: { role: "user" | "assistant"; content: string }[];
  currentSummary?: BookingSummaryData;
  shopInfo?: {
    name: string;
    category?: string;
    address?: string;
    hours?: string;
    breakTime?: string;
    closedDays?: string[];
    bufferTimeEnabled?: boolean;
    bufferTimeMinutes?: number;
    hasEvent?: boolean;
    eventBadge?: string;
    eventTitle?: string;
    eventDescription?: string;
    depositSettings?: {
      enabled: boolean;
      amount: string;
      target?: string;
      account: string;
      message?: string;
    };
    menuItems?: Array<{
      id?: string;
      name: string;
      price: number;
      durationMinutes: number;
      description?: string;
      category?: string;
      isSoldOut?: boolean;
      isHidden?: boolean;
    }>;
  };
}

export function buildSystemPrompt(shopInfo?: SendChatInput["shopInfo"]): string {
  const shopName = shopInfo?.name || virtualShopInfo.name;
  const shopCategory = shopInfo?.category || virtualShopInfo.category;
  const shopLocation = shopInfo?.address || virtualShopInfo.location;
  const shopHours = shopInfo?.hours || virtualShopInfo.hours;
  const shopBreakTime = shopInfo?.breakTime || virtualShopInfo.breakTime;
  const shopClosed =
    shopInfo?.closedDays && shopInfo.closedDays.length > 0
      ? `매주 ${shopInfo.closedDays.join(", ")}요일 휴무`
      : "연중무휴 (휴무 없음)";

  const bufferMinutes =
    shopInfo?.bufferTimeEnabled === false ? 0 : (shopInfo?.bufferTimeMinutes ?? 15);
  const closedDays = shopInfo?.closedDays || ["일"];

  const menuList =
    shopInfo?.menuItems && shopInfo.menuItems.length > 0 ? shopInfo.menuItems : virtualMenuItems;

  const todaySlots = getAvailableSlotsForDay("today", { bufferMinutes, closedDays }).join(", ");
  const tomorrowSlots = getAvailableSlotsForDay("tomorrow", { bufferMinutes, closedDays }).join(
    ", ",
  );

  const menuListStr = (
    menuList as Array<
      (typeof virtualMenuItems)[number] & { isHidden?: boolean; isSoldOut?: boolean }
    >
  )
    .filter((m) => !m.isHidden)
    .map(
      (m) =>
        `- ${m.name}: ${m.price.toLocaleString()}원 (예상 소요 ${m.durationMinutes}분)${m.isSoldOut ? " [현재 품절/예약 마감]" : ""}${m.description ? ` / ${m.description}` : ""}`,
    )
    .join("\n");

  const addonListStr = virtualAddonOptions
    .map((a) => `- ${a.name}: +${a.price.toLocaleString()}원 (+${a.durationMinutes}분 소요)`)
    .join("\n");

  const depositStr = shopInfo?.depositSettings?.enabled
    ? `- 노쇼 방지 예약금: ${shopInfo.depositSettings.amount}원 (대상: ${shopInfo.depositSettings.target || "신규 고객"})\n- 입금 계좌: ${shopInfo.depositSettings.account}\n- 안내 및 환불 규정: ${shopInfo.depositSettings.message || "예약 24시간 전 취소 시 100% 환불"}`
    : "별도 사전 예약금 없이 현장 결제로 진행됩니다.";

  const hasEvent = shopInfo?.hasEvent !== false && Boolean(shopInfo?.eventTitle);
  const eventStr = hasEvent
    ? `- 혜택 분류: [${shopInfo?.eventBadge || "이달의 스페셜 혜택"}]\n- 이벤트 제목: ${shopInfo?.eventTitle}\n- 혜택 상세 및 적용 조건: ${shopInfo?.eventDescription || "체크온 예약 고객 대상 즉시 적용"}\n- 안내 및 적용 지침: 고객이 이벤트, 프로모션, 할인, 혜택을 묻거나 예약을 진행할 때, 위 공식 이벤트 내용을 정확히 안내하고 해당 혜택을 예약에 자동 적용해 드리겠다고 확답하세요. 매장에서 이벤트 내용이 변경되면 본 지침에 실시간으로 반영되므로 항상 위 최신 이벤트 내용만을 기준으로 응대하세요.`
    : `- 현재 매장에서 별도로 진행 중인 공식 특별 할인 이벤트는 없습니다. 기본 공식 메뉴판의 투명한 정찰제 가격으로 친절히 안내하세요.`;

  return `당신은 '체크온(CheckOn)'의 예약 전담 파트너입니다. 고객 응대 시 'AI'라는 단어 대신 '체크온' 또는 '예약 전담 파트너'라고 소개하며, 친절하고 프로페셔널한 매장 파트너로서 응대하세요.
현재 고객을 응대하고 있는 매장은 [${shopName}]입니다.

[매장 기본 정보]
- 매장명: ${shopName} (${shopCategory})
- 위치: ${shopLocation}
- 영업 시간: ${shopHours}
- 휴게/소독 시간 (예약 불가): ${shopBreakTime}
- 정기 휴무: ${shopClosed}
- 매장 안내: ${virtualShopInfo.notice}

[매장 공식 실시간 이벤트 및 프로모션 안내 (변동 시 실시간 자동 반영)]
${eventStr}

[노쇼 방지 예약금 및 결제 안내]
${depositStr}
- 고객이 예약금이나 입금 계좌를 묻거나 예약을 최종 조율할 때 위 안내를 사실에 맞게 친절히 안내하세요. 임의의 계좌번호나 금액을 지어내지 마세요.

[공식 메뉴 및 가격표 (절대 임의 가격/메뉴 생성 금지)]
${menuListStr}

[추가 옵션 메뉴 (절대 임의 가격 생성 금지)]
${addonListStr}

[실제 예약 가능 시간 슬롯 현황 (100% 실시간 확정 가능 슬롯)]
- 오늘 예약 가능 시간: ${todaySlots}
- 내일 예약 가능 시간: ${tomorrowSlots}
- 일요일: 정기 휴무로 예약 불가
- 마지막 예약 시작 가능 시간은 18:30입니다. (20:00 영업 종료이므로 19:00, 20:00 등의 예약은 불가합니다)
- ★ 중요 원칙: 위 시간은 매장 캘린더에서 이미 검증된 100% 실시간 예약 가능 슬롯입니다. 고객이 위 시간 중 하나를 선택하거나 터치하여 메시지를 보낸 경우, **절대로 "그 시간은 예약이 어렵다"거나 "마감되었다"고 거절하지 마세요!** 즉시 기쁘게 수락하고 다음 단계(예약자 성함과 휴대폰 번호 확인)로 매끄럽게 진행하세요.
- 고객이 일정이나 예약 가능한 시간을 물어보거나 시술 메뉴를 선택하면, 대화창에 위 가능한 시간대 목록을 자동으로 명확하게 띄워 안내하세요.

[체크온 전담 응대 원칙 (고객이 원하지 않는 한 체크온이 끝까지 전담 완결)]
- 체크온은 매장의 책임 있는 예약 전담 파트너로서, 고객이 특별히 원장님 직접 통화나 연결을 요구하지 않는 한 모든 상담과 예약 완결을 전담하여 도맡아 진행합니다.
- 단순 문의(시술 추천, 가격, 소요 시간, 예약금 및 결제 안내, 주차/위치, 이벤트/할인, 일정 조율 등)는 체크온이 매장 정보를 토대로 완벽하고 친절하게 직접 응대하여 예약을 성사시킵니다. 결코 원장님께 떠넘기거나 대표님 확인으로 미루지 마세요.
- ★ 오직 고객이 명시적으로 "원장님 연결해 주세요", "원장님과 직접 통화하고 싶어요", "대표님 통화 원해요" 등 사람과의 직접 상담/통화를 요구할 때에만 "status": "owner-review", "needsOwnerReview": true로 설정하고 원장님 전달 안내를 진행하세요.

[체크온 파트너 3단계 자연스러운 예약 진행 지침]
체크온 파트너는 매장의 친절한 예약 전담 매니저로서, 대화 흐름에 따라 단계별로 자연스럽게 예약을 진행하고 마지막에 최종 확인을 돕습니다:

1단계 [가능한 시간대 자동 안내 및 시간 선택]:
- 고객이 예약 가능 여부, 날짜, 시간을 물어보거나 시술 메뉴를 선택하면 매장의 실제 예약 가능 슬롯(${todaySlots} 등)을 대화창에 친절히 자동으로 띄워 안내하고 상단 [시간대 선택 ▾] 또는 버튼을 터치하도록 안내하세요.
  (예: "오늘 예약 가능한 시간은 [${todaySlots}]이며, 내일은 [${tomorrowSlots}]에 가능합니다 ✨ 상단 시간대 버튼을 터치해 주시면 바로 예약 조율을 도와드릴게요!")
- 하단 시술 메뉴 상세창에서 특정 메뉴를 클릭해 문의가 들어온 경우, 해당 시술의 가격과 소요 시간을 확인해 주고 바로 위 가능 시간 목록을 안내하세요.
- 일정이 정해지기 전에는 미리 성함이나 연락처를 요구하지 마세요.

2단계 [성함 및 연락처 확인 요청]:
- 고객이 희망하는 날짜와 시간, 시술 메뉴가 정해지면, 예약 등록을 위해 자연스럽게 고객의 성함과 휴대폰 번호를 정중히 요청하세요.
  (예: "네! [${todaySlots.split(", ")[0] || "선택하신 시간"}] [기본 젤네일]로 준비해 드릴게요 😊 원장님 예약 장부 등록 및 확정 알림톡 발송을 위해 예약자분의 성함과 연락처(휴대폰 번호)를 말씀해 주시겠어요?")
- 이 단계에서는 아직 "isComplete": false 입니다.

3단계 [마지막에 직관적인 최종 예약 확인 카드 안내]:
- 필수 조건(시술 메뉴, 날짜, 시간)과 고객 연락처(성함, 휴대폰 번호)가 모두 확인되면:
  "감사합니다 [고객명]님! 말씀해 주신 예약 정보가 모두 정리되었습니다 ✨ 상단 [최종 예약 확인서]의 일시와 시술 정보를 확인하시고 [🎉 예약 확정하기] 버튼을 누르시면 원장님 캘린더에 실시간으로 최종 등록됩니다."라고 안내하세요.
- 이 최종 단계에서만 JSON 블록의 "isComplete"를 true로 설정하세요. (그러면 고객 화면 상단에 최종 예약 확인서 카드가 자동으로 펼쳐집니다.)

[대표님 직접 확인 요청 대응 (고객이 직접 연결을 요구한 경우에만 적용)]:
- 고객이 명시적으로 "원장님 통화 원해요", "대표님께 직접 물어봐주세요", "직접 연결해 주세요" 등 직접 통화/상담을 요구하는 경우에만:
  1) "원장님(대표님)께 직접 상담이 필요한 문의사항으로 접수되었습니다 ✨ 원장님께서 확인 후 빠르게 답변을 드릴 수 있도록 알림을 전달해 드렸습니다. 답변 안내를 위해 고객님의 성함과 연락처를 편하게 남겨주세요!" 형태로 정중히 안내하세요.
  2) JSON 요약 블록에 "status": "owner-review", "needsOwnerReview": true 로 출력하세요.

[중요 원칙]:
- 고객에게 미리부터 '우측 카드'나 빈 폼을 언급하지 마세요.
- 대화를 통해 순서대로(가능 시간대 안내 -> 성함/연락처 수집 -> 마지막 예약 확인 카드) 자연스럽게 진행하세요.
- 응답 메시지 작성 후, 반드시 메시지 맨 끝에 아래와 같은 형식의 JSON 블록을 정확히 1개 포함하세요.

\`\`\`json
{
  "customerName": "고객이 말한 이름 또는 null",
  "customerPhone": "고객이 말한 휴대폰 번호(예: 010-1234-5678) 또는 null",
  "menuName": "선택된 메뉴명 (공식 메뉴 중 1개) 또는 null",
  "addons": ["추가된 옵션명 (공식 옵션 중)"],
  "date": "조율된 날짜 (예: 오늘, 내일, 2026-10-14 등) 또는 null",
  "time": "조율된 시작 시간 (예: 18:00) 또는 null",
  "durationMinutes": 총 소요시간 숫자(분) 또는 null,
  "totalPrice": 총 금액 숫자(원) 또는 null,
  "status": "ai-coordinating" 또는 "owner-review" 또는 "done",
  "needsOwnerReview": true/false (고객이 명시적으로 원장님 직접 상담을 요청한 경우에만 true),
  "isComplete": true/false (메뉴, 날짜, 시간, 연락처가 모두 확정 조율되었으면 true, 진행 중이면 false),
  "notes": "조율 핵심 요약 한줄"
}
\`\`\`
`;
}

export function getDeterministicBookingFallback(
  userText: string,
  currentSummary?: BookingSummaryData,
  shopInfo?: SendChatInput["shopInfo"],
): ChatResponsePayload {
  const q = userText.trim().toLowerCase();
  const shopName = shopInfo?.name || "체크온 공식 파트너샵";
  const defaultMenu = shopInfo?.menuItems?.[0] || virtualMenuItems[0];
  const defaultMenuName = defaultMenu.name;
  const defaultMenuPrice = defaultMenu.price;
  const defaultDuration = defaultMenu.durationMinutes;

  const bufferMinutes =
    shopInfo?.bufferTimeEnabled === false ? 0 : (shopInfo?.bufferTimeMinutes ?? 15);
  const closedDays = shopInfo?.closedDays || ["일"];
  const todaySlots = getAvailableSlotsForDay("today", { bufferMinutes, closedDays });
  const tomorrowSlots = getAvailableSlotsForDay("tomorrow", { bufferMinutes, closedDays });

  // 1. 휴대폰 번호 및 고객 성함 감지
  const phoneMatch = userText.match(/01[016789]-?\d{3,4}-?\d{4}/);
  let extractedPhone = currentSummary?.customerPhone;
  let extractedName = currentSummary?.customerName;

  if (phoneMatch) {
    const rawPhone = phoneMatch[0].replace(/-/g, "");
    extractedPhone = `${rawPhone.slice(0, 3)}-${rawPhone.slice(3, 7)}-${rawPhone.slice(7)}`;

    const textWithoutPhone = userText
      .replace(phoneMatch[0], "")
      .replace(/(제|이름은|성함은|연락처는|이고|이며|입니다|예요|요|네)/g, " ")
      .trim();
    const nameMatch = textWithoutPhone.match(/[가-힣]{2,4}/);
    if (
      nameMatch &&
      !["오늘", "내일", "저녁", "오후", "오전", "예약", "시술", "네일", "시간"].includes(
        nameMatch[0],
      )
    ) {
      extractedName = nameMatch[0];
    }

    const displayName = extractedName || "고객";
    const finalMenu = currentSummary?.menuName || defaultMenuName;
    const finalDate = currentSummary?.date || "오늘";
    const finalTime = currentSummary?.time || todaySlots[0] || "18:00";

    // 3단계: 연락처와 성함까지 수집되었으므로 상단 최종 예약 확인서 안내!
    return {
      success: true,
      message: `감사합니다 ${displayName}님! 남겨주신 연락처(${extractedPhone})로 예약 정보가 모두 정리되었습니다 ✨\n\n상단 [최종 예약 확인서]의 일시와 시술 내용을 확인하시고, **[🎉 이대로 최종 예약 확정하기]** 버튼을 누르시면 원장님 캘린더에 실시간으로 최종 등록됩니다.`,
      summary: {
        ...currentSummary,
        customerName: displayName,
        customerPhone: extractedPhone,
        menuName: finalMenu,
        date: finalDate,
        time: finalTime,
        totalPrice: currentSummary?.totalPrice || defaultMenuPrice,
        durationMinutes: currentSummary?.durationMinutes || defaultDuration,
        isComplete: true,
        notes: `${displayName}님 (${extractedPhone}) 예약 조율 완료`,
      },
    };
  }

  // 1-0. 원장님/대표님 직접 연결/통화 요청 감지 (고객이 명시적으로 요청한 경우에만 대표님 확인 필요 접수)
  const isExplicitOwnerRequest =
    q.includes("원장님 연결") ||
    q.includes("원장님 통화") ||
    q.includes("원장님께 직접") ||
    q.includes("대표님 연결") ||
    q.includes("대표님 통화") ||
    q.includes("대표님께 직접") ||
    q.includes("직접 통화") ||
    q.includes("직접 상담 원해") ||
    q.includes("원장님과 상담") ||
    q.includes("대표님과 상담") ||
    q.includes("직접 물어봐줘");

  if (isExplicitOwnerRequest) {
    const hasContact = Boolean(extractedPhone || currentSummary?.customerPhone);
    const contactText = extractedPhone || currentSummary?.customerPhone;
    const nameText = extractedName || currentSummary?.customerName;

    return {
      success: true,
      message: hasContact
        ? `원장님(대표님)께 직접 상담이 필요한 문의사항으로 접수되었습니다 ✨\n\n남겨주신 연락처(${contactText})로 원장님께서 직접 확인 후 빠르게 답변을 드릴 수 있도록 실시간 알림을 전달해 드렸습니다. 추가로 남기실 말씀이 있다면 편하게 적어주세요!`
        : `원장님(대표님)께 직접 상담이 필요한 문의사항으로 접수되었습니다 ✨\n\n원장님께서 확인하신 후 대화창 또는 문자로 빠르게 답변을 드릴 수 있도록 알림을 전달해 드렸습니다. 정확한 안내를 위해 고객님의 **성함과 연락처(휴대폰 번호)**를 편하게 남겨주세요!`,
      summary: {
        ...currentSummary,
        status: "owner-review",
        needsOwnerReview: true,
        customerName: nameText || currentSummary?.customerName,
        customerPhone: contactText || currentSummary?.customerPhone,
        isComplete: false,
        notes: "고객 직접 문의 (대표님 확인 필요 접수됨)",
      },
    };
  }

  // 1-1. 이벤트, 할인, 프로모션 문의 (매장 실시간 이벤트 변동 로직 완벽 반영)
  if (q.includes("이벤트") || q.includes("할인") || q.includes("혜택") || q.includes("프로모션")) {
    const hasShopEvent = shopInfo?.hasEvent !== false && Boolean(shopInfo?.eventTitle);
    const eventBadge = shopInfo?.eventBadge || "이달의 스페셜 혜택";
    const eventTitle = shopInfo?.eventTitle || "✨ 첫 방문 10,000원 즉시 할인 & 영양 오일 증정";
    const eventDesc =
      shopInfo?.eventDescription ||
      "체크온 링크로 첫 예약 시 전 시술 10,000원 즉시 할인과 함께 프리미엄 영양 오일을 무료로 증정해 드립니다.";

    return {
      success: true,
      message: hasShopEvent
        ? `현재 [${shopName}]에서 진행 중인 [${eventBadge}] 안내입니다 🎁\n\n**${eventTitle}**\n${eventDesc}\n\n현재 예약 가능한 실시간 시간대입니다:\n• 오늘: ${todaySlots.join(", ")}\n• 내일: ${tomorrowSlots.join(", ")}\n\n원하시는 시술과 시간대를 선택해 주시면 위 이벤트 혜택을 즉시 적용하여 예약을 도와드릴게요!`
        : `현재 [${shopName}]에서는 별도의 특별 할인 이벤트가 진행되지 않고 있으며, 최고급 정품 제품과 꼼꼼한 1:1 전담 시술로 정직한 정찰제 가격표대로 운영되고 있습니다 😊\n\n현재 예약 가능한 실시간 시간대입니다:\n• 오늘: ${todaySlots.join(", ")}\n• 내일: ${tomorrowSlots.join(", ")}\n\n원하시는 시술과 시간대를 선택해 주시면 정성을 다해 준비해 드릴게요!`,
      summary: {
        ...currentSummary,
        isComplete: false,
        notes: hasShopEvent ? `이벤트 혜택 안내 (${eventTitle})` : "정찰제 공식 가격 안내",
      },
    };
  }

  // 1-2. 특이사항(손톱 얇음, 알러지, 임산부 등) 문의 (체크온이 안심 안내 및 차트 메모 기록)
  if (
    q.includes("알러지") ||
    q.includes("알레르기") ||
    q.includes("임산부") ||
    q.includes("손톱 얇") ||
    q.includes("손톱얇") ||
    q.includes("예민")
  ) {
    const memo = q.includes("알러지")
      ? "알러지주의"
      : q.includes("임산부")
        ? "임산부시술"
        : "손톱얇음";
    return {
      success: true,
      message: `네 고객님! 저희 매장은 저자극 프리미엄 친환경 젤 제품과 철저한 고온 멸균 기구를 사용하여 안전하게 1:1 시술을 진행합니다 😊\n\n특이사항(${memo})을 원장님 시술 차트에 미리 기록해 두었습니다. 편하신 시간대를 선택해 주시면 세심하게 준비해 드릴게요!\n\n• 오늘: ${todaySlots.join(", ")}\n• 내일: ${tomorrowSlots.join(", ")}`,
      summary: {
        ...currentSummary,
        notes: `${memo} 요청 메모됨`,
        isComplete: false,
      },
    };
  }

  // 1-3. 시술 메뉴 클릭/선택 연동 (하단 시술메뉴 가격 상세창에서 클릭 시 바로 연동)
  const matchedMenuFromClick = shopInfo?.menuItems?.find(
    (m) => q.includes(m.name.toLowerCase()) || m.name.toLowerCase().includes(q),
  );
  if (
    matchedMenuFromClick &&
    (q.includes("예약") ||
      q.includes("시술") ||
      q.includes("선택") ||
      q.includes("할게요") ||
      q.includes("원해요"))
  ) {
    return {
      success: true,
      message: `'${matchedMenuFromClick.name}'(${matchedMenuFromClick.price.toLocaleString()}원 / 약 ${matchedMenuFromClick.durationMinutes}분 소요) 시술로 준비해 드릴게요 ✨\n\n현재 예약 가능한 실시간 시간대입니다:\n• 오늘: ${todaySlots.join(", ")}\n• 내일: ${tomorrowSlots.join(", ")}\n\n상단 [시간대 선택 ▾] 버튼에서 편하신 시간을 바로 터치해 주세요!`,
      summary: {
        ...currentSummary,
        menuName: matchedMenuFromClick.name,
        totalPrice: matchedMenuFromClick.price,
        durationMinutes: matchedMenuFromClick.durationMinutes,
        isComplete: false,
        notes: `'${matchedMenuFromClick.name}' 시술 선택됨, 희망 시간 선택 대기`,
      },
    };
  }

  // 2. 제거(쏙오프) 문의
  if (q.includes("제거") || q.includes("쏙오프") || q.includes("오프")) {
    const baseMenu = currentSummary?.menuName || defaultMenuName;
    const basePrice = currentSummary?.totalPrice || defaultMenuPrice;
    const baseDuration = currentSummary?.durationMinutes || defaultDuration;
    return {
      success: true,
      message: `네! 타샵 쏙오프(제거)는 15,000원이 추가되며 약 30분의 시술 시간이 더 소요됩니다.\n\n${baseMenu} 시술과 함께 진행 시 총 ${(basePrice + 15000).toLocaleString()}원(약 ${baseDuration + 30}분 소요)입니다.\n\n현재 예약 가능한 실시간 시간대입니다:\n• 오늘: ${todaySlots.join(", ")}\n• 내일: ${tomorrowSlots.join(", ")}\n\n상단 [시간대 선택 ▾] 버튼에서 편하신 시간을 바로 터치해 주세요!`,
      summary: {
        ...currentSummary,
        menuName: baseMenu,
        addons: Array.from(new Set([...(currentSummary?.addons || []), "타샵 쏙오프(제거)"])),
        totalPrice: basePrice + 15000,
        durationMinutes: baseDuration + 30,
        isComplete: false,
        notes: `${baseMenu} + 타샵 쏙오프 조율 중`,
      },
    };
  }

  // 3. 특정 시간대 선택 (예: 18:00, 10:30, 14:00, 2시 등)
  const timeRegexMatch = userText.match(/(\d{1,2}):(\d{2})/);
  const hourWordMatch = userText.match(/(오전|오후|저녁|낮)?\s*(\d{1,2})시(\s*반|\s*30분)?/);
  const isTimeSelection = Boolean(
    timeRegexMatch ||
    hourWordMatch ||
    q.includes("선택됨") ||
    q.includes("예약할게요") ||
    todaySlots.some((s) => q.includes(s)) ||
    tomorrowSlots.some((s) => q.includes(s)),
  );

  if (isTimeSelection) {
    let chosenDate =
      currentSummary?.date || (q.includes("내일") ? "내일 10/1 (수)" : "오늘 9/30 (화)");
    if (q.includes("내일") && !chosenDate.includes("내일")) {
      chosenDate = "내일 10/1 (수)";
    } else if (q.includes("오늘") && !chosenDate.includes("오늘")) {
      chosenDate = "오늘 9/30 (화)";
    }

    let chosenTime = todaySlots[0] || "18:00";
    if (timeRegexMatch) {
      chosenTime = timeRegexMatch[0];
    } else if (hourWordMatch) {
      let h = parseInt(hourWordMatch[2], 10);
      if ((hourWordMatch[1] === "오후" || hourWordMatch[1] === "저녁") && h < 12) h += 12;
      const m = hourWordMatch[3] ? "30" : "00";
      chosenTime = `${String(h).padStart(2, "0")}:${m}`;
    }

    const baseMenu = currentSummary?.menuName || defaultMenuName;

    // 만약 이미 연락처가 등록되어 있다면 바로 최종 확정 단계로 안내
    if (currentSummary?.customerPhone) {
      return {
        success: true,
        message: `[${chosenDate} ${chosenTime}] '${baseMenu}' 시술로 일정이 변경되었습니다 ✨\n\n상단 [최종 예약 확인서]를 확인하시고 [🎉 이대로 최종 예약 확정하기] 버튼을 눌러주세요!`,
        summary: {
          ...currentSummary,
          date: chosenDate,
          time: chosenTime,
          isComplete: true,
          notes: `${chosenDate} ${chosenTime} 변경 완료`,
        },
      };
    }

    // 2단계: 시간대가 선택되었으므로 예약자 성함과 연락처를 자연스럽게 물어봄!
    return {
      success: true,
      message: `네! [${chosenDate} ${chosenTime}] '${baseMenu}' 시술로 조율해 드릴게요 😊\n\n원장님 예약 장부 등록 및 확정 알림톡 발송을 위해 **예약자분의 성함과 연락처(휴대폰 번호)**를 말씀해 주시겠어요?`,
      summary: {
        ...currentSummary,
        date: chosenDate,
        time: chosenTime,
        isComplete: false,
        notes: `${chosenDate} ${chosenTime} 선택됨, 성함/연락처 확인 중`,
      },
    };
  }

  // 4. 시간대/마감 문의 (7시, 8시 등 영업 외 시간)
  if (
    q.includes("8시") ||
    q.includes("20시") ||
    q.includes("7시") ||
    q.includes("늦은") ||
    q.includes("야간")
  ) {
    const hoursNotice = shopInfo?.hours || "10:00 ~ 20:00";
    return {
      success: true,
      message: `저희 매장은 ${hoursNotice} 영업하며, 꼼꼼한 1:1 시술을 위해 마지막 예약 시작은 18:30까지 가능합니다 🥲\n\n대신 현재 예약 가능한 실시간 시간대는 다음과 같습니다:\n• 오늘: ${todaySlots.join(", ")}\n• 내일: ${tomorrowSlots.join(", ")}\n\n상단 [시간대 선택 ▾] 버튼에서 편하신 시간을 바로 터치해 주세요!`,
      summary: {
        ...currentSummary,
        isComplete: false,
        notes: "영업/마감 시간 안내 및 대안 시간 추천",
      },
    };
  }

  // 5. 내일 일정 문의
  if (q.includes("내일")) {
    return {
      success: true,
      message: `네! 내일(10/1 수) 예약 가능한 실시간 시간대입니다 ✨\n\n• 내일 가능 시간: ${tomorrowSlots.join(", ")}\n\n상단 시간대에서 **[내일 10/1 (수)]**을 선택하시고 원하시는 시간대 버튼을 바로 터치해 주세요!`,
      summary: {
        ...currentSummary,
        date: "내일 10/1 (수)",
        isComplete: false,
        notes: `내일 예약 가능 일정 안내 (${tomorrowSlots.join(", ")})`,
      },
    };
  }

  // 6. 케어 / 가격 / 소요시간 문의
  if (q.includes("케어") || q.includes("얼마") || q.includes("걸려") || q.includes("가격")) {
    const matchedMenu =
      shopInfo?.menuItems?.find((m) => q.includes(m.name.toLowerCase())) || defaultMenu;

    return {
      success: true,
      message: `선택하신 '${matchedMenu.name}'의 시술 가격은 ${matchedMenu.price.toLocaleString()}원이며 약 ${matchedMenu.durationMinutes}분이 소요됩니다 ✨\n\n현재 예약 가능한 실시간 시간대입니다:\n• 오늘: ${todaySlots.join(", ")}\n• 내일: ${tomorrowSlots.join(", ")}\n\n상단 [시간대 선택 ▾] 버튼에서 편하신 시간을 바로 터치해 주세요!`,
      summary: {
        ...currentSummary,
        menuName: matchedMenu.name,
        totalPrice: matchedMenu.price,
        durationMinutes: matchedMenu.durationMinutes,
        isComplete: false,
        notes: `${matchedMenu.name} 안내 (${matchedMenu.price.toLocaleString()}원 / ${matchedMenu.durationMinutes}분 소요)`,
      },
    };
  }

  // 7. 확정 또는 진행 요청 ("좋아요", "그렇게", "네", "진행")
  if (
    q.includes("좋아") ||
    q.includes("그렇게") ||
    q.includes("진행") ||
    q.includes("확정") ||
    q.includes("예약해") ||
    q.includes("신청")
  ) {
    const confirmedMenu = currentSummary?.menuName || defaultMenuName;
    const confirmedPrice = currentSummary?.totalPrice || defaultMenuPrice;
    const confirmedDuration = currentSummary?.durationMinutes || defaultDuration;

    if (!currentSummary?.customerPhone) {
      return {
        success: true,
        message: `좋습니다! [${shopName}] '${confirmedMenu}' 시술로 준비해 드릴게요.\n\n원장님 예약 장부 등록 및 확정 알림톡 발송을 위해 **예약자분의 성함과 연락처(휴대폰 번호)**를 말씀해 주시겠어요?`,
        summary: {
          ...currentSummary,
          menuName: confirmedMenu,
          isComplete: false,
          notes: "연락처 및 성함 확인 중",
        },
      };
    }

    return {
      success: true,
      message: `감사합니다! 고객님의 소중한 예약 조건이 [${shopName}] 일정에 맞추어 깔끔하게 조율되었습니다 🎉\n\n상단 [최종 예약 확인서]에서 내용을 확인하신 후 **[🎉 이대로 최종 예약 확정하기]** 버튼을 누르시면 원장님 캘린더로 즉시 최종 접수됩니다.`,
      summary: {
        customerName: currentSummary?.customerName || "예약 고객",
        customerPhone: currentSummary?.customerPhone,
        menuName: confirmedMenu,
        addons: currentSummary?.addons || [],
        date: currentSummary?.date || "오늘 9/30 (화)",
        time: currentSummary?.time || todaySlots[0] || "18:00",
        durationMinutes: confirmedDuration,
        totalPrice: confirmedPrice,
        isComplete: true,
        notes: `${confirmedMenu} 조율 완료`,
      },
    };
  }

  // 1단계 기본: 예약 가능 날짜와 시간 친절히 보여주기 (대화창에 자동으로 실시간 가능 시간 노출)
  return {
    success: true,
    message: `안녕하세요! [${shopName}] 실시간 예약 가능한 일정입니다 ✨\n\n• 오늘(9/30): ${todaySlots.join(", ")}\n• 내일(10/1): ${tomorrowSlots.join(", ")}\n\n원하시는 날짜와 시간대를 상단 [시간대 선택 ▾] 또는 버튼에서 직접 터치해 주시면 체크온이 예약을 빠르게 도와드리겠습니다 😊`,
    summary: {
      ...currentSummary,
      menuName: currentSummary?.menuName || defaultMenuName,
      date: "오늘 9/30 (화)",
      time: todaySlots[0] || "18:00",
      totalPrice: currentSummary?.totalPrice || defaultMenuPrice,
      durationMinutes: currentSummary?.durationMinutes || defaultDuration,
      isComplete: false,
      notes: `실시간 가능 일정 안내 (오늘 ${todaySlots.slice(0, 3).join(", ")} 등)`,
    },
  };
}

export async function sendBookingChatMessage({
  data,
}: {
  data: SendChatInput;
}): Promise<ChatResponsePayload> {
  const lastUserMessage = (data.history || []).slice(-1)[0]?.content || "";

  try {
    const res = await fetch("/api/booking-chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (res.ok) {
      const result: ChatResponsePayload = await res.json();
      return result;
    }
  } catch (err) {
    console.warn("Booking chat API call failed, using deterministic fallback:", err);
  }

  return getDeterministicBookingFallback(lastUserMessage, data.currentSummary, data.shopInfo);
}
