"use client";

import type { EmailOtpType } from "@supabase/supabase-js";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function destinationForType(type: string | null): string {
  switch (type) {
    case "invite":
      return "/accept-invite";
    case "recovery":
      return "/reset-password";
    default:
      return "/dashboard";
  }
}

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function completeAuth() {
      const supabase = createSupabaseBrowserClient();
      const explicitNext = searchParams.get("next");

      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
        if (!error) {
          router.replace(explicitNext ?? destinationForType(hashParams.get("type")));
          return;
        }
      }

      const tokenHash = searchParams.get("token_hash");
      const type = searchParams.get("type") as EmailOtpType | null;
      if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
        if (!error) {
          router.replace(explicitNext ?? destinationForType(type));
          return;
        }
      }

      const code = searchParams.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          router.replace(explicitNext ?? "/dashboard");
          return;
        }
      }

      if (!cancelled) {
        setFailed(true);
      }
    }

    completeAuth();

    return () => {
      cancelled = true;
    };
  }, [router, searchParams]);

  useEffect(() => {
    if (failed) {
      router.replace("/login?error=auth-callback-failed");
    }
  }, [failed, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-12">
      <p className="text-body-sm text-steel">
        {failed ? "This link is invalid or has expired." : "Verifying your invitation…"}
      </p>
    </div>
  );
}
