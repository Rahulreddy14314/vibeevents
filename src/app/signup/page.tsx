"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { signupSchema } from "@/lib/validations";
import { volunteerSignupAction } from "@/app/actions/auth";
import { APP_CONFIG } from "@/lib/config";
import { SplitAuthLayout } from "@/components/auth/split-auth-layout";
import { GoogleOAuthButton } from "@/components/auth/google-oauth-button";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

type SignupValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { full_name: "", email: "", phone: "", password: "" },
  });

  const onSubmit = async (values: SignupValues) => {
    setSubmitting(true);
    const res = await volunteerSignupAction(values);
    setSubmitting(false);

    if (res?.error) {
      toast.error(res.error);
      return;
    }
    if (res?.success) {
      setSuccessMsg(res.success);
      toast.success("Verification email dispatched.");
    }
  };

  return (
    <SplitAuthLayout
      eyebrow="Volunteer Portal / Registration"
      statement="Join the production roster for live concerts and conventions."
      footnote={APP_CONFIG.name}
    >
      {successMsg ? (
        <div className="space-y-6 border border-border p-8 bg-card">
          <div className="inline-flex h-10 w-10 items-center justify-center border border-foreground bg-foreground text-background">
            <Check className="h-4 w-4" />
          </div>
          <h2 className="font-display text-3xl">Verify your email</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {successMsg}
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Return to Sign In</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-7">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              New Volunteer
            </div>
            <h2 className="mt-2 font-display text-3xl tracking-[-0.02em]">
              Create account
            </h2>
          </div>

          <GoogleOAuthButton nextPath="/dashboard" />

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Or register with email
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="full_name">Full Legal Name</Label>
              <Input
                id="full_name"
                variant="underline"
                placeholder="Ananya Rao"
                {...form.register("full_name")}
              />
              {form.formState.errors.full_name && (
                <p className="font-mono text-[11px] text-foreground underline">
                  {form.formState.errors.full_name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                variant="underline"
                type="email"
                placeholder="ananya@university.edu"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="font-mono text-[11px] text-foreground underline">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                variant="underline"
                type="tel"
                placeholder="+91 90001 20001"
                {...form.register("phone")}
              />
              {form.formState.errors.phone && (
                <p className="font-mono text-[11px] text-foreground underline">
                  {form.formState.errors.phone.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                variant="underline"
                type="password"
                placeholder="Min 8 chars, 1 uppercase, 1 number"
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
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Creating account
                </>
              ) : (
                <>
                  Create Account <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </form>

          <div className="border-t border-border pt-5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
            Already registered?{" "}
            <Link href="/login" className="text-foreground underline underline-offset-4">
              Sign in
            </Link>
          </div>
        </div>
      )}
    </SplitAuthLayout>
  );
}
