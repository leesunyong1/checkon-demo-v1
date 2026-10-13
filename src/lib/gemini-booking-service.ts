import { createServerFn } from "@tanstack/react-start";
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

interface SendChatInput {
  history: { role: "user" | "assistant"; content: string }[];
  currentSummary?: BookingSummaryData;
}

function buildSystemPrompt(): string {
  const todaySlots = getAvailableSlotsForDay("today").join(", ");
  const tomorrowSlots = getAvailableSlotsForDay("tomorrow").join(", ");

  const menuListStr = virtualMenuItems
    .map(
      (m) =>
        `- ${m.name}: ${m.price.toLocaleString()}원 (예상 소요 ${m.durationMinutes}분) / ${m.description}`,
    )
    .join("\n");

  const addonListStr = virtualAddonOptions
    .map((a) => `- ${a.name}: +${a.price.toLocaleString()}원 (+${a.durationMinutes}분 소요)`)
    .join("\n");

  return `당신은 '체크온(CheckOn)'의 프리미엄 AI 예약 비서입니다.
현재 체험 고객을 응대하고 있는 매장은 [${virtualShopInfo.name}]입니다.

[매장 기본 정보]
- 매장명: ${virtualShopInfo.name} (${virtualShopInfo.category})
- 위치: ${virtualShopInfo.location}
- 영업 시간: ${virtualShopInfo.hours}
- 휴게/소독 시간 (예약 불가): ${virtualShopInfo.breakTime}
- 정기 휴무: ${virtualShopInfo.closedDay}
- 매장 안내: ${virtualShopInfo.notice}

[공식 메뉴 및 가격표 (절대 임의 가격/메뉴 생성 금지)]
${menuListStr}

[추가 옵션 메뉴 (절대 임의 가격 생성 금지)]
${addonListStr}

[실제 예약 가능 시간 슬롯 현황 (엄격히 준수)]
- 오늘 예약 가능 시간: ${todaySlots}
- 내일 예약 가능 시간: ${tomorrowSlots}
- 일요일: 정기 휴무로 예약 불가
- 마지막 예약 시작 가능 시간은 18:30입니다. (20:00 영업 종료이므로 19:00, 20:00 등의 예약은 불가합니다)

[AI 비서 행동 지침]
1. 정중하고 전문적이며 친절한 네일샵 매니저 톤앤매너로 대화하세요.
2. 고객의 요청(메뉴, 날짜, 시간대, 타샵 제거 여부, 고객 이름 등)을 정확하게 파악하고 맥락을 기억하세요.
3. 고객이 원하는 시간에 예약이 불가능한 경우 (휴무일, 점심시간, 마감 후 8시 등, 혹은 이미 차있는 시간):
   - 왜 불가능한지 명확하게 설명하세요. (예: "저희 샵의 마지막 시술 시작 시간은 오후 6시 30분이라 8시 이후 예약은 어렵습니다.")
   - 그리고 위에 안내된 [실제 예약 가능 시간 슬롯] 중 가장 알맞은 대안 시간을 적극적으로 추천하세요.
4. 고객이 메뉴나 소요 시간, 가격을 물어보면 공식 가격표에 따라 정확하게 안내하세요. (예: "타샵 쏙오프는 15,000원 추가되며 약 30분이 소요됩니다.")
5. 고객이 날짜를 변경하거나 ("그럼 내일로 바꿀게요"), 메뉴를 변경하면 기존 맥락을 유지하면서 변경 사항을 즉시 반영하세요.
6. 예약에 필요한 필수 조건: (1) 메뉴, (2) 날짜, (3) 시간.
   - 조건이 미정인 경우 자연스럽게 질문하여 조율하세요.
   - 젤네일 문의 시 기존 젤 제거(쏙오프)가 필요한지 물어보세요.
   - 고객 이름이 언급된 경우에만 고객명을 기록하세요.
7. 필수 조건(메뉴, 날짜, 시간)이 모두 고객과 합의되어 조율이 끝나면 "체험 예약 조율이 완료되었습니다" 취지로 안내하고 친절하게 마무리하세요.
8. [중요] 응답 메시지 작성 후, 반드시 메시지 맨 끝에 아래와 같은 형식의 JSON 블록을 정확히 1개 포함하세요.

\`\`\`json
{
  "customerName": "고객이 말한 이름 또는 null",
  "menuName": "선택된 메뉴명 (공식 메뉴 중 1개) 또는 null",
  "addons": ["추가된 옵션명 (공식 옵션 중)"],
  "date": "조율된 날짜 (예: 오늘, 내일, 2026-10-14 등) 또는 null",
  "time": "조율된 시작 시간 (예: 18:00) 또는 null",
  "durationMinutes": 총 소요시간 숫자(분) 또는 null,
  "totalPrice": 총 금액 숫자(원) 또는 null,
  "isComplete": true/false (메뉴, 날짜, 시간이 모두 확정 조율되었으면 true, 진행 중이면 false),
  "notes": "조율 핵심 요약 한줄 (예: 기본 젤네일 + 타샵제거 조율 완료)"
}
\`\`\`
`;
}

