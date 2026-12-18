import Link from "next/link";
import { Icon } from "./ui/icon";

export function Wordmark() {
  return (
    <Link href="/home" className="inline-flex items-center gap-2 text-[15px] font-semibold text-white">
      <span className="text-amber-300">
        <Icon name="gift" size={20} />
      </span>
      Secret Santa
    </Link>
  );
}
