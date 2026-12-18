import { useState, type ReactNode } from "react";
import {
  Activity,
  BarChart3,
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Settings,
  Users,
  X,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import clinicCrossUrl from "@/assets/clinic.svg";
import { InitialAvatar } from "@/components/dashboard/InitialAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutUser } from "@/store/slices/authSlice";
import { fetchDashboardOverview } from "@/store/slices/dashboardSlice";
import type { UserRole } from "@/types/auth.types";

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  children: ReactNode;
}

const SIDEBAR_STORAGE_KEY = "q92_sidebar_collapsed";

const NAV_ITEMS: ReadonlyArray<{
  to: string;
  label: string;
  doctorLabel?: string;
  icon: typeof LayoutDashboard;
  roles: readonly UserRole[];
  soon: boolean;
}> = [
  {
    to: "/",
    label: "Overview",
    doctorLabel: "My Overview",
    icon: LayoutDashboard,
    roles: ["admin", "receptionist", "doctor"],
    soon: false,
  },
  {
    to: "/queues",
    label: "Queues",
    icon: CalendarClock,
    roles: ["admin", "receptionist"],
    soon: false,
  },
  {
    to: "/monitor",
    label: "Live Monitor",
    doctorLabel: "My Queue",
    icon: Activity,
    roles: ["admin", "receptionist", "doctor"],
    soon: false,
  },
  {
    to: "/staff",
    label: "Staff",
    icon: Users,
    roles: ["admin"],
    soon: false,
  },
  {
    to: "/analytics",
    label: "Analytics",
    icon: BarChart3,
    roles: ["admin"],
    soon: false,
  },
  {
    to: "/audit-logs",
    label: "Audit Log",
    icon: ClipboardList,
    roles: ["admin"],
    soon: false,
  },
  {
    to: "/settings",
    label: "Settings",
    icon: Settings,
    roles: ["admin", "receptionist", "doctor"],
    soon: false,
  },
];

export function DashboardShell({
  title,
  subtitle,
  actions,
  onRefresh,
  isRefreshing = false,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const status = useAppSelector((state) => state.auth.status);
  const clinic = useAppSelector((state) => state.dashboard.clinic);
  const passwordRequests = useAppSelector(
    (state) => state.dashboard.passwordRequests,
  );
  const isLoadingOverview = useAppSelector(
    (state) => state.dashboard.isLoadingOverview,
  );
  const lastSyncedAt = useAppSelector((state) => state.dashboard.lastSyncedAt);
  const pendingPasswordCount = passwordRequests.filter(
    (r) => r.status === "pending",
  ).length;

  const visibleNav = NAV_ITEMS.filter((item) =>
    user ? item.roles.includes(user.role) : false,
  );

  const portalLabel =
    user?.role === "doctor"
      ? "Doctor Portal"
      : user?.role === "receptionist"
        ? "Front Desk Portal"
        : "Admin Portal";

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success("Logged out successfully");
    navigate("/login", { replace: true });
  };

  const handleRefresh = () => {
    onRefresh?.();
    void dispatch(fetchDashboardOverview({ force: true }));
  };

  const refreshBusy = isLoadingOverview || isRefreshing;

  const renderSidebarContent = (collapsed: boolean, isMobile = false) => (
    <div
      className={cn(
        "flex h-full flex-col justify-between py-4",
        collapsed ? "px-2.5" : "px-4",
      )}
    >
      <div className="space-y-5">
        {/* Top Side Navigation Header (Brand + Collapse/Expand Toggle) */}
        <div
          className={cn(
            "flex items-center",
            collapsed ? "flex-col gap-2" : "justify-between px-1",
          )}
        >
          <div
            className={cn(
              "flex items-center gap-2.5 min-w-0",
              collapsed && "justify-center",
            )}
          >
            <img
              src={clinicCrossUrl}
              alt="Q92"
              className="h-8 w-8 shrink-0 rounded-lg object-contain"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#1e3f35]">Q92</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {clinic?.name ?? portalLabel}
                </p>
              </div>
            )}
          </div>

          {isMobile ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <X className="size-5" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="h-8 w-8 shrink-0 text-[#516a61] hover:text-[#1e3f35]"
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </Button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="Dashboard navigation">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const navLabel =
              user?.role === "doctor" && item.doctorLabel
                ? item.doctorLabel
                : item.label;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                title={navLabel}
                aria-label={navLabel}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors",
                    collapsed
                      ? "justify-center px-2"
                      : "justify-between px-3",
                    isActive
                      ? "bg-[#e5efe9] text-[#1e3f35]"
                      : "text-[#516a61] hover:bg-[#f2f6f4] hover:text-[#1e3f35]",
                  )
                }
              >
                <span
                  className={cn(
                    "flex items-center",
                    !collapsed && "gap-2.5",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  {!collapsed && <span>{navLabel}</span>}
                </span>
                {!collapsed && item.soon && (
                  <span className="rounded-full bg-[#eef2f0] px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    Soon
                  </span>
                )}
                {!collapsed &&
                  item.to === "/staff" &&
                  pendingPasswordCount > 0 && (
                    <span className="rounded-full bg-[#fef6e6] px-2 py-0.5 text-[10px] font-semibold text-[#945a0c] border border-[#f3d49b]">
                      {pendingPasswordCount}
                    </span>
                  )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* User & Logout footer */}
      {user && (
        <div className="space-y-3 border-t border-border pt-4">
          <div
            className={cn(
              "flex items-center",
              collapsed ? "justify-center" : "gap-2.5 px-2",
            )}
            title={collapsed ? `${user.name} (${user.role})` : undefined}
          >
            <InitialAvatar name={user.name} seed={user.id} size="sm" />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#1e3f35]">
                  {user.name}
                </p>
                <p className="truncate text-xs capitalize text-muted-foreground">
                  {user.role}
                </p>
              </div>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size={collapsed ? "icon" : "sm"}
            className={cn(
              collapsed ? "mx-auto flex h-9 w-9" : "w-full justify-start",
            )}
            onClick={() => void handleLogout()}
            disabled={status === "loading"}
            title="Log out"
            aria-label="Log out"
          >
            <LogOut className="size-4 shrink-0" />
            {!collapsed && <span>Log out</span>}
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f5f8f7] text-foreground">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden border-r border-border bg-white transition-[width] duration-200 lg:block print:hidden",
          sidebarCollapsed ? "w-[72px]" : "w-64",
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden print:hidden">
          <div
            className="fixed inset-0 bg-[#142c24]/45 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-border bg-white shadow-xl">
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        className={cn(
          "transition-[padding-left] duration-200",
          sidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-64",
        )}
      >
        <header className="sticky top-0 z-20 border-b border-border bg-white/90 backdrop-blur-md print:hidden">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="lg:hidden"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
              >
                <Menu className="size-5" />
              </Button>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-[#1e3f35] sm:text-xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="live" className="hidden sm:inline-flex">
                <span className="h-2 w-2 rounded-full bg-[#1a5c14]" />
                Live · Synced {formatTime(lastSyncedAt)}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={refreshBusy}
              >
                <RefreshCw
                  className={cn(
                    "size-4",
                    refreshBusy && "animate-spin",
                  )}
                />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
              {actions}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
