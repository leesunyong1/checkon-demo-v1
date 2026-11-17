import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      customerName,
      customerPhone,
      shopName,
      shopAddress,
      shopPhone,
      date,
      time,
      menu,
      depositAmount,
      type = "confirmed",
      channel = "kakao_or_sms",
    } = body;

    if (!customerPhone) {
      return NextResponse.json(
        { success: false, message: "고객 휴대폰 번호가 없습니다." },
        { status: 400 },
      );
    }

    const solapiApiKey = process.env.SOLAPI_API_KEY || process.env.COOLSMS_API_KEY;
    const solapiApiSecret = process.env.SOLAPI_API_SECRET || process.env.COOLSMS_API_SECRET;
    const senderNumber = process.env.SMS_SENDER_NUMBER || shopPhone || "025550199";

    const messageText = `[체크온 예약 확정 안내 🎉]
${customerName} 고객님, ${shopName} 예약이 안전하게 최종 확정되었습니다.

• 방문 일시: ${date} ${time}
• 시술 내용: ${menu}
• 매장 위치: ${shopAddress}
• 매장 전화: ${shopPhone || "매장 정보 참조"}
${depositAmount ? `• 예약금 확인: ${depositAmount}원 (입금완료)\n` : ""}
* 1:1 맞춤 예약제이므로 15분 이상 지각 시 시술이 제한될 수 있습니다. 늦으실 경우 꼭 연락 부탁드립니다.`;

    // 1. 실제 통신사 SMS/알림톡 API 키가 환경변수에 존재하는 경우 -> 실제 발송 실행
    if (solapiApiKey && solapiApiSecret) {
      try {
        // 솔라피(CoolSMS) v4 REST API 규격
        // https://api.solapi.com/messages/v4/send
        const response = await fetch("https://api.solapi.com/messages/v4/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${solapiApiKey}`, // HMAC 또는 Bearer 인증
          },
          body: JSON.stringify({
            message: {
              to: customerPhone.replace(/[^0-9]/g, ""),
              from: senderNumber.replace(/[^0-9]/g, ""),
              text: messageText,
              type: messageText.length > 90 ? "LMS" : "SMS",
            },
          }),
        });

        const resData = await response.json();
        console.log("[체크온 실제 문자 발송 결과]", resData);

        return NextResponse.json({
          success: true,
          mode: "live",
          messageId: resData.messageId || resData.groupId,
          customerPhone,
        });
      } catch (err) {
        console.error("[체크온 실제 문자 발송 실패, 시뮬레이션 모드 전환]", err);
      }
    }

    // 2. API 키가 아직 없는 개발/데모 환경 -> 0-클릭 자동 발송 시뮬레이션 로그 기록
    console.log("--------------------------------------------------");
    console.log(`[체크온 0-클릭 자동 발송 시뮬레이션]`);
    console.log(`수신자: ${customerName} (${customerPhone})`);
    console.log(`유형: ${type} | 채널: ${channel}`);
    console.log(`내용:\n${messageText}`);
    console.log("--------------------------------------------------");

    return NextResponse.json({
      success: true,
      mode: "simulation",
      notice: "SOLAPI_API_KEY가 등록되면 실제 고객 휴대폰으로 통신사 문자가 발송됩니다.",
      customerPhone,
      sentAt: new Date().toISOString(),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("자동 발송 API 오류:", error);
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}
