"use client";

import { toast } from "sonner";

export interface ReservationShareData {
  shopName: string;
  shopAddress: string;
  shopPhone?: string;
  customerName: string;
  customerPhone?: string;
  date: string;
  time: string;
  menu: string;
  price?: number | string;
  depositAmount?: string;
  bookingUrl: string;
}

/**
 * 카카오톡 및 모바일 메신저로 실제 예약증 전송 (사업자/비용 0원)
 */
export async function shareReservationViaKakao(data: ReservationShareData): Promise<boolean> {
  const kakaoMapUrl = `https://map.kakao.com/link/search/${encodeURIComponent(data.shopAddress || data.shopName)}`;
  
  const textMessage = `[체크온 예약 확정 안내 🎉]
${data.customerName} 고객님, ${data.shopName} 예약이 확정되었습니다.

• 예약 일시: ${data.date} ${data.time}
• 시술 내용: ${data.menu}
• 매장 위치: ${data.shopAddress}
• 매장 전화: ${data.shopPhone || "매장 정보 참조"}
${data.depositAmount ? `• 예약금 확인: ${data.depositAmount}원 (입금완료)\n` : ""}
📍 카카오맵 길찾기:
${kakaoMapUrl}

📅 예약 상세 및 일정 변경:
${data.bookingUrl}

* 1:1 맞춤 예약제이므로 예약 시간을 지켜주시기 바랍니다.`;

  // 1. 모바일 브라우저 네이티브 공유 (카카오톡, 문자 등 직접 선택 발송)
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({
        title: `[체크온] ${data.shopName} 예약 확정 안내`,
        text: textMessage,
        url: data.bookingUrl,
      });
      toast.success("💬 카카오톡/메시지로 예약증이 공유되었습니다!");
      return true;
    } catch (err: any) {
      if (err.name === "AbortError") {
        // 사용자가 공유 창을 취소한 경우
        return false;
      }
      // 실패 시 fallback 클립보드 복사
    }
  }

  // 2. Fallback: 클립보드에 예쁜 카카오톡 전송용 포맷 자동 복사
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(textMessage);
      toast.success("💬 카카오톡 전송용 예약증이 클립보드에 복사되었습니다!", {
        description: "카카오톡 대화방에 붙여넣기(Ctrl+V / 길게 눌러 붙여넣기)하시면 바로 전송됩니다.",
        duration: 5000,
      });
      return true;
    } catch {
      // ignore
    }
  }

  toast.info("예약 상세 주소: " + data.bookingUrl);
  return false;
}

