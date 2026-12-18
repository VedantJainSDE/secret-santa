"use client";

import { useState } from "react";
import { deleteGroupAction } from "@/app/actions/group";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { useServerAction } from "@/hooks/use-server-action";
import { cn } from "@/lib/cn";

const goHome = () => "/home";

/**
 * Organizer-only "Delete group", with a confirmation step. `look="icon"` is a small trash button
 * for the home page cards; `look="header"` sits on the red group header and goes home afterwards.
 */
export function DeleteGroupButton({
  groupId,
  name,
  members,
  look,
  className,
}: {
  groupId: string;
  name: string;
  members: number;
  look: "icon" | "header";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const leaving = look === "header";
  const remove = useServerAction(deleteGroupAction, leaving ? { navigateTo: goHome } : {});

  const confirm = async () => {
    const result = await remove.run({ groupId, leaving });
    if (result.ok) setOpen(false);
  };
  const others = members - 1;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Delete ${name}`}
        title="Delete group"
        className={cn(
          look === "icon"
            ? "flex size-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
            : "flex h-9 items-center gap-2 rounded-[9px] border border-white/20 bg-white/10 px-2.5 text-sm font-medium text-white transition hover:bg-white/20",
          className,
        )}
      >
        <Icon name="trash" size={look === "icon" ? 16 : 17} />
        {look === "header" && <span className="hidden sm:inline">Delete group</span>}
      </button>

      <Modal
        open={open}
        onClose={() => !remove.pending && setOpen(false)}
        title={`Delete “${name}”?`}
        description={
          others > 0
            ? `This removes the group for you and ${others} other ${others === 1 ? "player" : "players"}, with every wishlist, match and question in it. It can't be undone.`
            : "This removes the group with everything in it. It can't be undone."
        }
      >
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => setOpen(false)} disabled={remove.pending}>
            Keep it
          </Button>
          <Button icon={<Icon name="trash" size={16} />} loading={remove.pending} onClick={() => void confirm()}>
            Delete group
          </Button>
        </div>
      </Modal>
    </>
  );
}
