import { Copy, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { formatHash, copyToClipboard } from "@/lib/utils";

export function HashDisplay({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    copyToClipboard(hash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!hash) return <span className="text-muted-foreground italic text-xs">Unverified</span>;

  return (
    <div 
      className="inline-flex items-center gap-2 bg-slate-100/80 px-3 py-1.5 rounded-lg border border-slate-200 shadow-inner group"
      title={hash}
    >
      <span className="font-mono text-[11px] font-medium text-slate-600 tracking-wider">
        {formatHash(hash)}
      </span>
      <button 
        onClick={handleCopy}
        className="text-slate-400 hover:text-primary transition-colors focus:outline-none"
      >
        {copied ? <CheckCircle2 size={14} className="text-emerald-600" /> : <Copy size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />}
      </button>
    </div>
  );
}
