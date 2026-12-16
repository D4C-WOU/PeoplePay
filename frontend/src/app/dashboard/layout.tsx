"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  ChevronDown,
  LogOut,
  Menu,
  X,
  UserRound,
  ChartColumn,
} from "lucide-react";
import { Avatar, Brand } from "@/components/workspace";
import { accessible, modules } from "@/lib/navigation";
import { ROLE_LABELS } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth(),
    router = useRouter(),
    path = usePathname();
  const [menu, set] = useState(""),
    [mobile, show] = useState(false);
  const allowed = user && accessible(path, user.role);
  function close() {
    set("");
    show(false);
  }
  useEffect(() => {
    if (!loading && !allowed) router.replace(user ? "/dashboard" : "/login");
  }, [loading, allowed, user, router]);
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!(e.target as Element).closest(".top")) close();
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, []);
  if (!user || !allowed) return <div className="blank">Loading workspace…</div>;
  const name =
    [user.first_name, user.last_name].join(" ").trim() || user.username;
  return (
    <>
      <header className="top">
        <div className="top-inner">
          <button
            className="icon mobile"
            aria-expanded={mobile}
            aria-label="Menu"
            onClick={() => {
              show(!mobile);
              set("");
            }}
          >
            {mobile ? <X /> : <Menu />}
          </button>
          <Link href="/dashboard" onClick={close}>
            <Brand />
          </Link>
          <nav className={mobile ? "open" : ""}>
            <Link
              href="/dashboard"
              onClick={close}
              className={path === "/dashboard" ? "current" : ""}
            >
              <ChartColumn />
              {user.role === "EMPLOYEE" ? "My workspace" : "Reports"}
            </Link>
            {modules
              .filter((m) =>
                accessible("/dashboard/" + m.links[0][1], user.role),
              )
              .map(({ name, links }) => {
                const active = links.some(([, p]) =>
                  path.startsWith("/dashboard/" + p),
                );
                return links.length === 1 ? (
                  <Link
                    key={name}
                    className={active ? "current" : ""}
                    href={"/dashboard/" + links[0][1]}
                    onClick={close}
                  >
                    {name}
                  </Link>
                ) : (
                  <div key={name}>
                    <button
                      className={active ? "current" : ""}
                      onClick={() => set(menu === name ? "" : name)}
                      aria-expanded={menu === name}
                    >
                      {name}
                      <ChevronDown />
                    </button>
                    {menu === name && (
                      <div className="dropdown">
                        {links.map(([label, p]) => (
                          <Link
                            key={p}
                            href={"/dashboard/" + p}
                            className={
                              path === "/dashboard/" + p ? "current" : ""
                            }
                            onClick={close}
                          >
                            {label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
          </nav>
          <div className="account">
            <button
              aria-label="Account menu"
              className="icon"
              aria-expanded={menu === "account"}
              onClick={() => {
                show(false);
                set(menu === "account" ? "" : "account");
              }}
            >
              <Avatar name={name} />
              <ChevronDown />
            </button>
            {menu === "account" && (
              <div className="dropdown">
                <strong>
                  {name}
                  <small>{ROLE_LABELS[user.role]}</small>
                </strong>
                <Link href="/dashboard/settings" onClick={close}>
                  <UserRound />
                  My account
                </Link>
                <button onClick={logout}>
                  <LogOut />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="desk">
        <Suspense fallback={<div className="blank">Loading…</div>}>
          {children}
        </Suspense>
      </main>
    </>
  );
}
