"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import type { RoleRecord, StaffAccount } from "@/model/auth.model";
import {
  createRole,
  createStaffUser,
  deleteRole,
  deleteStaffUser,
  fetchStaffUsers,
  updateRole,
  updateStaffUser,
} from "@/services/staff.service";
import { SkeletonBox, TableBodySkeletonRows } from "@/components/ui/Skeleton";
import type { AdminRoute, RolePermissions } from "@/utils/permissions";
import { useStaff } from "./StaffAuthGate";

interface StaffFormState {
  name: string;
  username: string;
  password: string;
  roleId: string;
  isActive: boolean;
}

interface RoleFormState {
  name: string;
  code: string;
  description: string;
  permissions: RolePermissions;
}

const ADMIN_ROUTE_OPTIONS: Array<{ route: AdminRoute; label: string }> = [
  { route: "/admin/tables", label: "Tables" },
  { route: "/admin/kds", label: "Kitchen Display" },
  { route: "/admin/menu", label: "Menus" },
  { route: "/admin/feedback", label: "Feedbacks" },
  { route: "/admin/inquiries", label: "Sales Inquiry" },
  { route: "/admin/tips", label: "Tips" },
  { route: "/admin/staff", label: "Staff" },
];

const PERMISSION_TOGGLES: Array<{
  key: Exclude<keyof RolePermissions, "allowedRoutes" | "defaultRoute">;
  label: string;
}> = [
    { key: "isReadOnly", label: "View-Only Mode" },
    { key: "canManageTablesAndQr", label: "Manage Tables, Zones & QR" },
    { key: "canShowDineInQr", label: "Show Dine-In QR" },
    { key: "canShowTakeawayQr", label: "Show Take-Away QR" },
    { key: "canReserveTable", label: "Reserve Tables" },
    { key: "canPrintBill", label: "Print Bills" },
    { key: "canPayOrder", label: "Mark Orders Paid" },
    { key: "canAdvanceKitchen", label: "Advance Kitchen / Barista KDS" },
    { key: "canCompleteServedOrder", label: "Complete Served Dine-In Orders" },
    { key: "canEditMenu", label: "Edit Menu & Categories" },
    { key: "canRespondInquiries", label: "Respond to Inquiries" },
    { key: "canManageStaff", label: "Manage Staff & Roles" },
    { key: "canAccessDatabase", label: "Access Database (Drizzle Studio)" },
  ];

const EMPTY_ROLE_PERMISSIONS: RolePermissions = {
  allowedRoutes: ["/admin/tables"],
  defaultRoute: "/admin/tables",
  isReadOnly: false,
  canAccessDatabase: false,
  canManageStaff: false,
  canManageTablesAndQr: false,
  canShowDineInQr: false,
  canShowTakeawayQr: false,
  canReserveTable: false,
  canPrintBill: false,
  canPayOrder: false,
  canAdvanceKitchen: false,
  canCompleteServedOrder: false,
  canEditMenu: false,
  canRespondInquiries: false,
};

function generateStrongPassword(length = 16): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*-_";
  const all = upper + lower + digits + symbols;

  const bytes = new Uint32Array(length);
  window.crypto.getRandomValues(bytes);

  const chars: string[] = [
    upper[bytes[0] % upper.length],
    lower[bytes[1] % lower.length],
    digits[bytes[2] % digits.length],
    symbols[bytes[3] % symbols.length],
  ];
  for (let i = 4; i < length; i++) {
    chars.push(all[bytes[i] % all.length]);
  }
  // Fisher-Yates shuffle
  const shuffleBytes = new Uint32Array(chars.length);
  window.crypto.getRandomValues(shuffleBytes);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = shuffleBytes[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function slugifyRoleCode(name: string): string {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 30);
}

const ROLE_BADGE_STYLES: Record<string, string> = {
  ADMIN: "bg-slate-900 text-white",
  MANAGER: "bg-purple-100 text-purple-800",
  CASHIER: "bg-emerald-100 text-emerald-800",
  BARISTA: "bg-amber-100 text-amber-800",
  KITCHEN: "bg-orange-100 text-orange-800",
  SERVER: "bg-sky-100 text-sky-800",
};

