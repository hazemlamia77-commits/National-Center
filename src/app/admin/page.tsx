import { currentUser } from "@/lib/security";
import { AdminApp } from "@/components/admin/AdminApp";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "بوابة الموظفين",
  robots: { index: false, follow: false },
};
export default async function AdminPage() {
  const user = await currentUser();
  const demo =
    process.env.NODE_ENV !== "production" && process.env.DEMO_MODE === "true";
  return (
    <AdminApp
      initialUser={user}
      demo={demo}
      demoEmail={demo ? process.env.ADMIN_EMAIL || "" : ""}
      demoPassword={demo ? process.env.ADMIN_PASSWORD || "" : ""}
    />
  );
}
