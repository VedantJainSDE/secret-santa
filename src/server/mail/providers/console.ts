import type { MailProvider } from "../types";

/** Development provider: prints the email (and any OTP) to the server terminal. */
export const consoleProvider: MailProvider = {
  async send({ to, subject, text }) {
    console.info(`\n✉️  To: ${to.email}\n   Subject: ${subject}\n   ${text.replace(/\n/g, "\n   ")}\n`);
  },
};
