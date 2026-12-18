import { env } from "../config/env.js";

type SendPasswordResetEmailParams = {
  toEmail: string;
  toName: string;
  resetUrl: string;
};

const sendPasswordResetEmail = async ({
  toEmail,
  toName,
  resetUrl,
}: SendPasswordResetEmailParams): Promise<void> => {
  if (env.RESEND_API_KEY && env.MAIL_FROM) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [toEmail],
        subject: "Reset your Clinic Queue password",
        text: `Hi ${toName},\n\nWe received a request to reset your Clinic Queue password.\nOpen this link within ${env.RESET_TOKEN_TTL_MINUTES} minutes to set a new password:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error(
        "Failed to send password reset email:",
        response.status,
        errorText,
      );
      if (env.NODE_ENV === "production") {
        throw new Error("Unable to send password reset email");
      }
      console.info(`[DEV Password Reset] ${toEmail} -> ${resetUrl}`);
      return;
    }
    return;
  }

  if (env.NODE_ENV === "production") {
    console.warn(
      "RESEND_API_KEY / MAIL_FROM not configured; password reset email was not sent.",
    );
    return;
  }

  // Only print reset link in non-production local environments for developer testing.
  console.info(`[DEV Password Reset] ${toEmail} -> ${resetUrl}`);
};

export { sendPasswordResetEmail };
