export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { FontSizeProvider } from "@/components/FontSizeProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import { prisma } from "@/lib/db/prisma";
import { auth } from "@/lib/auth/config";
import { authBypassEnabled } from "@/lib/auth/devBypass";
import { currentRole } from "@/lib/auth/currentRole";
import { getSessionLimits } from "@/lib/auth/sessionLimits";
import { DeletionRestoredNotice } from "@/components/layout/DeletionRestoredNotice";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const userCount = await prisma.user.count();
  if (userCount === 0) redirect("/setup");

  let restoredFromDeletion = false;
  if (!authBypassEnabled()) {
    const session = await auth();
    if (!session?.user) redirect("/login");
    if (session.user.mustChangePassword) redirect("/change-password");
    restoredFromDeletion = session.user.restoredFromDeletion === true;
  }

  // The sidebar decides from this which entries the "Einstellungen" group
  // holds. Handing it down from here means the first paint is already right,
  // instead of the administration entries arriving with a later request.
  const role = await currentRole();

  // The browser's inactivity timer follows the same setting as the session
  // cookie, instead of a number of its own.
  const { idleSeconds } = await getSessionLimits();

  return (
    <LanguageProvider>
      <FontSizeProvider />
      {restoredFromDeletion && <DeletionRestoredNotice />}
      <AppShell role={role} idleSeconds={idleSeconds}>{children}</AppShell>
    </LanguageProvider>
  );
}
