import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { getAdminContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAdmin } = await getAdminContext();

  // /admin/login renders directly without AdminShell
  if (!user) {
    return <>{children}</>;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-[2rem] p-8 border border-[#141414]/8 shadow-xl text-center space-y-4">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7F58]">
            Access Pending
          </p>
          <h1 className="font-serif-luxury text-3xl text-[#141414]">
            Admin Approval Needed
          </h1>
          <p className="text-sm text-[#5C5852] leading-relaxed">
            You are signed in as <strong>{user.email}</strong>, but this account
            has not been added to the store administrators list yet.
          </p>
          <div className="bg-[#F2EFE9] rounded-2xl p-3 text-[11px] font-mono break-all text-[#141414]">
            User ID: {user.id}
          </div>
          <Link
            href="/"
            className="inline-block px-6 py-3 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.16em]"
          >
            Return to Storefront
          </Link>
        </div>
      </div>
    );
  }

  return <AdminShell userEmail={user.email || ""}>{children}</AdminShell>;
}
