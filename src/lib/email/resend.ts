import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;
const emailFrom = process.env.EMAIL_FROM || "ApplyFlow <onboarding@resend.dev>";

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<{ ok: boolean; id?: string; devLogged?: boolean; error?: string }> {
  if (!resendApiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `\n[ApplyFlow Dev Email]\nTo: ${to}\nSubject: ${subject}\nText: ${text || html}\n`
      );
      return { ok: true, devLogged: true };
    }
    return {
      ok: false,
      error: "RESEND_API_KEY is not configured in production.",
    };
  }

  try {
    const resend = new Resend(resendApiKey);
    const { data, error } = await resend.emails.send({
      from: emailFrom,
      to: [to],
      subject,
      html,
      text,
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    return { ok: true, id: data?.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to send email",
    };
  }
}
