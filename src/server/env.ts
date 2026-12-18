import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  /** Direct (non-pooled) connection for live updates. Optional: derived from a Neon pooled URL. */
  DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
  APP_URL: z.url().default("http://localhost:3000"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  CRON_SECRET: z.string().min(16).optional(),
  MAIL_PROVIDER: z.enum(["console", "brevo", "resend"]).default("console"),
  MAIL_FROM_EMAIL: z.email().default("santa@example.com"),
  MAIL_FROM_NAME: z.string().default("Secret Santa"),
  BREVO_API_KEY: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

/** Validated server environment. Fails fast at boot with a readable message. */
export const env = (() => {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  const value = parsed.data;
  if (value.MAIL_PROVIDER === "brevo" && !value.BREVO_API_KEY) throw new Error("BREVO_API_KEY is required when MAIL_PROVIDER=brevo");
  if (value.MAIL_PROVIDER === "resend" && !value.RESEND_API_KEY) throw new Error("RESEND_API_KEY is required when MAIL_PROVIDER=resend");
  return value;
})();

export const isProduction = env.NODE_ENV === "production";

/** Secure cookies only work over HTTPS, so follow the public URL rather than NODE_ENV. */
export const usesHttps = env.APP_URL.startsWith("https://");
