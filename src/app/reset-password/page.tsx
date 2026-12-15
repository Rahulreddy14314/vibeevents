"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { resetPasswordSchema } from "@/lib/validations";
import { resetPasswordAction } from "@/app/actions/auth";
import { APP_CONFIG } from "@/lib/config";
import { SplitAuthLayout } from "@/components/auth/split-auth-layout";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

type ResetValues = z.infer<typeof resetPasswordSchema>;

export default function ResetPasswordPage() {
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<ResetValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onSubmit = async (values: ResetValues) => {
    setSubmitting(true);
    const res = await resetPasswordAction(values);
    if (res?.error) {
      toast.error(res.error);
      setSubmitting(false);
    }
  };

  return (
    <SplitAuthLayout
      eyebrow="Account Recovery"
      statement="Set a new password for your account."
      footnote={APP_CONFIG.name}
    >
      <div className="space-y-7">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Update Credentials
          </div>
          <h2 className="mt-2 font-display text-3xl tracking-[-0.02em]">
            New password
          </h2>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="password">New Password</Label>
            <Input
              id="password"
              variant="underline"
              type="password"
              placeholder="Minimum 8 characters"
              {...form.register("password")}
            />
            {form.formState.errors.password && (
              <p className="font-mono text-[11px] text-foreground underline">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input
              id="confirmPassword"
              variant="underline"
              type="password"
              placeholder="Re-enter password"
              {...form.register("confirmPassword")}
            />
            {form.formState.errors.confirmPassword && (
              <p className="font-mono text-[11px] text-foreground underline">
                {form.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full h-11" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating
              </>
            ) : (
              <>
                Update Password <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Button>
        </form>
      </div>
    </SplitAuthLayout>
  );
}
