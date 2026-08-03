"use client";

import { createContext, useContext } from "react";

import type { Session, SessionProviderProps } from "@/types/auth";

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ session, children }: SessionProviderProps) {
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);

  if (!session) {
    throw new Error("useSession must be used within a SessionProvider");
  }

  return session;
}
