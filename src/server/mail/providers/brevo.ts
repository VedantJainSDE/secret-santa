import type { MailProvider } from "../types";

type Options = { apiKey: string; from: { email: string; name: string } };

/**
 * Brevo transactional email (https://developers.brevo.com/reference/sendtransacemail).
 * Free plan: 300 emails/day, and you only need to verify a sender address, not a domain.
 */
export function brevoProvider({ apiKey, from }: Options): MailProvider {
  return {
    async send({ to, subject, html, text }) {
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ sender: from, to: [to], subject, htmlContent: html, textContent: text }),
      });
      if (!response.ok) throw new Error(`Brevo ${response.status}: ${await response.text()}`);
    },
  };
}
