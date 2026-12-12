import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../util";

export type ChipTone = "neutral" | "brand" | "success" | "warn" | "danger";

const TONE_CLASS: Record<ChipTone, string> = {
  neutral:
    "border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  brand:
    "border border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200",
  success: "border border-tutor/30 bg-tutor/5 text-tutor dark:bg-tutor/15",
  warn: "border border-assessor/30 bg-assessor/5 text-assessor dark:bg-assessor/15",
  danger: "border border-diagnostician/30 bg-diagnostician/5 text-diagnostician dark:bg-diagnostician/15",
};

export interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: ChipTone;
  children: ReactNode;
}

export default function Chip({ tone = "neutral", className, children, ...rest }: ChipProps) {
  return (
    <span className={cx("chip", TONE_CLASS[tone], className)} {...rest}>
      {children}
    </span>
  );
}
