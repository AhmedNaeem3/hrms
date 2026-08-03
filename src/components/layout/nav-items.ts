import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  Clock,
  HeartHandshake,
  KanbanSquare,
  LayoutDashboard,
  Megaphone,
  Settings,
  Users,
} from "lucide-react";

import type { NavItem } from "@/types/layout";
import { canAccessSettings, canViewReports } from "@/utils/permissions";

export const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, isVisible: () => true },
  { label: "Announcements", href: "/announcements", icon: Megaphone, isVisible: () => true },
  { label: "Feedback", href: "/feedback", icon: HeartHandshake, isVisible: () => true },
  { label: "People", href: "/people", icon: Users, isVisible: () => true },
  { label: "Time Off", href: "/time-off", icon: CalendarDays, isVisible: () => true },
  { label: "Attendance", href: "/attendance", icon: Clock, isVisible: () => true },
  { label: "Onboarding", href: "/onboarding", icon: ClipboardList, isVisible: () => true },
  { label: "Projects", href: "/projects", icon: KanbanSquare, isVisible: () => true },
  { label: "Reports", href: "/reports", icon: BarChart3, isVisible: canViewReports },
  { label: "Settings", href: "/settings", icon: Settings, isVisible: canAccessSettings },
];