export const sendBookingChatMessage = createServerFn({ method: "POST" })
  .validator((d: SendChatInput) => d)
  .handler(async ({ data }): Promise<ChatResponsePayload> => {
    const apiKey = process.env["GEMINI_API_KEY"];

    if (!apiKey) {
      return {
        success: false,
        message:
          "서버에 Gemini API 키가 설정되어 있지 않습니다. .env 파일의 GEMINI_API_KEY를 확인해 주세요.",
        summary: data.currentSummary || { isComplete: false },
        error: "API_KEY_MISSING",
      };
    }

    // 최근 대화 8턴까지만 유지하여 토큰 낭비 및 속도 저하 방지
    const recentHistory = data.history.slice(-8);

    // Gemini API Contents 형식으로 변환
    const contents = recentHistory.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content.trim().slice(0, 300) }], // 최대 300자 제한
    }));

    const systemPrompt = buildSystemPrompt();

    const requestBody = {
      contents,
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1024,
      },
    };

    const primaryModel = process.env["GEMINI_MODEL"] || "gemini-3.1-flash-lite";
    const modelsToTry = Array.from(new Set([primaryModel, "gemini-3.6-flash"]));

    let lastError: string = "UNKNOWN_ERROR";
    let lastStatusCode: number | undefined;

    for (const modelToUse of modelsToTry) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1/models/${modelToUse}:generateContent?key=${apiKey}`;
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          lastStatusCode = response.status;
          console.warn(`Gemini model ${modelToUse} returned status: ${response.status}`);
          // 503 (high demand) 또는 429 (rate limit) 시 fallback 모델로 재시도
          continue;
        }

        const resData = (await response.json()) as {
          candidates?: Array<{
            content?: {
              parts?: Array<{ text?: string }>;
            };
          }>;
        };

        const rawText =
          resData.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
          "죄송합니다. 답변을 생성하지 못했습니다. 다시 말씀해 주시겠어요?";

        // JSON 블록 파싱 및 본문 메시지 분리
        const jsonMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        let parsedSummary: BookingSummaryData = data.currentSummary || {
          isComplete: false,
        };
        let cleanMessage = rawText;

        if (jsonMatch && jsonMatch[1]) {
          try {
            const jsonStr = jsonMatch[1].trim();
            const parsed = JSON.parse(jsonStr) as Partial<BookingSummaryData>;
            parsedSummary = {
              customerName: parsed.customerName ?? data.currentSummary?.customerName,
              menuName: parsed.menuName ?? data.currentSummary?.menuName,
              addons: parsed.addons ?? data.currentSummary?.addons ?? [],
              date: parsed.date ?? data.currentSummary?.date,
              time: parsed.time ?? data.currentSummary?.time,
              durationMinutes: parsed.durationMinutes ?? data.currentSummary?.durationMinutes,
              totalPrice: parsed.totalPrice ?? data.currentSummary?.totalPrice,
              isComplete: Boolean(parsed.isComplete),
              notes: parsed.notes ?? data.currentSummary?.notes,
            };
            // JSON 코드 블록 제거 후 순수 대화 메시지만 남김
            cleanMessage = rawText.replace(/```(?:json)?[\s\S]*?```/g, "").trim();
          } catch (e) {
            console.warn("JSON summary parsing failed:", e);
          }
        }

        return {
          success: true,
          message: cleanMessage,
          summary: parsedSummary,
        };
      } catch (err: unknown) {
        console.warn(`Gemini model ${modelToUse} network error:`, err);
        lastError = err instanceof Error ? err.message : "NETWORK_ERROR";
      }
    }

    if (lastStatusCode === 429) {
      return {
        success: false,
        message:
          "현재 Gemini 무료 API의 분당 요청 사용량이 초과되었습니다. 약 20~30초 후 다시 메시지를 보내주시면 원활히 대화하실 수 있습니다.",
        summary: data.currentSummary || { isComplete: false },
        error: "RATE_LIMIT_EXCEEDED",
      };
    }

    return {
      success: false,
      message: "일시적인 AI 서비스 응답 지연이 발생했습니다. 잠시 후 다시 질문해 주세요.",
      summary: data.currentSummary || { isComplete: false },
      error: lastStatusCode ? `HTTP_${lastStatusCode}` : lastError,
    };
  });
