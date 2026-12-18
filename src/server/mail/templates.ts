import "server-only";
import { env } from "../env";
import type { MailMessage } from "./types";

type Recipient = { email: string; name: string };

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const groupUrl = (code: string) => `${env.APP_URL}/group/${code}`;

/** Shared, email-client-safe layout: one table, inline styles, system fonts. */
function layout({ heading, body, cta }: { heading: string; body: string; cta?: { label: string; href: string } }) {
  const button = cta
    ? `<a href="${cta.href}" style="display:inline-block;margin-top:20px;padding:12px 20px;border-radius:10px;background:#DC2626;color:#ffffff;font-weight:600;text-decoration:none">${escape(cta.label)}</a>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0F172A">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden">
<tr><td style="background:#B91C1C;padding:16px 24px;color:#ffffff;font-weight:600;font-size:15px">🎁 Secret Santa</td></tr>
<tr><td style="padding:24px"><h1 style="margin:0 0 8px;font-size:20px;line-height:28px">${escape(heading)}</h1>
<div style="font-size:15px;line-height:22px;color:#334155">${body}</div>${button}</td></tr>
</table></td></tr></table></body></html>`;
}

const message = (to: Recipient, subject: string, heading: string, lines: string[], cta?: { label: string; href: string }): MailMessage => ({
  to: { email: to.email, name: to.name },
  subject,
  html: layout({ heading, body: lines.map((l) => `<p style="margin:0 0 8px">${escape(l)}</p>`).join(""), cta }),
  text: [heading, "", ...lines, ...(cta ? ["", `${cta.label}: ${cta.href}`] : [])].join("\n"),
});

export function otpEmail({ to, name, code }: { to: string; name: string; code: string }): MailMessage {
  return {
    to: { email: to, name },
    subject: `${code} is your Secret Santa code`,
    html: layout({
      heading: "Your sign-in code",
      body: `<p style="margin:0 0 16px">Hi ${escape(name)}, enter this code to continue. It expires in 10 minutes.</p>
<p style="margin:0;font-family:ui-monospace,Menlo,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#B91C1C">${code}</p>
<p style="margin:16px 0 0;font-size:13px;color:#64748B">Didn't ask for this? You can ignore this email.</p>`,
    }),
    text: `Your Secret Santa code is ${code}. It expires in 10 minutes.`,
  };
}

export const formsOpenEmail = (to: Recipient, group: { name: string; code: string; closesAt: Date }) =>
  message(to, `Wishlists are open in ${group.name}`, "Time to write your wishlist", [
    `Hi ${to.name}, the organizer of ${group.name} has opened wishlists.`,
    `Leave a riddle, a three-emoji clue and anything you'd rather not get before ${group.closesAt.toUTCString()}.`,
  ], { label: "Write my wishlist", href: groupUrl(group.code) });

export const reminderEmail = (to: Recipient, group: { name: string; code: string }) =>
  message(to, `24 hours left: ${group.name}`, "Your wishlist is still empty", [
    `Hi ${to.name}, names in ${group.name} are drawn in about a day.`,
    "Add a hint so your Santa knows where to start.",
  ], { label: "Finish my wishlist", href: groupUrl(group.code) });

export const matchReadyEmail = (to: Recipient, group: { name: string; code: string }) =>
  message(to, `Your match is ready in ${group.name}`, "Names have been drawn", [
    `Hi ${to.name}, your Secret Santa match in ${group.name} is waiting for you.`,
    "Tap the gift to find out who you're shopping for. Keep it secret!",
  ], { label: "Unwrap my match", href: groupUrl(group.code) });

export const questionEmail = (to: Recipient, group: { name: string; code: string }) =>
  message(to, "Your Secret Santa asked you something", "You have a question from your Santa", [
    `Hi ${to.name}, your Santa in ${group.name} sent you an anonymous question.`,
    "Reply anonymously to help them pick the right gift.",
  ], { label: "Read and reply", href: groupUrl(group.code) });

export const answerEmail = (to: Recipient, group: { name: string; code: string }) =>
  message(to, "Your giftee replied", "You got an answer", [
    `Hi ${to.name}, the person you're shopping for in ${group.name} answered your question.`,
  ], { label: "See the reply", href: groupUrl(group.code) });

export const revealedEmail = (to: Recipient, group: { name: string; code: string }) =>
  message(to, `Santas revealed in ${group.name}`, "Who had who?", [
    `Hi ${to.name}, the organizer of ${group.name} just revealed every Secret Santa.`,
  ], { label: "See the gift chain", href: groupUrl(group.code) });
