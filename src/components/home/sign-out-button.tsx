"use client";

import { signOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useServerAction } from "@/hooks/use-server-action";

export function SignOutButton() {
  const { run, pending } = useServerAction(signOutAction);
  return (
    <Button variant="glass" size="sm" loading={pending} icon={<Icon name="logout" size={16} />} onClick={() => run(undefined)}>
      Sign out
    </Button>
  );
}
