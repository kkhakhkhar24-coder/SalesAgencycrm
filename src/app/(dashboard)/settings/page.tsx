"use client";

import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { PageHeader, LoadingState } from "@/components/shared/page-helpers";

export default function SettingsPage() {
  const [form, setForm] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/settings");
        const data = await res.json();
        setForm(data.settings || {});
      } catch {
        toast.error("Failed to load settings");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setForm(data.settings);
      toast.success("ERP settings saved");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) return <LoadingState />;

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <PageHeader
        title="Business & Compliance Settings"
        description="Configure GST invoice branding, prefixes, inventory policies, and regulatory compliance."
        actions={
          <Button type="submit" variant="primary" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Business Profile</CardTitle>
            <CardDescription>Displayed on GST Tax Invoices &amp; statements</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Business Name</Label>
              <Input
                value={form.businessName || ""}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>GSTIN</Label>
                <Input
                  value={form.gstin || ""}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  value={form.phone || ""}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Email</Label>
                <Input
                  value={form.email || ""}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div>
                <Label>Financial Year</Label>
                <Input
                  value={form.financialYear || ""}
                  onChange={(e) => setForm({ ...form, financialYear: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>Address</Label>
              <Input
                value={form.address || ""}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>City</Label>
                <Input
                  value={form.city || ""}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
              <div>
                <Label>State</Label>
                <Input
                  value={form.state || ""}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </div>
              <div>
                <Label>Pincode</Label>
                <Input
                  value={form.pincode || ""}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Invoice &amp; Numbering</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Invoice Prefix</Label>
                  <Input
                    value={form.invoicePrefix || "INV"}
                    onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Purchase Prefix</Label>
                  <Input
                    value={form.purchasePrefix || "PO"}
                    onChange={(e) => setForm({ ...form, purchasePrefix: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Receipt Prefix</Label>
                  <Input
                    value={form.receiptPrefix || "RCP"}
                    onChange={(e) => setForm({ ...form, receiptPrefix: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Invoice Terms &amp; Conditions</Label>
                <Textarea
                  value={form.invoiceTerms || ""}
                  onChange={(e) => setForm({ ...form, invoiceTerms: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Inventory &amp; Compliance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label>Business Trade License #</Label>
                <Input
                  value={form.licenseNumber || ""}
                  onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.allowNegativeStock)}
                  onChange={(e) =>
                    setForm({ ...form, allowNegativeStock: e.target.checked })
                  }
                />
                Allow negative stock (not recommended)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.requireCustomerLicenseForRegulated)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      requireCustomerLicenseForRegulated: e.target.checked,
                    })
                  }
                />
                Require customer trade authorization for regulated products
              </label>
              <div>
                <Label>Compliance Notice</Label>
                <Textarea
                  value={form.complianceDisclaimer || ""}
                  onChange={(e) =>
                    setForm({ ...form, complianceDisclaimer: e.target.value })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
