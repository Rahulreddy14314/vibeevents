"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function GoogleOAuthButton({ nextPath = "/dashboard" }: { nextPath?: string }) {
  const [loading, setLoading] = useState(false);

  const handleGoogle = async () => {
    try {
      setLoading(true);
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (error) {
        toast.error(error.message);
        setLoading(false);
      }
    } catch {
      toast.error("Google OAuth is not configured yet.");
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      className="w-full h-11"
      onClick={handleGoogle}
      disabled={loading}
    >
      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M21.35 11.1H12v2.92h5.35c-.23 1.48-1.69 4.35-5.35 4.35-3.22 0-5.85-2.67-5.85-5.97s2.63-5.97 5.85-5.97c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.69 3.88 14.55 3 12 3 6.97 3 2.9 7.07 2.9 12.1S6.97 21.2 12 21.2c6.93 0 8.64-4.86 8.64-7.38 0-.5-.05-.88-.12-1.26z"
        />
      </svg>
      {loading ? "Connecting Google..." : "Continue with Google"}
    </Button>
  );
}
