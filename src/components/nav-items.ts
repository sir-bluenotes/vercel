import {
  LayoutDashboard,
  Package,
  Users,
  Truck,
  ShoppingCart,
  Boxes,
  ClipboardCheck,
  BarChart3,
  FileText,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/suppliers", label: "Suppliers", icon: Users },
  { href: "/purchases", label: "Purchases", icon: Truck },
  { href: "/sales", label: "Sales", icon: ShoppingCart },
  { href: "/inventory", label: "Inventory", icon: Boxes },
  { href: "/stock-take", label: "Stock Take", icon: ClipboardCheck },
  { href: "/profit-loss", label: "Profit & Loss", icon: BarChart3 },
  { href: "/reports", label: "Reports", icon: FileText },
];
