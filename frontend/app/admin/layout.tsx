import type { Metadata } from "next";
import AdminHeader from "@/components/admin/AdminHeader";

export const metadata: Metadata = {
  title: "Admin Portal",
  description: "SkyB Store Administration and Catalog Management Portal.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background lg:pl-64">
      <AdminHeader />
      <main>{children}</main>
    </div>
  );
}
