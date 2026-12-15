"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { forgotPasswordSchema } from "@/lib/validations";
import { forgotPasswordAction } from "@/app/actions/auth";
import { APP_CONFIG } from "@/lib/config";
import { SplitAuthLayout } from "@/components/auth/split-auth-layout";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  const form = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotValues) => {
    setSubmitting(true);
    const res = await forgotPasswordAction(values);
    setSubmitting(false);
    if (res?.error) {
      toast.error(res.error);
      return;
    }
    setSent(res?.success ?? "Reset link dispatched.");
  };

  return (
    <SplitAuthLayout
      eyebrow="Account Recovery"
      statement="Request a password reset link."
      footnote={APP_CONFIG.name}
    >
      {sent ? (
        <div className="space-y-6 border border-border p-8 bg-card">
          <h2 className="font-display text-3xl">Check your inbox</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">{sent}</p>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Return to Sign In</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-7">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Reset Password
            </div>
            <h2 className="mt-2 font-display text-3xl tracking-[-0.02em]">
              Verify email
            </h2>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Registered Email</Label>
              <Input
                id="email"
                variant="underline"
                type="email"
                placeholder="name@university.edu"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="font-mono text-[11px] text-foreground underline">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>
            <Button type="submit" className="w-full h-11" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending
                </>
              ) : (
                <>
                  Send Reset Link <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </form>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
          </Link>
        </div>
      )}
    </SplitAuthLayout>
  );
}
