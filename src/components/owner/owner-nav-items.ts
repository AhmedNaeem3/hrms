import { LayoutDashboard, Send, Ticket } from "lucide-react";

import type { OwnerNavItem } from "@/types/layout";

export const ownerNavItems: OwnerNavItem[] = [
  { label: "Dashboard", href: "/owner", icon: LayoutDashboard },
  { label: "Signup requests", href: "/owner/signup-requests", icon: Send },
  { label: "Setup invitations", href: "/owner/setup-invitations", icon: Ticket },
];
