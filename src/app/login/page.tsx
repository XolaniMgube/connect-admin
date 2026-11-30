import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { BrandWordmark } from "@/components/layout/brand";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <BrandWordmark />
        </div>
        <div className="rounded-2xl border bg-card p-6 shadow-xs sm:p-7">
          <h1 className="text-lg font-semibold">Sign in</h1>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">Use your AfriConnect staff account.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Forgot your password? Ask an administrator.
        </p>
      </div>
    </main>
  );
}
