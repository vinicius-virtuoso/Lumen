import { FileBarChart, History, LayoutDashboard, Settings2, Users, type LucideIcon } from "lucide-react";

export const NAV_ICONS: Record<string, LucideIcon> = {
  "/reports": LayoutDashboard,
  "/admin/reports": Settings2,
  "/admin/audit": History,
  "/admin/users": Users,
};

export const FALLBACK_NAV_ICON = FileBarChart;
