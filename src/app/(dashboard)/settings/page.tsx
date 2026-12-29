"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sun, Moon, Languages, ShieldCheck, Type } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { PageHeader, LoadingState } from "@/components/shared/page-helpers";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme, language, setLanguage, fontSize, setFontSize, t } = usePreferences();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/auth/account");
        const data = await res.json();
        if (res.ok && data.user) {
          setName(data.user.name || "");
          setEmail(data.user.email || "");
        }
      } catch {
        toast.error("Failed to load account settings");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleAccountSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Name and User ID (Email) are required.");
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      toast.error("New password and confirm password do not match.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/auth/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update account");

      toast.success("Account updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader title={t("settingsTitle")} description={t("settingsDesc")} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              {t("appearance")}
            </CardTitle>
            <CardDescription>{t("appearanceDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Button
              type="button"
              variant={theme === "light" ? "primary" : "outline"}
              className="flex-1"
              onClick={() => {
                setTheme("light");
                toast.success("Light theme enabled");
              }}
            >
              <Sun className="h-4 w-4" />
              {t("lightTheme")}
            </Button>
            <Button
              type="button"
              variant={theme === "dark" ? "primary" : "outline"}
              className="flex-1"
              onClick={() => {
                setTheme("dark");
                toast.success("Dark theme enabled");
              }}
            >
              <Moon className="h-4 w-4" />
              {t("darkTheme")}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Languages className="h-4 w-4" />
              {t("language")}
            </CardTitle>
            <CardDescription>{t("languageDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Button
              type="button"
              variant={language === "en" ? "primary" : "outline"}
              className="flex-1"
              onClick={() => {
                setLanguage("en");
                toast.success("Language changed to English");
              }}
            >
              {t("english")}
            </Button>
            <Button
              type="button"
              variant={language === "gu" ? "primary" : "outline"}
              className="flex-1"
              onClick={() => {
                setLanguage("gu");
                toast.success("ભાષા ગુજરાતીમાં બદલાઈ ગઈ છે");
              }}
            >
              {t("gujarati")}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Type className="h-4 w-4" />
            {t("fontSize")}
          </CardTitle>
          <CardDescription>{t("fontSizeDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant={fontSize === "medium" ? "primary" : "outline"}
            className="flex-1 min-w-[120px]"
            onClick={() => {
              setFontSize("medium");
              toast.success(`${t("fontSize")}: ${t("fontMedium")}`);
            }}
          >
            {t("fontMedium")}
          </Button>
          <Button
            type="button"
            variant={fontSize === "large" ? "primary" : "outline"}
            className="flex-1 min-w-[120px]"
            onClick={() => {
              setFontSize("large");
              toast.success(`${t("fontSize")}: ${t("fontLarge")}`);
            }}
          >
            {t("fontLarge")}
          </Button>
          <Button
            type="button"
            variant={fontSize === "xlarge" ? "primary" : "outline"}
            className="flex-1 min-w-[120px]"
            onClick={() => {
              setFontSize("xlarge");
              toast.success(`${t("fontSize")}: ${t("fontXLarge")}`);
            }}
          >
            {t("fontXLarge")}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            {t("accountSecurity")}
          </CardTitle>
          <CardDescription>{t("accountSecurityDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAccountSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>{t("fullName")} *</Label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <Label>{t("userIdEmail")} *</Label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <div>
                <Label>{t("currentPassword")}</Label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder={t("currentPasswordPlaceholder")}
                />
              </div>
              <div>
                <Label>{t("newPassword")}</Label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t("newPasswordPlaceholder")}
                />
              </div>
              <div>
                <Label>{t("confirmPassword")}</Label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t("confirmPasswordPlaceholder")}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? t("saving") : t("saveChanges")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
