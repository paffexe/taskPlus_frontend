"use client";

import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { AccountSummary } from "./AccountSummary";
import { CredentialsForm } from "./CredentialsForm";
import { ProfileCard } from "./ProfileCard";
import { SessionsCard } from "./SessionsCard";

export function AccountContent() {
  // The panel's SessionGuard renders this page only for a signed-in user.
  const { user } = useSession();
  if (!user) return null;

  // Name and phone are edited through the employees API (handoff §6), so only users who
  // may read and edit employees get the form; everyone can change their own login/password.
  const canEditProfile =
    hasPermission(user.permissions, "users.read") &&
    hasPermission(user.permissions, "users.update");

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      {/* Two columns on wide screens: the summary stays in view while the forms scroll. */}
      <div className="lg:sticky lg:top-6">
        <AccountSummary user={user} canEditProfile={canEditProfile} />
      </div>
      <div className="flex flex-col gap-6">
        {canEditProfile ? <ProfileCard userId={user.id} /> : null}
        {/* Keyed so the form resets after the login changes elsewhere (another tab). */}
        <CredentialsForm
          key={user.username}
          username={user.username}
          fullName={user.fullName}
        />
        <SessionsCard />
      </div>
    </div>
  );
}
