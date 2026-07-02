import { requireUser } from "@/lib/session";
import { getNotifications } from "@/lib/queries/notifications";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, notifications] = await Promise.all([requireUser(), getNotifications()]);
  return (
    <AppShell user={{ name: user.name, email: user.email }} notifications={notifications}>
      {children}
    </AppShell>
  );
}
