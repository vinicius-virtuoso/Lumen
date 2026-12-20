import { FileBarChart, History, LayoutDashboard, RefreshCw, Settings2, Users, UsersRound, type LucideIcon } from "lucide-react";

export const NAV_ICONS: Record<string, LucideIcon> = {
  "/reports": LayoutDashboard,
  "/admin/reports": Settings2,
  "/admin/groups": UsersRound,
  "/admin/refresh": RefreshCw,
  "/admin/audit": History,
  "/admin/users": Users,
};

export const FALLBACK_NAV_ICON = FileBarChart;
