import { NextResponse } from "next/server";
import {
  SendChatInput,
  ChatResponsePayload,
  buildSystemPrompt,
  getDeterministicBookingFallback,
} from "@/lib/gemini-booking-service";
import { BookingSummaryData } from "@/lib/virtual-shop-data";

export async function POST(req: Request) {
  try {
    const data: SendChatInput = await req.json();
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    const lastUserMessage = (data.history || []).slice(-1)[0]?.content || "";

    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not set. Serving deterministic booking response.");
      return NextResponse.json(
        getDeterministicBookingFallback(lastUserMessage, data.currentSummary, data.shopInfo),
      );
    }

    const recentHistory = (data.history || []).slice(-8);
    const contents = recentHistory.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: (msg.content || "").trim().slice(0, 300) }],
    }));

    const systemPrompt = buildSystemPrompt(data.shopInfo);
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

    const primaryModel = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
    const modelsToTry = Array.from(
      new Set(
        [primaryModel, "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.5-flash"].filter(
          Boolean,
        ),
      ),
    ) as string[];

    for (const modelToUse of modelsToTry) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelToUse}:generateContent?key=${apiKey}`;
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
          signal: AbortSignal.timeout(4000),
        });

        if (!response.ok) {
          console.warn(`Gemini model ${modelToUse} returned status: ${response.status}`);
          continue;
        }

        const resData = (await response.json()) as {
          candidates?: Array<{
            content?: {
              parts?: Array<{ text?: string; thought?: boolean }>;
            };
          }>;
        };

        const textParts = (resData.candidates?.[0]?.content?.parts || [])
          .filter((p) => p.text && !p.thought)
          .map((p) => p.text || "");

        const rawText =
          (textParts.length > 0
            ? textParts.join("\n").trim()
            : resData.candidates?.[0]?.content?.parts?.[0]?.text?.trim()) ||
          "죄송합니다. 답변을 생성하지 못했습니다. 다시 말씀해 주시겠어요?";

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
              customerPhone: parsed.customerPhone ?? data.currentSummary?.customerPhone,
              menuName: parsed.menuName ?? data.currentSummary?.menuName,
              addons: parsed.addons ?? data.currentSummary?.addons ?? [],
              date: parsed.date ?? data.currentSummary?.date,
              time: parsed.time ?? data.currentSummary?.time,
              durationMinutes: parsed.durationMinutes ?? data.currentSummary?.durationMinutes,
              totalPrice: parsed.totalPrice ?? data.currentSummary?.totalPrice,
              status:
                parsed.status ??
                (parsed.needsOwnerReview ? "owner-review" : data.currentSummary?.status),
              needsOwnerReview: Boolean(parsed.needsOwnerReview),
              isComplete: Boolean(parsed.isComplete),
              notes: parsed.notes ?? data.currentSummary?.notes,
            };
            cleanMessage = rawText.replace(/```(?:json)?[\s\S]*?```/g, "").trim();
          } catch (e) {
            console.warn("JSON summary parsing failed:", e);
          }
        }

        const payload: ChatResponsePayload = {
          success: true,
          message: cleanMessage,
          summary: parsedSummary,
        };
        return NextResponse.json(payload);
      } catch (err: unknown) {
        console.warn(`Gemini model ${modelToUse} network error:`, err);
      }
    }

    return NextResponse.json(
      getDeterministicBookingFallback(lastUserMessage, data.currentSummary, data.shopInfo),
    );
  } catch (err) {
    console.error("Booking chat API error:", err);
    return NextResponse.json(
      {
        success: false,
        message: "예약 대화 처리 중 오류가 발생했습니다.",
        summary: { isComplete: false },
      },
      { status: 500 },
    );
  }
}
