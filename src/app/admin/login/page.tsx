"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { loginSchema } from "@/lib/validations";
import { adminLoginAction } from "@/app/actions/auth";
import { APP_CONFIG } from "@/lib/config";
import { SplitAuthLayout } from "@/components/auth/split-auth-layout";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

type AdminLoginValues = z.infer<typeof loginSchema>;

function AdminLoginForm() {
  const params = useSearchParams();
  const redirectTo = params.get("redirect") || "/admin";
  const urlError = params.get("error");
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<AdminLoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: AdminLoginValues) => {
    setSubmitting(true);
    const res = await adminLoginAction({ ...values, redirectTo });
    if (res?.error) {
      toast.error(res.error);
      setSubmitting(false);
    }
  };

  return (
    <SplitAuthLayout
      eyebrow="Organiser Administration"
      statement="Production command and roster verification."
      footnote={`${APP_CONFIG.name} / Restricted`}
    >
      <div className="space-y-7">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Provisioned Organisers Only
          </div>
          <h2 className="mt-2 font-display text-3xl tracking-[-0.02em]">
            Admin sign in
          </h2>
        </div>

        {urlError === "admin_required" && (
          <div className="flex items-start gap-2.5 border border-foreground/45 p-3.5 font-mono text-[11px] text-foreground">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Signed-in account does not hold administrator privileges. Sign in
              with a provisioned organiser account.
            </span>
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="admin-email">Organiser Email</Label>
            <Input
              id="admin-email"
              variant="underline"
              type="email"
              autoComplete="email"
              placeholder="organiser@vibeevents.example"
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
              <Label htmlFor="admin-password">Password</Label>
              <Link
                href="/forgot-password"
                className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground"
              >
                Reset
              </Link>
            </div>
            <Input
              id="admin-password"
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
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Verifying role
              </>
            ) : (
              <>
                Enter Console <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Button>
        </form>

        <div className="border-t border-border pt-5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
          Volunteer account?{" "}
          <Link href="/login" className="text-foreground underline underline-offset-4">
            Volunteer sign in
          </Link>
        </div>
      </div>
    </SplitAuthLayout>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
