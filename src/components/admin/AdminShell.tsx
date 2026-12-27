"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingBag,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminShell({
  userEmail,
  children,
}: {
  userEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141414] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#141414] text-[#FAF9F6] p-6">
        <div className="flex items-center gap-3 pb-6 border-b border-white/10">
          <img
            src="/assets/images/kadar-logo.png"
            alt="Kadar Logo"
            className="w-9 h-9 rounded-full object-cover"
          />
          <div className="min-w-0">
            <p className="font-serif-luxury text-lg tracking-[0.12em] leading-none">
              KADAR
            </p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#B89B72] mt-1">
              Admin Panel
            </p>
          </div>
        </div>

        <nav className="flex-1 py-6 space-y-1.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs uppercase tracking-[0.14em] font-medium transition-colors ${
                  active
                    ? "bg-[#B89B72] text-[#141414]"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-white/10 space-y-3">
          <p className="text-[11px] text-white/55 truncate px-2">{userEmail}</p>
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 text-xs uppercase tracking-[0.12em] hover:bg-white/15 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View Live Store
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs uppercase tracking-[0.12em] text-white/70 hover:text-rose-300 hover:bg-white/5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#141414] text-[#FAF9F6] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="/assets/images/kadar-logo.png"
            alt="Kadar"
            className="w-7 h-7 rounded-full"
          />
          <span className="font-serif-luxury text-lg tracking-[0.14em]">
            KADAR ADMIN
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="p-2 rounded-full bg-white/10 text-white"
            aria-label="View store"
          >
            <ExternalLink className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="p-2 rounded-full bg-white/10 text-white"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-12">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#141414]/10 grid grid-cols-4 px-2 py-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-1 py-1.5 rounded-xl text-[10px] uppercase tracking-[0.1em] font-medium ${
                active ? "text-[#9A7F58]" : "text-[#5C5852]"
              }`}
            >
              <Icon className="w-5 h-5" />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
