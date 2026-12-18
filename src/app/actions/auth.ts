"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/validations";

async function getClientIp() {
  const hdrs = await headers();
  return (
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("x-real-ip") ||
    "unknown"
  );
}

export async function volunteerLoginAction(formData: {
  email: string;
  password: string;
  redirectTo?: string;
}) {
  const ip = await getClientIp();
  const limit = checkRateLimit(`auth:login:${ip}`, 12, 60_000);
  if (!limit.allowed) {
    return { error: "Too many login attempts. Please wait a minute and try again." };
  }

  const parsed = loginSchema.safeParse(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { error: error?.message ?? "Invalid email or password" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  if (profile?.role === "admin") {
    redirect("/admin");
  }

  const safeRedirect =
    formData.redirectTo && formData.redirectTo.startsWith("/dashboard")
      ? formData.redirectTo
      : "/dashboard";
  redirect(safeRedirect);
}

export async function volunteerSignupAction(formData: {
  full_name: string;
  email: string;
  phone: string;
  password: string;
}) {
  const ip = await getClientIp();
  const limit = checkRateLimit(`auth:signup:${ip}`, 8, 60_000);
  if (!limit.allowed) {
    return { error: "Too many signup attempts. Please wait a minute and try again." };
  }

  const parsed = signupSchema.safeParse(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid signup details" };
  }

  const hdrs = await headers();
  const origin =
    hdrs.get("origin") ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
      data: {
        full_name: parsed.data.full_name,
        phone: parsed.data.phone,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // If email confirmation is disabled on the Supabase project, session exists immediately
  if (data.session) {
    redirect("/dashboard");
  }

  return {
    success:
      "Check your inbox. We sent a verification link to confirm your email before entering your RapidCrew dashboard.",
  };
}

export async function adminLoginAction(formData: {
  email: string;
  password: string;
  redirectTo?: string;
}) {
  const ip = await getClientIp();
  const limit = checkRateLimit(`auth:admin-login:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return { error: "Too many admin login attempts. Please wait a minute." };
  }

  const parsed = loginSchema.safeParse(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { error: error?.message ?? "Invalid organiser credentials" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    return {
      error:
        "Access denied. This account does not have organiser admin privileges.",
    };
  }

  const safeRedirect =
    formData.redirectTo && formData.redirectTo.startsWith("/admin") && formData.redirectTo !== "/admin/login"
      ? formData.redirectTo
      : "/admin";
  redirect(safeRedirect);
}

export async function forgotPasswordAction(formData: { email: string }) {
  const ip = await getClientIp();
  const limit = checkRateLimit(`auth:forgot:${ip}`, 6, 60_000);
  if (!limit.allowed) {
    return { error: "Too many reset requests. Please wait a minute." };
  }

  const parsed = forgotPasswordSchema.safeParse(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid email" };
  }

  const hdrs = await headers();
  const origin =
    hdrs.get("origin") ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000";

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return { error: error.message };
  }

  return {
    success:
      "If an account exists for that email, a password reset link is on its way.",
  };
}

export async function resetPasswordAction(formData: {
  password: string;
  confirmPassword: string;
}) {
  const parsed = resetPasswordSchema.safeParse(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid password" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  redirect("/dashboard");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
