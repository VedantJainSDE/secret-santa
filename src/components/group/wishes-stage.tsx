"use client";

import { useRef, useState, type ReactNode } from "react";
import { drawNamesAction, saveWishesAction } from "@/app/actions/group";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, Eyebrow } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Input, Textarea } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { NoMatches, Pager, SearchBox } from "@/components/ui/paging-controls";
import { usePagedSearch } from "@/hooks/use-paged-search";
import { useServerAction } from "@/hooks/use-server-action";
import { cn } from "@/lib/cn";
import { EMOJI_PALETTE, PLEASE_NO_PRESETS, RULES } from "@/lib/constants";
import { findEmojis } from "@/lib/emoji";
import type { GroupView, MyWishes } from "@/lib/group-view";
import { playSound } from "@/lib/sound/player";
import { BudgetCard } from "./budget-card";
import { FormsPlayersCard } from "./forms-players-card";
import { GroupBody } from "./group-header";
import { OrganizerLabel } from "./organizer-label";


export function WishesStage({ view }: { view: GroupView }) {
  const wishes = view.wishes!;
  const [riddle, setRiddle] = useState(wishes.riddle);
  const [emojiClue, setEmojiClue] = useState<string[]>(wishes.emojiClue);
  const [pleaseNo, setPleaseNo] = useState<string[]>(wishes.pleaseNo);
  const [blocked, setBlocked] = useState<string[]>(wishes.blockedMemberIds);
  const save = useServerAction(saveWishesAction);

  const draft = { riddle, emojiClue, pleaseNo };

  return (
    <GroupBody
      main={
        <Card snowCap className="space-y-6 sm:p-6">
          <RiddleSection value={riddle} onChange={setRiddle} />
          <hr className="border-slate-100" />
          <EmojiSection value={emojiClue} onChange={setEmojiClue} />
          <hr className="border-slate-100" />
          <div className="grid gap-6 md:grid-cols-2">
            <PleaseNoSection value={pleaseNo} onChange={setPleaseNo} />
            <BlockSection view={view} wishes={wishes} value={blocked} onChange={setBlocked} />
          </div>
          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              {wishes.submitted ? "Locked in. You can still edit until the timer ends." : "Your Santa only sees this after the draw."}
            </p>
            <Button
              snowCap
              icon={<Icon name="lock" />}
              loading={save.pending}
              className="sm:min-w-56"
              onClick={() =>
                save.run({ groupId: view.id, riddle, emojiClue, pleaseNo, blockedMemberIds: blocked, lock: true })
              }
            >
              {wishes.submitted ? "Update my wishes" : "Lock in my wishes"}
            </Button>
          </div>
        </Card>
      }
      aside={
        <>
          {view.viewer.isOrganizer && <OrganizerDrawCard view={view} />}
          {view.viewer.isOrganizer && <FormsPlayersCard view={view} />}
          <BudgetCard view={view} />
          <PreviewCard name={view.viewer.name ?? "You"} {...draft} />
        </>
      }
    />
  );
}

function SectionHead({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {aside && <span className="text-[13px] text-slate-500">{aside}</span>}
    </div>
  );
}