export default function StaffManager() {
  const { staff: currentStaff } = useStaff();
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [users, setUsers] = useState<StaffAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilterId, setRoleFilterId] = useState<string>("ALL");
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [passwordCopied, setPasswordCopied] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffAccount | null>(null);
  const [form, setForm] = useState<StaffFormState>({
    name: "",
    username: "",
    password: "",
    roleId: "",
    isActive: true,
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [roleForm, setRoleForm] = useState<RoleFormState>({
    name: "",
    code: "",
    description: "",
    permissions: EMPTY_ROLE_PERMISSIONS,
  });
  const [roleSubmitting, setRoleSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const data = await fetchStaffUsers();
      setRoles(data.roles);
      setUsers(data.staff);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreateModal() {
    const defaultRole = roles.find((r) => r.code === "SERVER") ?? roles[0];
    setEditingUser(null);
    setShowModalPassword(true);
    setPasswordCopied(false);
    setForm({
      name: "",
      username: "",
      password: generateStrongPassword(16),
      roleId: defaultRole?.id ?? "",
      isActive: true,
    });
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(user: StaffAccount) {
    const fallbackRole = roles.find((r) => r.code === user.role);
    setEditingUser(user);
    setShowModalPassword(false);
    setPasswordCopied(false);
    setForm({
      name: user.name,
      username: user.username,
      password: "",
      roleId: user.roleId ?? fallbackRole?.id ?? "",
      isActive: user.isActive,
    });
    setError(null);
    setModalOpen(true);
  }

  function handleGeneratePassword() {
    const next = generateStrongPassword(16);
    setForm((prev) => ({ ...prev, password: next }));
    setShowModalPassword(true);
    setPasswordCopied(false);
  }

  async function handleCopyPassword() {
    if (!form.password.trim()) return;
    try {
      await navigator.clipboard.writeText(form.password);
      setPasswordCopied(true);
    } catch {
      setError("Could not copy automatically. Please select and copy the password manually.");
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (editingUser) {
      const res = await updateStaffUser(editingUser.id, {
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        roleId: form.roleId,
        isActive: form.isActive,
        ...(form.password.trim() ? { password: form.password } : {}),
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setNotice(`Updated account for ${res.staff.name} (@${res.staff.username}).`);
    } else {
      const res = await createStaffUser({
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        password: form.password,
        roleId: form.roleId,
        isActive: form.isActive,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setNotice(`Created personal account for ${res.staff.name} (@${res.staff.username}).`);
    }

    setModalOpen(false);
    await loadData();
  }

  async function handleToggleActive(user: StaffAccount) {
    setBusyId(user.id);
    setError(null);
    setNotice(null);
    try {
      const res = await updateStaffUser(user.id, { isActive: !user.isActive });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(user: StaffAccount) {
    if (!confirm(`Delete account "${user.name}" (@${user.username})?`)) return;
    setBusyId(user.id);
    setError(null);
    setNotice(null);
    try {
      const res = await deleteStaffUser(user.id);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setNotice(`Deleted account @${user.username}.`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  function openCreateRoleModal() {
    setEditingRole(null);
    setCodeManuallyEdited(false);
    setRoleForm({
      name: "",
      code: "",
      description: "",
      permissions: { ...EMPTY_ROLE_PERMISSIONS, allowedRoutes: ["/admin/tables"] },
    });
    setError(null);
    setRoleModalOpen(true);
  }

  function openEditRoleModal(role: RoleRecord) {
    setEditingRole(role);
    setCodeManuallyEdited(true);
    setRoleForm({
      name: role.name,
      code: role.code,
      description: role.description ?? "",
      permissions: {
        ...EMPTY_ROLE_PERMISSIONS,
        ...role.permissions,
        allowedRoutes: [...(role.permissions.allowedRoutes ?? ["/admin/tables"])],
      },
    });
    setError(null);
    setRoleModalOpen(true);
  }

  function toggleRoleRoute(route: AdminRoute) {
    setRoleForm((prev) => {
      const exists = prev.permissions.allowedRoutes.includes(route);
      let nextRoutes: AdminRoute[];
      if (exists) {
        if (prev.permissions.allowedRoutes.length <= 1) return prev;
        nextRoutes = prev.permissions.allowedRoutes.filter((r) => r !== route);
      } else {
        nextRoutes = [...prev.permissions.allowedRoutes, route];
      }
      const nextDefault = nextRoutes.includes(prev.permissions.defaultRoute)
        ? prev.permissions.defaultRoute
        : nextRoutes[0];
      return {
        ...prev,
        permissions: {
          ...prev.permissions,
          allowedRoutes: nextRoutes,
          defaultRoute: nextDefault,
        },
      };
    });
  }

  async function handleSaveRole(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setRoleSubmitting(true);

    try {
      if (editingRole) {
        const res = await updateRole(editingRole.id, {
          name: roleForm.name.trim(),
          description: roleForm.description.trim() || null,
          permissions: roleForm.permissions,
        });
        if (!res.ok) {
          setError(res.message);
          return;
        }
        setNotice(`Updated role "${res.role.name}" (${res.role.code}).`);
      } else {
        const res = await createRole({
          code: roleForm.code.trim().toUpperCase(),
          name: roleForm.name.trim(),
          description: roleForm.description.trim() || undefined,
          permissions: roleForm.permissions,
        });
        if (!res.ok) {
          setError(res.message);
          return;
        }
        setNotice(`Created new role "${res.role.name}" (${res.role.code}).`);
      }
      setRoleModalOpen(false);
      await loadData();
    } finally {
      setRoleSubmitting(false);
    }
  }

  async function handleDeleteRole(role: RoleRecord) {
    if (!confirm(`Delete custom role "${role.name}" (${role.code})?`)) return;
    setBusyId(role.id);
    setError(null);
    setNotice(null);
    try {
      const res = await deleteRole(role.id);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      if (roleFilterId === role.id) setRoleFilterId("ALL");
      setNotice(`Deleted role "${role.name}".`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  const selectedModalRole = roles.find((r) => r.id === form.roleId);
  const visibleUsers =
    roleFilterId === "ALL" ? users : users.filter((u) => u.roleId === roleFilterId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Staff Accounts &amp; Roles</h1>
          <p className="mt-1 text-sm text-slate-500">
            Admin-only user management — assign each person a role from the database and manage their personal password.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* <button
            type="button"
            onClick={openCreateRoleModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <KeyRound className="h-4 w-4" />
            Add Role
          </button> */}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Add Staff Account
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</div>
      )}
      {notice && (
        <div className="rounded-lg bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {/* Database Role Filter Pills */}
      {loading ? (
        <div className="flex flex-wrap gap-2">
          <SkeletonBox className="h-7 w-16 rounded-full" />
          <SkeletonBox className="h-7 w-20 rounded-full" />
          <SkeletonBox className="h-7 w-24 rounded-full" />
          <SkeletonBox className="h-7 w-24 rounded-full" />
          <SkeletonBox className="h-7 w-20 rounded-full" />
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRoleFilterId("ALL")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${roleFilterId === "ALL"
              ? "bg-slate-900 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
          >
            All ({users.length})
          </button>
          {roles.map((r) => {
            const count = users.filter((u) => u.roleId === r.id).length;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setRoleFilterId(r.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${roleFilterId === r.id
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
              >
                {r.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Staff Accounts Table (Passwords are one-way hashed and never displayed) */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Staff Member</th>
              <th className="px-4 py-3">Username</th>
              <th className="px-4 py-3">Assigned Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <TableBodySkeletonRows rows={5} cols={5} />
            ) : (
            visibleUsers.map((user) => {
                const isSelf = user.id === currentStaff.id;
                return (
                  <tr key={user.id} className={!user.isActive ? "bg-slate-50/70 opacity-65" : ""}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 font-semibold text-slate-900">
                        {user.name}
                        {isSelf && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            <ShieldCheck className="h-3 w-3" />
                            You
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      @{user.username}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ROLE_BADGE_STYLES[user.role] ?? "bg-slate-100 text-slate-700"
                          }`}
                      >
                        {user.roleName ?? user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isSelf || busyId === user.id}
                        onClick={() => handleToggleActive(user)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold disabled:cursor-default disabled:opacity-70 ${user.isActive
                          ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "bg-rose-100 text-rose-700 hover:bg-rose-200"
                          }`}
                      >
                        {user.isActive ? (
                          <>
                            <UserCheck className="h-3 w-3" />
                            Active
                          </>
                        ) : (
                          <>
                            <UserX className="h-3 w-3" />
                            Inactive
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="Edit user / change password"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            disabled={busyId === user.id}
                            onClick={() => handleDelete(user)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete account"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>

      {/* Database Role Rules Reference */}
      {roles.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-bold text-slate-900">
                Configured Roles &amp; Access Rules (`roles` table)
              </h2>
            </div>
            <button
              type="button"
              onClick={openCreateRoleModal}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
              New Role
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {roles.map((r) => (
              <div
                key={r.id}
                className="flex flex-col justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ROLE_BADGE_STYLES[r.code] ?? "bg-indigo-100 text-indigo-800"
                          }`}
                      >
                        {r.name}
                      </span>
                      {!r.isSystem && (
                        <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-[10px] text-slate-400">{r.code}</span>
                      {r.code !== "ADMIN" && (
                        <button
                          type="button"
                          onClick={() => openEditRoleModal(r)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                          title="Edit role permissions"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {!r.isSystem && (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleDeleteRole(r)}
                          className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 disabled:opacity-50"
                          title="Delete custom role"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {r.description && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{r.description}</p>
                  )}
                </div>

                {r.permissions?.allowedRoutes && (
                  <div className="mt-2.5 flex flex-wrap gap-1 border-t border-slate-200/60 pt-2">
                    {r.permissions.allowedRoutes.map((route) => {
                      const label =
                        ADMIN_ROUTE_OPTIONS.find((opt) => opt.route === route)?.label ?? route;
                      return (
                        <span
                          key={route}
                          className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"
                        >
                          {label}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Add / Edit Staff Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {editingUser ? `Edit ${editingUser.name}` : "New Staff Account"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Fullname *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Budi Santoso"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Username *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  pattern="[a-zA-Z0-9._-]+"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })}
                  placeholder="e.g., budi.santoso"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Assigned Role *
                </label>
                <select
                  required
                  value={form.roleId}
                  disabled={editingUser?.id === currentStaff.id}
                  onChange={(e) => setForm({ ...form, roleId: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:opacity-60"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                {selectedModalRole?.description && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    {selectedModalRole.description}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    {editingUser ? "Reset Password (Optional)" : "Personal Password *"}
                  </label>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Generate Strong
                  </button>
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <input
                      type={showModalPassword ? "text" : "password"}
                      required={!editingUser}
                      minLength={8}
                      maxLength={64}
                      value={form.password}
                      onChange={(e) => {
                        setForm({ ...form, password: e.target.value });
                        setPasswordCopied(false);
                      }}
                      placeholder={
                        editingUser
                          ? "Leave blank to keep current password"
                          : "Min 8 chars — or click Generate Strong"
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-9 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowModalPassword((s) => !s)}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
                      title={showModalPassword ? "Hide password" : "Show password"}
                    >
                      {showModalPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={!form.password.trim()}
                    onClick={handleCopyPassword}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                      passwordCopied
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {passwordCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                {(!editingUser || form.password.trim().length > 0) && (
                  <p
                    className={`mt-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                      passwordCopied
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-amber-50 text-amber-900"
                    }`}
                  >
                    {passwordCopied
                      ? "Password copied! You can now save this account."
                      : "Copy this password now before saving — for security, it will never be shown again."}
                  </p>
                )}
              </div>

              {editingUser?.id !== currentStaff.id && (
                <label className="inline-flex items-center gap-2 pt-1 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Account active (can sign in)
                </label>
              )}

              {error && (
                <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    (!editingUser || form.password.trim().length > 0) && !passwordCopied
                  }
                  title={
                    (!editingUser || form.password.trim().length > 0) && !passwordCopied
                      ? "Copy the password first before saving"
                      : undefined
                  }
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {editingUser ? "Save Changes" : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Role Modal */}
      {roleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {editingRole ? `Edit Role: ${editingRole.name}` : "Create New Role"}
              </h2>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="mt-4 space-y-4 text-sm">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Role Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={roleForm.name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setRoleForm((prev) => ({
                        ...prev,
                        name: nextName,
                        code:
                          !editingRole && !codeManuallyEdited
                            ? slugifyRoleCode(nextName)
                            : prev.code,
                      }));
                    }}
                    placeholder="e.g., Shift Supervisor"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Role Code *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingRole)}
                    minLength={2}
                    maxLength={30}
                    pattern="[A-Za-z][A-Za-z0-9_]*"
                    value={roleForm.code}
                    onChange={(e) => {
                      setCodeManuallyEdited(true);
                      setRoleForm((prev) => ({
                        ...prev,
                        code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""),
                      }));
                    }}
                    placeholder="e.g., SHIFT_SUPERVISOR"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs uppercase disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={roleForm.description}
                  onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                  placeholder="Describe what this role is responsible for"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs font-bold text-slate-800">Allowed Pages *</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {ADMIN_ROUTE_OPTIONS.map(({ route, label }) => {
                    const checked = roleForm.permissions.allowedRoutes.includes(route);
                    return (
                      <label
                        key={route}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRoleRoute(route)}
                        />
                        <span>{label}</span>
                      </label>
                    );
                  })}
                </div>

                <div className="mt-3">
                  <label className="block text-xs font-semibold text-slate-700">
                    Default Landing Page
                  </label>
                  <select
                    value={roleForm.permissions.defaultRoute}
                    onChange={(e) =>
                      setRoleForm({
                        ...roleForm,
                        permissions: {
                          ...roleForm.permissions,
                          defaultRoute: e.target.value as AdminRoute,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  >
                    {roleForm.permissions.allowedRoutes.map((route) => (
                      <option key={route} value={route}>
                        {ADMIN_ROUTE_OPTIONS.find((opt) => opt.route === route)?.label ?? route}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs font-bold text-slate-800">Action Permissions</p>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {PERMISSION_TOGGLES.map(({ key, label }) => (
                    <label
                      key={key}
                      className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(roleForm.permissions[key])}
                        onChange={(e) =>
                          setRoleForm({
                            ...roleForm,
                            permissions: {
                              ...roleForm.permissions,
                              [key]: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {error && (
                <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setRoleModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={roleSubmitting}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {roleSubmitting
                    ? "Saving..."
                    : editingRole
                      ? "Save Role"
                      : "Create Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
