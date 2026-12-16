"use client";
import { useAuth } from "@/hooks/useAuth";
import { ROLE_LABELS } from "@/lib/auth";
import { Info, Page, Person } from "@/components/workspace";

export default function Account() {
  const { user, logout, refresh } = useAuth();
  if (!user) return null;
  return (
    <Page
      title="My account"
      actions={<button onClick={logout}>Sign out</button>}
    >
      <div className="panel">
        <Person
          name={
            [user.first_name, user.last_name].join(" ").trim() || user.username
          }
          detail={ROLE_LABELS[user.role]}
        />
        <Info
          values={{
            Username: user.username,
            "Work email": user.email,
            Role: ROLE_LABELS[user.role],
          }}
        />
        <button onClick={refresh}>Refresh access</button>
      </div>
    </Page>
  );
}
