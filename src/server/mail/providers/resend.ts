import type { MailProvider } from "../types";

type Options = { apiKey: string; from: { email: string; name: string } };

/**
 * Resend (https://resend.com/docs/api-reference/emails/send-email).
 * Free plan: 3,000 emails/month, 100/day. Sending to other people needs a verified domain.
 */
export function resendProvider({ apiKey, from }: Options): MailProvider {
  return {
    async send({ to, subject, html, text }) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({ from: `${from.name} <${from.email}>`, to: [to.email], subject, html, text }),
      });
      if (!response.ok) throw new Error(`Resend ${response.status}: ${await response.text()}`);
    },
  };
}
