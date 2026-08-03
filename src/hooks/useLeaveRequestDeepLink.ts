"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

const PARAM_NAME = "leaveRequestId";

export function useLeaveRequestDeepLink() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const requestId = searchParams.get(PARAM_NAME);

  function open(id: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set(PARAM_NAME, id);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function close() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(PARAM_NAME);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return { requestId, open, close };
}
