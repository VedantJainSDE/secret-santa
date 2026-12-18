export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("") || "?";

export function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

/** "₹500" for a fixed budget, "Up to ₹500" from zero, otherwise "₹300–₹500". */
export function formatBudget({ budgetMin, budgetMax }: { budgetMin: number; budgetMax: number }, currency: string) {
  if (budgetMin >= budgetMax) return formatMoney(budgetMax, currency);
  if (budgetMin === 0) return `Up to ${formatMoney(budgetMax, currency)}`;
  return `${formatMoney(budgetMin, currency)}–${formatMoney(budgetMax, currency)}`;
}

export function timeAgo(date: Date | string, now = Date.now()) {
  const seconds = Math.max(0, Math.round((now - new Date(date).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}
