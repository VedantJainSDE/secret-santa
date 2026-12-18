"use client";

import { useEffect, useState } from "react";
import { requestCodeAction, verifyCodeAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { useServerAction } from "@/hooks/use-server-action";
import { OTP } from "@/lib/constants";

/**
 * Email-code sign in. Step 1 asks for name + email, step 2 for the 6-digit code.
 * With a groupCode (invite link) the player joins that group on the way in.
 */
export function SignInForm({ groupCode, submitLabel = "Email me a code" }: { groupCode?: string; submitLabel?: string }) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const request = useServerAction(requestCodeAction);
  const verify = useServerAction(verifyCodeAction);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendCode() {
    const result = await request.run({ email, name: name || undefined, groupCode });
    if (result.ok) {
      setStep("code");
      setCooldown(OTP.resendCooldownSeconds);
    }
  }

  async function submitCode(value = code) {
    await verify.run({ email, code: value, groupCode });
  }

  if (step === "code") {
    return (
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submitCode();
        }}
      >
        <p className="text-sm text-slate-500">
          Enter the code we sent to <span className="font-medium text-slate-900">{email}</span>.{" "}
          <button type="button" className="font-medium text-red-700 underline-offset-2 hover:underline" onClick={() => setStep("email")}>
            Change
          </button>
        </p>
        <Input
          aria-label="6-digit code"
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={OTP.length}
          value={code}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, OTP.length);
            setCode(digits);
            if (digits.length === OTP.length) void submitCode(digits);
          }}
          placeholder="••••••"
          className="h-14 text-center font-mono text-2xl font-semibold tracking-[0.5em]"
        />
        <Button type="submit" block snowCap loading={verify.pending} disabled={code.length !== OTP.length}>
          Verify and continue
        </Button>
        <p className="text-center text-sm text-slate-500">
          {cooldown > 0 ? (
            <>Didn&apos;t get it? Resend in <span className="font-mono text-slate-900">0:{String(cooldown).padStart(2, "0")}</span></>
          ) : (
            <button type="button" className="inline-flex items-center gap-1.5 font-medium text-red-700 hover:underline disabled:cursor-wait" onClick={sendCode} disabled={request.pending}>
              {request.pending && <Spinner className="size-3.5" />}
              {request.pending ? "Sending…" : "Resend code"}
            </button>
          )}
        </p>
      </form>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void sendCode();
      }}
    >
      <Field label="Your name" htmlFor="name">
        <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Sarah M." />
      </Field>
      <Field label="Email" htmlFor="email">
        <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      </Field>
      <Button type="submit" block snowCap loading={request.pending}>
        {submitLabel}
      </Button>
      <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
        <span className="text-amber-700"><Icon name="shield" size={14} /></span>
        One email code, then this device remembers you.
      </p>
    </form>
  );
}
