import { env } from "../config/env.js";
import { logger } from "./logger.js";

type SendPasswordResetEmailParams = {
  toEmail: string;
  toName: string;
  resetUrl: string;
};

type SendPatientTurnEmailParams = {
  toEmail: string;
  clinicName: string;
  doctorName: string;
  tokenNumber: number;
  trackerUrl: string;
};

export type EmailDeliveryResult = {
  channel: "email" | "none";
  delivered: boolean;
  reason?: string;
};

const parseSender = (
  mailFrom: string,
): { email: string; name: string } => {
  const match = /^(.*)<([^>]+)>$/.exec(mailFrom.trim());
  if (match && match[2]) {
    const parsedName = match[1]?.trim().replace(/^"|"$/g, "");
    return {
      email: match[2].trim(),
      name: parsedName || "Base92 Clinic Queue",
    };
  }
  return { email: mailFrom.trim(), name: "Base92 Clinic Queue" };
};

const sendBrevoEmail = async ({
  toEmail,
  subject,
  text,
}: {
  toEmail: string;
  subject: string;
  text: string;
}): Promise<{ ok: boolean; reason?: string }> => {
  if (!env.BREVO_API_KEY || !env.MAIL_FROM) {
    return { ok: false, reason: "Brevo email credentials not configured" };
  }

  const sender = parseSender(env.MAIL_FROM);
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": env.BREVO_API_KEY,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender,
      to: [{ email: toEmail }],
      subject,
      textContent: text,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    logger.error(
      { status: response.status, errorText },
      "Brevo email delivery failed",
    );
    return {
      ok: false,
      reason: `Email provider returned ${response.status}`,
    };
  }

  return { ok: true };
};

const sendResendEmail = async ({
  toEmail,
  subject,
  text,
}: {
  toEmail: string;
  subject: string;
  text: string;
}): Promise<{ ok: boolean; reason?: string }> => {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) {
    return { ok: false, reason: "Resend email credentials not configured" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [toEmail],
      subject,
      text,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    logger.error(
      { status: response.status, errorText },
      "Resend email delivery failed",
    );
    return {
      ok: false,
      reason: `Email provider returned ${response.status}`,
    };
  }

  return { ok: true };
};

const sendTransactionalEmail = async (params: {
  toEmail: string;
  subject: string;
  text: string;
}): Promise<{ ok: boolean; reason?: string }> => {
  if (!env.MAIL_FROM) {
    return { ok: false, reason: "MAIL_FROM is not configured" };
  }
  if (env.BREVO_API_KEY) {
    return sendBrevoEmail(params);
  }
  if (env.RESEND_API_KEY) {
    return sendResendEmail(params);
  }
  return { ok: false, reason: "Email provider API key not configured" };
};

const sendPasswordResetEmail = async ({
  toEmail,
  toName,
  resetUrl,
}: SendPasswordResetEmailParams): Promise<void> => {
  const result = await sendTransactionalEmail({
    toEmail,
    subject: "Reset your Clinic Queue password",
    text: `Hi ${toName},\n\nWe received a request to reset your Clinic Queue password.\nOpen this link within ${env.RESET_TOKEN_TTL_MINUTES} minutes to set a new password:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
  });

  if (result.ok) {
    return;
  }

  if (env.NODE_ENV === "production") {
    if ((env.BREVO_API_KEY || env.RESEND_API_KEY) && env.MAIL_FROM) {
      throw new Error("Unable to send password reset email");
    }
    logger.warn(
      "BREVO_API_KEY / RESEND_API_KEY / MAIL_FROM not configured; password reset email was not sent.",
    );
    return;
  }

  logger.info({ toEmail, resetUrl }, "[DEV Password Reset]");
};

const sendPatientTurnEmail = async ({
  toEmail,
  clinicName,
  doctorName,
  tokenNumber,
  trackerUrl,
}: SendPatientTurnEmailParams): Promise<EmailDeliveryResult> => {
  try {
    const result = await sendTransactionalEmail({
      toEmail,
      subject: `${clinicName}: Token #${tokenNumber} is ready`,
      text: `Hello,\n\nYour turn is ready at ${clinicName}.\nDoctor: ${doctorName}\nToken: #${tokenNumber}\n\nPlease proceed to the consultation room.\nLive tracker: ${trackerUrl}`,
    });

    if (result.ok) {
      return { channel: "email", delivered: true };
    }

    if (env.NODE_ENV !== "production" && env.NODE_ENV !== "test") {
      logger.info(
        { clinicName, doctorName, tokenNumber, trackerUrl },
        "[DEV Patient Turn Email]",
      );
    }

    return {
      channel: "email",
      delivered: false,
      reason: result.reason,
    };
  } catch (error) {
    logger.error({ err: error }, "Failed to send patient turn email");
    return {
      channel: "email",
      delivered: false,
      reason: "Unable to reach email provider",
    };
  }
};

export { sendPasswordResetEmail, sendPatientTurnEmail };
