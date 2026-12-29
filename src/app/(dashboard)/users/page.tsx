"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, ShieldCheck, History } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { PageHeader, LoadingState, TableShell } from "@/components/shared/page-helpers";
import { ROLE_LABELS, ROLE_NAMES, type RoleName } from "@/lib/permissions";
import { format } from "date-fns";

export default function UsersPage() {
  const [tab, setTab] = useState<"users" | "audit">("users");
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "STAFF" as RoleName,
  });

  async function load() {
    setLoading(true);
    try {
      const [uRes, aRes] = await Promise.all([fetch("/api/users"), fetch("/api/audit-logs")]);
      const [uData, aData] = await Promise.all([uRes.json(), aRes.json()]);
      if (!uRes.ok) throw new Error(uData.error || "Forbidden");
      setUsers(uData.items || []);
      setLogs(aData.items || []);
    } catch (err: any) {
      toast.error(err.message || "Unable to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("User created");
      setModalOpen(false);
      setForm({ name: "", email: "", password: "", phone: "", role: "STAFF" });
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(u: any) {
    try {
      const next = u.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
      const res = await fetch(`/api/users/${u._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) throw new Error("Failed to update user");
      toast.success(`User ${next.toLowerCase()}`);
      load();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/users/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("User deleted");
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Users, Roles & Audit Logs"
        description="Manage RBAC accounts with server-side permission enforcement and activity history."
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add User
          </Button>
        }
      />

      <Card>
        <div className="p-3 border-b border-slate-100 flex gap-1.5">
          <Button
            size="sm"
            variant={tab === "users" ? "default" : "ghost"}
            onClick={() => setTab("users")}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Users ({users.length})
          </Button>
          <Button
            size="sm"
            variant={tab === "audit" ? "default" : "ghost"}
            onClick={() => setTab("audit")}
          >
            <History className="h-3.5 w-3.5" /> Audit Logs ({logs.length})
          </Button>
        </div>

        <CardContent className="p-0">
          {loading ? (
            <LoadingState />
          ) : tab === "users" ? (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{u.name}</td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <Badge variant="info">{ROLE_LABELS[u.role as RoleName] || u.role}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.status === "ACTIVE" ? "success" : "danger"}>
                        {u.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {u.lastLoginAt ? format(new Date(u.lastLoginAt), "dd MMM, HH:mm") : "Never"}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <Button size="sm" variant="outline" onClick={() => toggleStatus(u)}>
                        {u.status === "ACTIVE" ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => setDeleteTarget(u)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          ) : (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {logs.map((l) => (
                  <tr key={l._id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">
                      {format(new Date(l.createdAt), "dd MMM yy, HH:mm")}
                    </td>
                    <td className="px-4 py-2.5 font-medium">{l.userName || "System"}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant="neutral">{l.action}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{l.entityType}</td>
                    <td className="px-4 py-2.5 text-slate-600">{l.details}</td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </CardContent>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create ERP User">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <Label>Full Name *</Label>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <Label>Email *</Label>
            <Input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Password *</Label>
              <Input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div>
              <Label>Role *</Label>
              <Select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as RoleName })}
              >
                {ROLE_NAMES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Creating..." : "Create User"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Delete user "${deleteTarget?.email}"?`}
        confirmText="Delete"
      />
    </div>
  );
}
