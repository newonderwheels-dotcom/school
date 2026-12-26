import { getAdminAuth } from "@/lib/admin-auth";
import { getStoreStatus } from "@/lib/photos-store";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [auth, status] = await Promise.all([getAdminAuth(), getStoreStatus()]);
  return <AdminDashboard initialAuth={auth} initialStatus={status} />;
}
