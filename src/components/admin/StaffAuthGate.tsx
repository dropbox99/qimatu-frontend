"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChefHat,
  Coins,
  Database,
  Eye,
  Lock,
  LogOut,
  MessageSquare,
  QrCode,
  Search,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import type { StaffUser } from "@/model/auth.model";
import { fetchCurrentStaff, loginStaff, logoutStaff } from "@/services/admin.service";
import { fetchAdminInquiries } from "@/services/inquiry.service";
import { API_ENDPOINTS } from "@/utils/constants";
import {
  canAccessRoute,
  getRolePermissions,
  type AdminRoute,
  type RolePermissions,
} from "@/utils/permissions";
import WaiterFeedbackDrawer from "./WaiterFeedbackDrawer";

interface StaffContextValue {
  staff: StaffUser;
  permissions: RolePermissions;
}

const StaffContext = createContext<StaffContextValue | null>(null);

export function useStaff(): StaffContextValue {
  const ctx = useContext(StaffContext);
  if (!ctx) {
    throw new Error("useStaff must be used inside StaffAuthGate");
  }
  return ctx;
}

const NAV_ITEMS: Array<{
  href: AdminRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
    { href: "/admin/tables", label: "Tables", icon: QrCode },
    { href: "/admin/kds", label: "Kitchen Display", icon: ChefHat },
    { href: "/admin/menu", label: "Menus", icon: UtensilsCrossed },
    { href: "/admin/feedback", label: "Feedbacks", icon: MessageSquare },
    { href: "/admin/inquiries", label: "Sales Inquiry", icon: Search },
    { href: "/admin/tips", label: "Tips", icon: Coins },
    { href: "/admin/staff", label: "Staff", icon: Users },
  ];

export default function StaffAuthGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [authState, setAuthState] = useState<"loading" | "authed" | "unauthed">("loading");
  const [staff, setStaff] = useState<StaffUser | null>(null);
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hasOpenFeedback, setHasOpenFeedback] = useState(false);

  useEffect(() => {
    fetchCurrentStaff()
      .then((user) => {
        if (!user) {
          setAuthState("unauthed");
          return;
        }
        setStaff(user);
        setAuthState("authed");
      })
      .catch(() => setAuthState("unauthed"));
  }, []);

  // Live red dot indicator on the Feedback nav icon when open guest feedback exists
  useEffect(() => {
    if (authState !== "authed" || !staff) {
      setHasOpenFeedback(false);
      return;
    }
    const perms = getRolePermissions(staff.role, staff.permissions);
    if (!perms.allowedRoutes.includes("/admin/feedback")) {
      setHasOpenFeedback(false);
      return;
    }

    let cancelled = false;
    const checkFeedback = async () => {
      try {
        const list = await fetchAdminInquiries("OPEN");
        if (!cancelled) setHasOpenFeedback(list.length > 0);
      } catch {
        // ignore transient network errors
      }
    };

    checkFeedback();
    const es = new EventSource(API_ENDPOINTS.adminEvents);
    const onFeedbackEvent = () => {
      checkFeedback();
    };
    es.addEventListener("inquiry.created", onFeedbackEvent);
    es.addEventListener("inquiry.updated", onFeedbackEvent);

    return () => {
      cancelled = true;
      es.close();
    };
  }, [authState, staff]);

  // Redirect staff who land on a route outside their role's permissions
  useEffect(() => {
    if (authState !== "authed" || !staff) return;
    if (!canAccessRoute(staff.role, pathname, staff.permissions)) {
      const perms = getRolePermissions(staff.role, staff.permissions);
      router.replace(perms.defaultRoute);
    }
  }, [authState, staff, pathname, router]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const result = await loginStaff(username, pin);
      if (result.ok) {
        setStaff(result.staff);
        setAuthState("authed");
        setPin("");
        const perms = getRolePermissions(result.staff.role, result.staff.permissions);
        if (!canAccessRoute(result.staff.role, pathname, result.staff.permissions)) {
          router.replace(perms.defaultRoute);
        }
      } else {
        setError(result.message);
      }
    } catch {
      setError("Could not reach backend server.");
    }
  }

  async function handleLogout() {
    await logoutStaff();
    setStaff(null);
    setAuthState("unauthed");
  }

  if (authState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Checking staff session...
      </div>
    );
  }

  if (authState === "unauthed" || !staff) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-center text-xl font-bold text-slate-900">
            Qimatu Staff Login
          </h1>
          <p className="mt-1 text-center text-xs text-slate-500">
            Sign in with your personal staff account and password.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              autoFocus
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
            />
            <input
              type="password"
              required
              autoComplete="current-password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
            />
            {error && <p className="text-center text-xs text-rose-600">{error}</p>}
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Sign In
            </button>
          </form>
        </div>
      </main>
    );
  }

  const permissions = getRolePermissions(staff.role, staff.permissions);
  if (!canAccessRoute(staff.role, pathname, staff.permissions)) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Redirecting to your workspace...
      </div>
    );
  }

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    permissions.allowedRoutes.includes(item.href)
  );

  return (
    <StaffContext.Provider value={{ staff, permissions }}>
      <div className="min-h-screen bg-slate-50">
        <nav className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-bold text-slate-900">Qimatu Cafe Staff</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {visibleNavItems.map(({ href, label, icon: Icon }) => {
                  const isActive = pathname === href;
                  const showFeedbackDot = href === "/admin/feedback" && hasOpenFeedback;
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${isActive
                          ? "bg-slate-900 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                        }`}
                    >
                      <span className="relative inline-flex">
                        <Icon className="h-3.5 w-3.5" />
                        {showFeedbackDot && (
                          <span
                            aria-label="New guest feedback"
                            className={`absolute -right-1 -top-1 h-2 w-2 rounded-full bg-rose-500 ring-1 ${isActive ? "ring-slate-900" : "ring-white"
                              }`}
                          />
                        )}
                      </span>
                      {label}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {permissions.isReadOnly && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                  <Eye className="h-3 w-3" />
                  View Only
                </span>
              )}
              <span className="hidden text-xs text-slate-500 sm:inline">
                {staff.name} ({staff.roleName ?? (staff.role === "SERVER" ? "STAFF / WAITER" : staff.role)})
              </span>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </nav>
        <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
        {permissions.canAccessDatabase && (
          <a
            href="https://local.drizzle.studio"
            target="_blank"
            rel="noreferrer"
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg ring-1 ring-white/10 transition hover:scale-105 hover:bg-slate-800"
            title="Open Drizzle Studio (run npm run db:studio in qimatu-backend)"
          >
            <Database className="h-4 w-4" />
            <span>Database</span>
          </a>
        )}
        {staff.role === "SERVER" && <WaiterFeedbackDrawer />}
      </div>
    </StaffContext.Provider>
  );
}
