import { cn } from "@/lib/utils";

type Status = "pending" | "verified" | "active" | "flagged";

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const normStatus = status.toLowerCase() as Status;
  
  const variants = {
    pending: "bg-amber-100 text-amber-800 border-amber-200 shadow-amber-500/10",
    verified: "bg-emerald-100 text-emerald-800 border-emerald-200 shadow-emerald-500/10",
    active: "bg-blue-100 text-blue-800 border-blue-200 shadow-blue-500/10",
    flagged: "bg-rose-100 text-rose-800 border-rose-200 shadow-rose-500/10",
  };

  const defaultVariant = "bg-slate-100 text-slate-800 border-slate-200 shadow-slate-500/10";
  const selectedVariant = variants[normStatus] || defaultVariant;

  return (
    <span className={cn(
      "inline-flex items-center justify-center px-3 py-1 text-xs font-bold rounded-full border shadow-sm capitalize tracking-wide",
      selectedVariant,
      className
    )}>
      {status}
    </span>
  );
}
