import "server-only";
import { env } from "../env";
import { brevoProvider } from "./providers/brevo";
import { consoleProvider } from "./providers/console";
import { resendProvider } from "./providers/resend";
import type { MailMessage, MailProvider } from "./types";

const from = { email: env.MAIL_FROM_EMAIL, name: env.MAIL_FROM_NAME };

function selectProvider(): MailProvider {
  switch (env.MAIL_PROVIDER) {
    case "brevo":
      return brevoProvider({ apiKey: env.BREVO_API_KEY!, from });
    case "resend":
      return resendProvider({ apiKey: env.RESEND_API_KEY!, from });
    default:
      return consoleProvider;
  }
}

const provider = selectProvider();

// Reserved test domains (RFC 2606 / 6761) can never receive mail. With a real provider, skip them so
// local dummy players don't use up the daily quota or hurt the sender's reputation with bounces.
const RESERVED = /@(?:[^@]+\.)?(?:test|example|invalid|localhost)$|@example\.(?:com|net|org)$/i;

async function deliver(message: MailMessage) {
  if (env.MAIL_PROVIDER !== "console" && RESERVED.test(message.to.email)) {
    console.info(`[mail] skipped test address ${message.to.email}`);
    return;
  }
  await provider.send(message);
}

/** Send one email. Throws if the provider rejects it (use for OTP codes). */
export async function sendMail(message: MailMessage) {
  await deliver(message);
}

/**
 * Send many notifications without letting one failure stop the rest.
 * Runs a few at a time to stay inside provider rate limits.
 */
export async function sendMany(messages: MailMessage[], concurrency = 5) {
  const queue = [...messages];
  const worker = async () => {
    for (let message = queue.shift(); message; message = queue.shift()) {
      try {
        await deliver(message);
      } catch (error) {
        console.error(`Email to ${message.to.email} failed:`, error);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, worker));
}

export type { MailMessage };
