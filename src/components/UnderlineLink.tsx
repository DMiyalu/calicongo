import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { SmartLink } from "./SmartLink";

/** Même soulignement animé que ArrowLink, sans cercle : menu et footer. */
export function UnderlineLink({ className, ...props }: ComponentProps<typeof SmartLink>) {
  return (
    <SmartLink className={cn("u-grow pb-[3px] [--u-d:0.5s] [--u-h:1.5px]", className)} {...props} />
  );
}
