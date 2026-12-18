"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/hooks/useSession";
import { useMe } from "@/hooks/useMe";
import { Spinner } from "@/components/ui/misc";

/** Client-side guard. The proxy redirects too; this covers the desktop build, which has no proxy. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, loading } = useSession();
  const router = useRouter();
  const me = useMe(!!session);
  useEffect(() => {
    if (!loading && !session) router.replace("/login");
  }, [loading, session, router]);
  if (loading || !session) return <Spinner label="Starting up" />;
  if (me.isError) {
    return (
      <div role="alert" className="m-8 rounded-lg bg-dex-screen p-6 text-dex-screen-ink">
        <p className="font-semibold">DevDex could not load your studio.</p>
        <p className="mt-1 text-sm">{me.error.message}</p>
      </div>
    );
  }
  if (!me.data) return <Spinner label="Loading studio" />;
  return <>{children}</>;
}
