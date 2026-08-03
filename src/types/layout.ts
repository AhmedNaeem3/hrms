import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { type OrganizationRole } from "@/enums";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  isVisible: (role: OrganizationRole) => boolean;
}

export interface AppShellProps {
  children: ReactNode;
}

export interface AppHeaderProps {
  onMenuClick: () => void;
}

export interface AppSidebarProps {
  onNavigate?: () => void;
}

export interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
}

export interface OwnerNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface OwnerShellProps {
  ownerEmail: string;
  children: ReactNode;
}

export interface OwnerHeaderProps {
  ownerEmail: string;
  onMenuClick: () => void;
}

export interface OwnerSidebarProps {
  onNavigate?: () => void;
}

export interface OwnerMobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
}
