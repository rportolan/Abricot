"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, FolderOpen, LogOut, User } from "lucide-react";
import { useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import Logo from "./Logo";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/utils";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";

  const navLinks = [
    {
      href: "/dashboard",
      label: "Tableau de bord",
      icon: <LayoutDashboard size={18} aria-hidden="true" />,
    },
    {
      href: "/projects",
      label: "Projets",
      icon: <FolderOpen size={18} aria-hidden="true" />,
    },
  ];

  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
      <nav
        className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between"
        aria-label="Navigation principale"
      >
        <Logo />

        <ul className="flex items-center gap-1" role="list">
          {navLinks.map(({ href, label, icon }) => {
            const active =
              href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors",
                    active
                      ? "bg-[#1a1a1a] text-white"
                      : "text-gray-600 hover:bg-gray-100"
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  {icon}
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>

        <DropdownMenu.Root open={open} onOpenChange={setOpen}>
          <DropdownMenu.Trigger asChild>
            <button
              aria-label={`Menu de ${user?.name ?? "l'utilisateur"}`}
              className="w-10 h-10 rounded-full bg-[#c85500] text-white font-bold text-sm flex items-center justify-center hover:bg-[#a84400] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              {initials}
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              sideOffset={8}
              align="end"
              className="z-50 min-w-[180px] bg-white border border-gray-100 rounded-xl shadow-lg p-1.5"
            >
              <DropdownMenu.Item asChild>
                <Link
                  href="/profile"
                  className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 rounded-lg hover:bg-gray-50 cursor-pointer focus:outline-none focus:bg-gray-50"
                >
                  <User size={16} aria-hidden="true" />
                  Mon compte
                </Link>
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="my-1 h-px bg-gray-100" />
              <DropdownMenu.Item asChild>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 rounded-lg hover:bg-red-50 cursor-pointer focus:outline-none focus:bg-red-50"
                >
                  <LogOut size={16} aria-hidden="true" />
                  Se déconnecter
                </button>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </nav>
    </header>
  );
}
