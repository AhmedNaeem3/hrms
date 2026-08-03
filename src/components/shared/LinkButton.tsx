"use client";

import { Loader2 } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function LinkPendingIcon({ icon, className = "h-4 w-4 shrink-0" }: { icon: ReactNode; className?: string }) {
  const { pending } = useLinkStatus();

  if (pending) {
    return <Loader2 aria-hidden="true" className={`${className} animate-spin`} />;
  }

  return <>{icon}</>;
}

interface LinkButtonProps extends ComponentProps<typeof Link> {
  icon?: ReactNode;
}

export function LinkButton({ icon, children, ...linkProps }: LinkButtonProps) {
  return (
    <Link {...linkProps}>
      {icon ? <LinkPendingIcon icon={icon} /> : null}
      {children}
    </Link>
  );
}
