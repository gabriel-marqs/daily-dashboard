"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wallet, Activity, LogOut } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function BottomNav() {
  const pathname = usePathname();

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const tabs = [
    { href: "/financas", label: "Finanças", icon: Wallet },
    { href: "/treinos", label: "Treinos", icon: Activity },
  ];

  return (
    <nav className="bottom-nav">
      {tabs.map((tab) => {
        const isActive = pathname.startsWith(tab.href);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`bottom-nav-item ${isActive ? "active" : ""}`}
          >
            <div className="nav-icon">
              <Icon size={22} />
            </div>
            <span>{tab.label}</span>
          </Link>
        );
      })}
      <button
        onClick={handleLogout}
        className="bottom-nav-item"
        style={{ color: "var(--color-danger-light)" }}
      >
        <div className="nav-icon">
          <LogOut size={22} />
        </div>
        <span>Sair</span>
      </button>
    </nav>
  );
}