function RiddleSection({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <section>
      <SectionHead title="Gift riddle or hint" aside={<span className="tabular-nums">{value.length}/{RULES.riddleMaxLength}</span>} />
      <Textarea
        aria-label="Gift riddle or hint"
        maxLength={RULES.riddleMaxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="I love warm winter teas, mystery novels and cozy wool socks…"
      />
    </section>
  );
}

function EmojiSection({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [slot, setSlot] = useState(Math.min(value.length, RULES.emojiClueLength - 1));
  const [custom, setCustom] = useState("");
  const [customError, setCustomError] = useState(false);
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Emojis already in the clue that aren't in the palette stay one tap away.
  const extras = value.filter((e) => !(EMOJI_PALETTE as readonly string[]).includes(e));

  function pick(emoji: string) {
    const next = [...value];
    next[slot] = emoji;
    onChange(next.filter(Boolean));
    setSlot((s) => Math.min(s + 1, RULES.emojiClueLength - 1));
  }

  function clearSlot() {
    onChange(value.filter((_, i) => i !== slot));
    setSlot((s) => Math.min(s, Math.max(0, value.length - 2)));
  }

  // Typing or pasting fills the selected slot and then the next ones, one emoji each. We wait for a
  // short pause (or Enter) so multi-part emojis like 👩‍💻 or flags arrive whole before we read them.
  function onCustomChange(text: string) {
    setCustom(text);
    setCustomError(false);
    clearTimeout(pause.current);
    if (text.trim()) pause.current = setTimeout(() => addCustom(text), 400);
  }

  function addCustom(text: string) {
    clearTimeout(pause.current);
    const emojis = findEmojis(text);
    if (emojis.length === 0) {
      setCustomError(text.trim().length > 0);
      return;
    }
    const next = [...value];
    let at = slot;
    for (const emoji of emojis.slice(0, RULES.emojiClueLength)) {
      next[at] = emoji;
      at = Math.min(at + 1, RULES.emojiClueLength - 1);
    }
    onChange(next.filter(Boolean).slice(0, RULES.emojiClueLength));
    setSlot(at);
    setCustom("");
    setCustomError(false);
  }

  return (
    <section>
      <SectionHead
        title="Three-emoji clue"
        aside={
          value[slot] ? (
            <button type="button" onClick={clearSlot} className="font-medium text-red-700 hover:underline">
              Clear slot {slot + 1}
            </button>
          ) : (
            "Pick a slot, then an emoji"
          )
        }
      />
      <div className="mb-3 flex gap-2">
        {Array.from({ length: RULES.emojiClueLength }, (_, i) => (
          <button
            key={i}
            aria-label={`Emoji slot ${i + 1}`}
            aria-pressed={slot === i}
            onClick={() => setSlot(i)}
            className={cn(
              "flex size-14 items-center justify-center rounded-xl border text-2xl transition",
              slot === i ? "border-amber-500 bg-amber-50 ring-4 ring-amber-500/15" : "border-slate-200 bg-white",
            )}
          >
            {value[i] ?? ""}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[...EMOJI_PALETTE, ...extras].map((emoji) => (
          <button key={emoji} type="button" onClick={() => pick(emoji)} className="flex size-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl hover:border-slate-300 hover:bg-slate-50">
            {emoji}
          </button>
        ))}
      </div>
      <div className="mt-3">
        <label htmlFor="custom-emoji" className="sr-only">
          Add your own emoji
        </label>
        <Input
          id="custom-emoji"
          value={custom}
          onChange={(e) => onCustomChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom(custom);
            }
          }}
          placeholder="Or type or paste any emoji 🦄"
          autoComplete="off"
          aria-invalid={customError || undefined}
          aria-describedby={customError ? "custom-emoji-error" : undefined}
          className="text-lg"
        />
        {customError && (
          <p id="custom-emoji-error" className="mt-1.5 text-[13px] text-red-700">
            That isn&apos;t an emoji. Use your keyboard&apos;s emoji picker (🌐 or 😀 key on phones, Win + . or Ctrl + Cmd + Space on computers).
          </p>
        )}
      </div>
    </section>
  );
}

function PleaseNoSection({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [custom, setCustom] = useState("");
  const options = [...new Set([...PLEASE_NO_PRESETS, ...value])];
  const toggle = (item: string) => onChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item].slice(0, RULES.pleaseNoMax));

  return (
    <section>
      <SectionHead title="Please no" aside="Tap to toggle" />
      <div className="flex flex-wrap gap-2">
        {options.map((item) => {
          const on = value.includes(item);
          return (
            <button
              key={item}
              aria-pressed={on}
              onClick={() => toggle(item)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition",
                on ? "border-red-200 bg-red-50 text-red-700" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
              )}
            >
              {item}
              <Icon name={on ? "x" : "plus"} size={13} />
            </button>
          );
        })}
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const item = custom.trim();
          if (item && !value.includes(item)) toggle(item);
          setCustom("");
        }}
      >
        <Input aria-label="Add your own" value={custom} maxLength={RULES.pleaseNoMaxLength} onChange={(e) => setCustom(e.target.value)} placeholder="Add your own" className="h-9 text-sm" />
        <Button type="submit" variant="secondary" size="sm">Add</Button>
      </form>
    </section>
  );
}

function BlockSection({ view, wishes, value, onChange }: { view: GroupView; wishes: MyWishes; value: string[]; onChange: (v: string[]) => void }) {
  const others = view.members.filter((m) => !m.isMe);
  const list = usePagedSearch(others, (m) => m.name);
  const full = value.length >= RULES.maxBlocks;
  const chosen = others.filter((m) => value.includes(m.id));
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <section>
      <SectionHead title="Do not match me with" aside={<span className="font-semibold tabular-nums text-amber-700">{value.length} of {RULES.maxBlocks}</span>} />
      <p className="-mt-2 mb-3 text-[13px] text-slate-500">Mutual: you won&apos;t give to or receive from them. Private to you.</p>
      {list.showSearch && (
        <>
          {/* Picks stay visible while searching or paging through other players. */}
          {chosen.length > 0 && (
            <p className="mb-2 text-[13px] text-slate-600">
              Blocked: <span className="font-medium text-slate-900">{chosen.map((m) => m.name).join(", ")}</span>
            </p>
          )}
          <SearchBox className="mb-3" value={list.query} onChange={list.setQuery} placeholder="Search players" label="Search players to block" />
        </>
      )}
      {list.total === 0 && <NoMatches query={list.query} />}
      <div className="flex flex-wrap gap-2">
        {list.items.map((member) => {
          const on = value.includes(member.id);
          const unsafe = !on && wishes.unsafeBlockIds.includes(member.id);
          return (
            <button
              key={member.id}
              aria-pressed={on}
              disabled={!on && (full || unsafe)}
              title={unsafe ? "Blocking them would make a fair draw impossible" : undefined}
              onClick={() => toggle(member.id)}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full border pl-1 pr-3 text-sm transition disabled:cursor-not-allowed disabled:opacity-40",
                on ? "border-red-700 bg-red-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
              )}
            >
              <Avatar initials={member.initials} tone={member.tone} size={30} className={on ? "ring-2 ring-white" : ""} />
              {member.name}
              {on && <Icon name="x" size={13} />}
            </button>
          );
        })}
      </div>
      {list.showPager && <Pager className="mt-3" page={list.page} pageCount={list.pageCount} total={list.total} onPage={list.setPage} />}
      {wishes.unsafeBlockIds.length > 0 && !full && (
        <div className="mt-3">
          <Notice>Some players are greyed out: blocking them would leave no fair way to draw names.</Notice>
        </div>
      )}
    </section>
  );
}

