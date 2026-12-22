/**
 * Section 5: WhatsApp OTP Provider Adapter
 * Production: Meta WhatsApp Cloud API
 * Development (NODE_ENV !== "production"): logs code to console & returns devCode for local e2e testing.
 */

export interface SendOtpResult {
  delivered: boolean;
  provider: "meta" | "development";
  messageId?: string;
  devCode?: string;
}

export async function sendOtp(phone: string, code: string): Promise<SendOtpResult> {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME || "bayan_otp_ar";
  const templateLang = process.env.WHATSAPP_TEMPLATE_LANG || "ar";

  if (token && phoneNumberId) {
    const to = phone.replace(/^\+/, "");
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to,
          type: "template",
          template: {
            name: templateName,
            language: { code: templateLang },
            components: [
              {
                type: "body",
                parameters: [{ type: "text", text: code }],
              },
              {
                type: "button",
                sub_type: "url",
                index: "0",
                parameters: [{ type: "text", text: code }],
              },
            ],
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text().catch(() => "Unknown error");
      console.error("[WHATSAPP META API ERROR]", response.status, errText);
      throw new Error("تعذر إرسال كود التحقق عبر واتساب حاليًا.");
    }

    const data = (await response.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
    };

    return {
      delivered: true,
      provider: "meta",
      messageId: data.messages?.[0]?.id,
    };
  }

  // Never ship dev code transport branch to production
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "WhatsApp Cloud API credentials (WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID) are missing in production."
    );
  }

  console.info(`\n[DEV WHATSAPP OTP] phone=${phone} code=${code} (valid for 5 minutes)\n`);

  return {
    delivered: true,
    provider: "development",
    devCode: code,
  };
}
