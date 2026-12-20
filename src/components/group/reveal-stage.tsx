"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, useSyncExternalStore } from "react";
import { answerQuestionAction, askQuestionAction, revealAllAction, setGiftReadyAction } from "@/app/actions/group";
import { GiftBox } from "@/components/festive/gift-box";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, Eyebrow } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Textarea } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { useServerAction } from "@/hooks/use-server-action";
import { cn } from "@/lib/cn";
import { RULES } from "@/lib/constants";
import { formatBudget } from "@/lib/format";
import type { GroupView, MyMatch } from "@/lib/group-view";
import { GroupBody } from "./group-header";
import { OrganizerLabel } from "./organizer-label";

/** Remember per device that this match was unwrapped, so the animation plays once. */
function useUnwrapped(code: string) {
  const key = `ss:unwrapped:${code}`;
  const unwrapped = useSyncExternalStore(
    (notify) => {
      window.addEventListener("storage", notify);
      return () => window.removeEventListener("storage", notify);
    },
    () => localStorage.getItem(key) === "1",
    () => false,
  );
  const [justOpened, setJustOpened] = useState(false);
  const markOpened = () => {
    localStorage.setItem(key, "1");
    setJustOpened(true);
  };
  return { opened: unwrapped || justOpened, markOpened };
}