function PreviewCard({ name, riddle, emojiClue, pleaseNo }: { name: string; riddle: string; emojiClue: string[]; pleaseNo: string[] }) {
  return (
    <Card>
      <Eyebrow className="text-amber-700">Live preview</Eyebrow>
      <h3 className="mb-3 mt-1 text-[15px] font-semibold">What your Santa will see</h3>
      <div className="space-y-3 rounded-xl border border-red-100 bg-red-50/60 p-4">
        <p className="text-sm text-red-800">
          You&apos;re Santa for <span className="block text-lg font-semibold text-slate-900">{name}</span>
        </p>
        {emojiClue.length > 0 && (
          <div className="flex gap-1.5">
            {emojiClue.map((e, i) => (
              <span key={i} className="flex size-9 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-lg">{e}</span>
            ))}
          </div>
        )}
        {riddle && <p className="whitespace-pre-line text-sm leading-5 text-slate-700 [overflow-wrap:anywhere]">&ldquo;{riddle}&rdquo;</p>}
        {pleaseNo.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {pleaseNo.map((p) => (
              <span key={p} className="rounded-full border border-red-200 bg-white px-2.5 py-0.5 text-xs text-red-700">{p}</span>
            ))}
          </div>
        )}
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <Icon name="eye" size={14} /> Your blocks stay private. Nobody sees who you avoided.
      </p>
    </Card>
  );
}

function OrganizerDrawCard({ view }: { view: GroupView }) {
  const [confirming, setConfirming] = useState(false);
  const [conflict, setConflict] = useState<string[] | null>(null);
  const drawNames = useServerAction(drawNamesAction);
  const { submitted } = view.stats;
  const total = view.members.length;
  const waitingOn = view.members.filter((m) => !m.submitted).map((m) => m.name);

  async function runDraw(relax: boolean) {
    const result = await drawNames.run({ groupId: view.id, relax });
    if (!result.ok) return;
    if (result.data.ok) {
      playSound("draw");
      setConfirming(false);
      setConflict(null);
    } else {
      setConfirming(false);
      setConflict(result.data.conflictedNames);
    }
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <OrganizerLabel />
        <span className="text-sm font-semibold tabular-nums">{submitted} of {total} submitted</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-red-600 transition-all" style={{ width: `${(submitted / total) * 100}%` }} />
      </div>
      <p className="text-[13px] text-slate-500">
        {waitingOn.length ? `Waiting on ${waitingOn.slice(0, 3).join(", ")}${waitingOn.length > 3 ? ` and ${waitingOn.length - 3} more` : ""}.` : "Everyone's in. Ready when you are."}
      </p>
      <Button variant="outline" block icon={<Icon name="shuffle" />} onClick={() => setConfirming(true)}>
        End early and draw names
      </Button>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => runDraw(false)}
        loading={drawNames.pending}
        title="Draw names now?"
        description={waitingOn.length ? `${waitingOn.length} ${waitingOn.length === 1 ? "player hasn't" : "players haven't"} locked in their wishes. Their lists will stay as they are.` : "Wishlists close and everyone gets their match."}
        confirmLabel="Draw names"
      />
      <ConfirmDialog
        open={conflict !== null}
        onClose={() => setConflict(null)}
        onConfirm={() => runDraw(true)}
        loading={drawNames.pending}
        title="These blocks can't all be honoured"
        description="There's no way to draw names that respects every block."
        confirmLabel="Relax conflicts & auto-draw"
      >
        <div className="mb-4">
          <Notice>
            Blocks involving <strong className="font-semibold">{conflict?.join(", ")}</strong> leave too few options. We&apos;ll ignore the fewest blocks needed and draw.
          </Notice>
        </div>
      </ConfirmDialog>
    </Card>
  );
}
