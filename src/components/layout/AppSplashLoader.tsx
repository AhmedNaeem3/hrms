"use client";

import { Fraunces, IBM_Plex_Mono } from "next/font/google";
import { useEffect, useState } from "react";

const fraunces = Fraunces({ subsets: ["latin"], weight: "500", variable: "--font-hrms-serif" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-hrms-mono" });

const STATUS_MESSAGES = [
  "Authenticating workspace…",
  "Fetching employee records…",
  "Syncing attendance data…",
  "Preparing dashboard…",
];

interface AppSplashLoaderProps {
  fullScreen?: boolean;
}

export function AppSplashLoader({ fullScreen = true }: AppSplashLoaderProps) {
  const [statusIndex, setStatusIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStatusIndex((i) => (i + 1) % STATUS_MESSAGES.length);
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className={`${fraunces.variable} ${plexMono.variable} flex items-center justify-center bg-canvas text-ink ${
        fullScreen ? "fixed inset-0 z-[9999]" : "h-full min-h-100 w-full"
      }`}
      style={{ fontFamily: "var(--font-hrms-mono)" }}
    >
      <div className="flex flex-col items-center gap-9">
        <div className="hrms-emblem h-28 w-28">
          <svg viewBox="0 0 112 112">
            <circle className="hrms-ring-outer" cx="56" cy="56" r="50" />
            <circle className="hrms-ring-mid" cx="56" cy="56" r="34" />
            <circle className="hrms-core" cx="56" cy="56" r="10" />
            <circle className="hrms-node" cx="56" cy="14" r="3" />
            <circle className="hrms-node" cx="94" cy="76" r="3" style={{ animationDelay: "0.5s" }} />
            <circle className="hrms-node" cx="18" cy="76" r="3" style={{ animationDelay: "1s" }} />
          </svg>
        </div>

        <div className="text-center">
          <div
            className="text-ink"
            style={{ fontFamily: "var(--font-hrms-serif)", fontWeight: 500, fontSize: 30, letterSpacing: "0.04em" }}
          >
            HRMS Portal
          </div>
          <div className="mt-2 uppercase text-brand-green-dark" style={{ fontSize: 10.5, letterSpacing: "0.42em" }}>
            Human Resource Management System
          </div>
        </div>

        <div className="hrms-track" />

        <div className="flex items-center gap-2.5 text-[10.5px] uppercase tracking-[0.15em] text-steel">
          <span className="hrms-dot h-1.25 w-1.25 rounded-full bg-brand-green" />
          <span className="min-w-37.5 text-left">{STATUS_MESSAGES[statusIndex]}</span>
        </div>
      </div>
    </div>
  );
}
