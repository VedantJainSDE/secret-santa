export type MailMessage = {
  to: { email: string; name?: string };
  subject: string;
  html: string;
  text: string;
};

/** One delivery backend. Implementations throw on failure. */
export interface MailProvider {
  send(message: MailMessage): Promise<void>;
}
