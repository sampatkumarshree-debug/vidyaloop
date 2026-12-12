import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../util";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  children: ReactNode;
}

export default function Card({ padded = true, className, children, ...rest }: CardProps) {
  return (
    <div className={cx("panel", padded && "panel-pad", className)} {...rest}>
      {children}
    </div>
  );
}