export function RevealStage({ view }: { view: GroupView }) {
  const { opened, markOpened } = useUnwrapped(view.code);
  const match = view.match;

  return (
    <GroupBody
      main={
        <Card snowCap className="overflow-hidden sm:p-6">
          <AnimatePresence mode="wait">
            {!match ? (
              <p className="py-10 text-center text-sm text-slate-500">You joined after the draw, so you don&apos;t have a match this round.</p>
            ) : !opened ? (
              <motion.div key="gift" exit={{ opacity: 0, scale: 0.9 }} className="py-6">
                <GiftBox onOpened={() => setTimeout(markOpened, 700)} />
                <p className="mt-4 text-center text-sm text-slate-500">Make sure nobody is looking at your screen.</p>
              </motion.div>
            ) : (
              <motion.div key="match" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <MatchDetails view={view} match={match} />
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      }
      aside={
        <>
          {match && opened && <QuestionCard view={view} match={match} />}
          {view.santaQuestion && <SantaAskedCard view={view} question={view.santaQuestion} />}
          {view.viewer.isOrganizer && <RevealCard view={view} />}
        </>
      }
    />
  );
}

function MatchDetails({ view, match }: { view: GroupView; match: MyMatch }) {
  const ready = useServerAction(setGiftReadyAction);
  const { receiver } = match;
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar initials={receiver.initials} tone={receiver.tone} size={56} className="ring-2 ring-amber-400 ring-offset-2" />
        <div>
          <p className="text-sm text-slate-500">You&apos;re Santa for</p>
          <p className="text-2xl font-semibold tracking-[-0.02em]">{receiver.name}</p>
        </div>
      </div>

      {receiver.emojiClue.length > 0 && (
        <div>
          <Eyebrow className="text-slate-500">Emoji clue</Eyebrow>
          <div className="mt-2 flex gap-2">
            {receiver.emojiClue.map((emoji, i) => (
              <span key={i} className="flex size-12 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-2xl">{emoji}</span>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <Eyebrow className="text-slate-500">Riddle</Eyebrow>
        <p className="mt-1 whitespace-pre-line text-[15px] leading-6 [overflow-wrap:anywhere]">{receiver.riddle ? `“${receiver.riddle}”` : "No hint this time. Go with your gut!"}</p>
      </div>

      {receiver.pleaseNo.length > 0 && (
        <div>
          <Eyebrow className="text-red-700">Please no</Eyebrow>
          <div className="mt-2 flex flex-wrap gap-2">
            {receiver.pleaseNo.map((item) => (
              <span key={item} className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-sm text-red-700">{item}</span>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex h-11 items-center justify-between rounded-[10px] border border-slate-200 px-3">
          <span className="text-sm text-slate-500">Budget</span>
          <span className="font-semibold tabular-nums">{formatBudget(view, view.currency)}</span>
        </div>
        <button
          aria-pressed={match.giftReady}
          disabled={ready.pending}
          onClick={() => ready.run({ groupId: view.id, ready: !match.giftReady })}
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-[10px] border text-sm font-semibold transition disabled:cursor-wait",
            match.giftReady ? "border-red-700 bg-red-600 text-white" : "border-dashed border-red-300 text-red-700 hover:bg-red-50",
          )}
        >
          {ready.pending ? <Spinner /> : <Icon name="squareCheck" size={16} />} {match.giftReady ? "Gift ready" : "Mark gift ready"}
        </button>
      </div>
    </div>
  );
}

function QuestionCard({ view, match }: { view: GroupView; match: MyMatch }) {
  const [text, setText] = useState("");
  const ask = useServerAction(askQuestionAction);
  const q = match.question;

  return (
    <Card>
      <CardHeader title="Anonymous Q&A" aside={<span className="tabular-nums">{q ? 1 : 0}/1 used</span>} />
      {q ? (
        <div className="space-y-3">
          <Bubble from="You, as Secret Santa" mine>{q.text}</Bubble>
          {q.answer ? <Bubble from={match.receiver.name}>{q.answer}</Bubble> : <p className="text-[13px] text-slate-500">Waiting for {match.receiver.name} to reply…</p>}
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void ask.run({ groupId: view.id, text });
          }}
        >
          <p className="text-[13px] text-slate-500">Ask {match.receiver.name} one question. They won&apos;t know it&apos;s you.</p>
          <Textarea aria-label="Your question" maxLength={RULES.questionMaxLength} value={text} onChange={(e) => setText(e.target.value)} placeholder="Watercolor or acrylic paints?" className="min-h-20" />
          <Button type="submit" block icon={<Icon name="send" />} loading={ask.pending} disabled={text.trim().length < 3}>
            Send anonymously
          </Button>
        </form>
      )}
    </Card>
  );
}

function SantaAskedCard({ view, question }: { view: GroupView; question: NonNullable<GroupView["santaQuestion"]> }) {
  const [text, setText] = useState("");
  const answer = useServerAction(answerQuestionAction);
  return (
    <Card className="border-amber-200 bg-amber-50/60">
      <div className="mb-3 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-red-600 text-white"><Icon name="msg" size={18} /></span>
        <div>
          <p className="text-[15px] font-semibold text-amber-950">Your Santa asked you</p>
          <p className="text-[13px] text-amber-800">Your reply stays anonymous too</p>
        </div>
      </div>
      <p className="whitespace-pre-line rounded-xl bg-white p-3 text-[15px] [overflow-wrap:anywhere]">{question.text}</p>
      {question.answer ? (
        <p className="mt-3 whitespace-pre-line text-sm text-amber-900 [overflow-wrap:anywhere]">You replied: “{question.answer}”</p>
      ) : view.stage === "MATCHED" ? (
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void answer.run({ groupId: view.id, text });
          }}
        >
          <Textarea aria-label="Your reply" maxLength={RULES.answerMaxLength} value={text} onChange={(e) => setText(e.target.value)} placeholder="Surprise me! Anything with cardamom." className="min-h-20 border-amber-200" />
          <Button type="submit" variant="gold" block loading={answer.pending} disabled={!text.trim()}>
            Send reply
          </Button>
        </form>
      ) : null}
    </Card>
  );
}

function Bubble({ from, mine, children }: { from: string; mine?: boolean; children: string }) {
  return (
    <div className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start")}>
      <span className="text-xs text-slate-500">{from}</span>
      <p className={cn("max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[15px] leading-5 [overflow-wrap:anywhere]", mine ? "bg-red-600 text-white" : "bg-slate-100 text-slate-900")}>{children}</p>
    </div>
  );
}

function RevealCard({ view }: { view: GroupView }) {
  const [confirming, setConfirming] = useState(false);
  const reveal = useServerAction(revealAllAction, { sound: "reveal" });
  const total = view.members.length;
  return (
    <Card className="space-y-3">
      <OrganizerLabel />
      <p className="text-sm text-slate-600">
        <span className="font-semibold tabular-nums text-slate-900">{view.stats.giftsReady} of {total}</span> gifts marked ready
      </p>
      <Button block icon={<Icon name="eye" />} onClick={() => setConfirming(true)}>
        Reveal all Santas
      </Button>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => reveal.run({ groupId: view.id }).then(() => setConfirming(false))}
        loading={reveal.pending}
        title="Reveal every Santa?"
        description="Everyone will see who had who. This can't be undone, so save it for the party."
        confirmLabel="Reveal now"
      />
    </Card>
  );
}
