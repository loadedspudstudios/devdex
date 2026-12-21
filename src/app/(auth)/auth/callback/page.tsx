"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { Spinner } from "@/components/ui/misc";

function Callback() {
  const router = useRouter();
  const params = useSearchParams();
  const [exchangeError, setError] = useState<string | null>(null);
  const failure = params.get("error_description");
  const error = failure ?? exchangeError;
  useEffect(() => {
    const supabase = supabaseBrowser();
    const code = params.get("code");
    if (failure) return;
    const tokenHash = params.get("token_hash");
    const type = params.get("type") as EmailOtpType | null;
    const finish = async () => {
      if (tokenHash && type) {
        // Works across browsers and devices (e-mail template links to /auth/callback?token_hash=…).
        const { error: err } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
        if (err) return setError(err.message);
      } else if (code) {
        const { error: err } = await supabase.auth.exchangeCodeForSession(code);
        if (err) {
          // The browser client may already have exchanged it on load.
          const { data } = await supabase.auth.getSession();
          if (!data.session) return setError(err.message);
        }
      }
      router.replace("/");
    };
    void finish();
  }, [params, router, failure]);
  if (error) {
    return (
      <p role="alert" className="m-8 rounded-lg bg-dex-screen p-6 text-dex-screen-ink">
        Sign-in failed: {error}. <a className="underline" href="/login">Try again</a>
      </p>
    );
  }
  return <Spinner label="Signing you in" />;
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<Spinner label="Signing you in" />}>
      <Callback />
    </Suspense>
  );
}
