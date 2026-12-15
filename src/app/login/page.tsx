"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { loginSchema } from "@/lib/validations";
import { volunteerLoginAction } from "@/app/actions/auth";
import { APP_CONFIG } from "@/lib/config";
import { SplitAuthLayout } from "@/components/auth/split-auth-layout";
import { GoogleOAuthButton } from "@/components/auth/google-oauth-button";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

type LoginValues = z.infer<typeof loginSchema>;

function VolunteerLoginForm() {
  const params = useSearchParams();
  const redirectTo = params.get("redirect") || "/dashboard";
  const urlError = params.get("error");
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginValues) => {
    setSubmitting(true);
    const res = await volunteerLoginAction({ ...values, redirectTo });
    if (res?.error) {
      toast.error(res.error);
      setSubmitting(false);
    }
  };

  return (
    <SplitAuthLayout
      eyebrow="Volunteer Portal / Sign In"
      statement="Return to your shift schedule and backstage credentials."
      footnote={APP_CONFIG.name}
    >
      <div className="space-y-8">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Account Access
          </div>
          <h2 className="mt-2 font-display text-3xl tracking-[-0.02em]">
            Sign in
          </h2>
        </div>

        {urlError && (
          <div className="border border-foreground/40 p-3 font-mono text-[11px] text-foreground">
            Authentication could not be completed. Please try signing in again.
          </div>
        )}

        <GoogleOAuthButton nextPath={redirectTo} />

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Or email
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              variant="underline"
              type="email"
              autoComplete="email"
              placeholder="name@university.edu"
              {...form.register("email")}
            />
            {form.formState.errors.email && (
              <p className="font-mono text-[11px] text-foreground underline">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground"
              >
                Forgot
              </Link>
            </div>
            <Input
              id="password"
              variant="underline"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              {...form.register("password")}
            />
            {form.formState.errors.password && (
              <p className="font-mono text-[11px] text-foreground underline">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full h-11" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Signing in
              </>
            ) : (
              <>
                Continue <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Button>
        </form>

        <div className="border-t border-border pt-5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
          No account yet?{" "}
          <Link href="/signup" className="text-foreground underline underline-offset-4">
            Register as volunteer
          </Link>
        </div>
      </div>
    </SplitAuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <VolunteerLoginForm />
    </Suspense>
  );
}
