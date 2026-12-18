import { BADGE_TEXT } from "@/lib/site";
import { NoUploadIcon } from "./icons";

/** The promise every tool makes, shown next to the tool itself. */
export function LocalBadge({ className = "" }: { className?: string }) {
  return (
    <p
      className={`inline-flex items-center gap-2 rounded-full border border-seal/40 bg-seal/10 py-1.5 pl-2.5 pr-3.5 text-sm font-semibold text-seal ${className}`}
    >
      <NoUploadIcon className="shrink-0" />
      <span>{BADGE_TEXT}</span>
    </p>
  );
}
