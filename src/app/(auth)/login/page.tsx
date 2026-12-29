"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Sign in failed");
        return;
      }
      toast.success(`Welcome back, ${data.user.name}`);
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Network error while signing in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#f4f6fa]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#0b1628] text-white p-12">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-lg shadow">
            W
          </div>
          <div>
            <div className="font-semibold text-base tracking-tight">Wholesale ERP</div>
            <div className="text-xs text-slate-400">
              Complete Trade &amp; Distribution Platform
            </div>
          </div>
        </div>

        <div className="max-w-md space-y-4">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            Manage inventory, GST billing, ledgers, and analytics from one workspace.
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Built for wholesale distributors dealing in legally permitted tobacco, paan,
            bidi, and general trade products with full MongoDB persistence and
            role-based access control.
          </p>
          <div className="flex items-center gap-2 pt-2 text-xs text-blue-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Protected routes, atomic stock ledger &amp; audit trail</span>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Wholesale Business Management ERP &bull; Powered by Next.js &amp; MongoDB Atlas
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
          <div className="mb-6">
            <div className="lg:hidden flex items-center gap-2.5 mb-5">
              <div className="h-9 w-9 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold">
                W
              </div>
              <span className="font-semibold text-slate-900">Wholesale ERP</span>
            </div>
            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
              Sign in to Admin Dashboard
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your authorized credentials to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@wholesaleerp.in"
                  className="pl-9"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pl-9"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" className="w-full h-10" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          <div className="mt-6 rounded-lg bg-slate-50 border border-slate-200/80 p-3 text-[11px] text-slate-600">
            <div className="font-medium text-slate-800 mb-1">First-time setup?</div>
            Configure <code className="text-blue-700">MONGODB_URI</code> in{" "}
            <code>.env.local</code> and run{" "}
            <code className="text-blue-700">npm run seed</code> to create the default Super Admin account.
          </div>
        </div>
      </div>
    </div>
  );
}
