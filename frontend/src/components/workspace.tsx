"use client";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type ComponentProps,
} from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
  X,
  Plus,
} from "lucide-react";
import { StatusBadge } from "./shared/status-badge";
export { StatusBadge as Status };
export function Active({ value }: { value: boolean }) {
  return <StatusBadge status={value ? "ACTIVE" : "INACTIVE"} />;
}
export function Brand() {
  return (
    <span className="brand">
      <svg
        aria-hidden="true"
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="currentColor"
      >
        <circle cx="12" cy="7" r="5" />
        <circle cx="26" cy="10" r="4.5" fill="#e99837" />
        <path d="M2 25V21a8 8 0 018-8h4a8 8 0 018 8v2H12v11C6 34 2 31 2 25" />
        <path
          d="M15 26h10V16h2a7 7 0 017 7v1c0 6-4 10-10 10h-9z"
          fill="#30aa94"
        />
      </svg>
      <span>
        PeoplePay<span>360</span>
      </span>
    </span>
  );
}
export function Page({
  title,
  sub,
  actions,
  children,
}: {
  title: string;
  sub?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <header className="heading">
        <div>
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        <div className="actions">{actions}</div>
      </header>
      {children}
    </>
  );
}
export function Add({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button className="primary" onClick={onClick}>
      <Plus />
      {children}
    </button>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <span className="initials" data-color={name.charCodeAt(0) % 5}>
      {name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()}
    </span>
  );
}
export function Person({ name, detail }: { name: string; detail?: ReactNode }) {
  return (
    <span className="person">
      <Avatar name={name} />
      <span>
        <strong>{name}</strong>
        <small>{detail}</small>
      </span>
    </span>
  );
}
export function Alert({ error }: { error?: string | null }) {
  return error ? (
    <div role="alert" className="alert">
      <AlertCircle />
      {error}
    </div>
  ) : null;
}
export function State({
  loading,
  error,
  reload,
}: {
  loading?: boolean;
  error?: string | null;
  reload?: () => void;
}) {
  return loading ? (
    <div role="status" className="blank">
      Loading records…
    </div>
  ) : error ? (
    <>
      <Alert error={error} />
      {reload && <button onClick={reload}>Try again</button>}
    </>
  ) : null;
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="blank">
      <Inbox />
      {children}
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={dialog} onCancel={close} aria-label={title}>
      <div className="line">
        <h2>{title}</h2>
        <button
          type="button"
          className="icon"
          aria-label="Close"
          onClick={close}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Form({
  save,
  children,
  label = "Save changes",
  cancel,
  disabled = false,
}: {
  save: (data: FormData) => Promise<unknown>;
  children: ReactNode;
  label?: string;
  cancel?: () => void;
  disabled?: boolean;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || disabled) return;
        const data = new FormData(e.currentTarget);
        setBusy(true);
        setError("");
        try {
          await save(data);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Could not save changes.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>{children}</fieldset>
      <Alert error={error} />
      <footer className="actions">
        {cancel && (
          <button type="button" onClick={cancel} disabled={busy}>
            Cancel
          </button>
        )}
        <button className="primary" disabled={busy || disabled} type="submit">
          {busy ? "Saving…" : label}
        </button>
      </footer>
    </form>
  );
}
export function Field({
  label,
  ...props
}: ComponentProps<"input"> & { label: string }) {
  return (
    <label className={props.type === "checkbox" ? "check" : ""}>
      {props.type === "checkbox" ? (
        <>
          <input {...props} />
          {label}
        </>
      ) : (
        <>
          {label}
          <input {...props} />
        </>
      )}
    </label>
  );
}
export function Select({
  label,
  children,
  ...props
}: ComponentProps<"select"> & { label: string }) {
  return (
    <label>
      {label}
      <select {...props}>{children}</select>
    </label>
  );
}
export function Options({ items }: { items: string[] }) {
  return items.map((s) => (
    <option key={s} value={s}>
      {human(s)}
    </option>
  ));
}
export function SearchBox({
  value,
  set,
  placeholder = "Search records",
}: {
  value: string;
  set: (s: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="search">
      <Search />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  );
}
export function Filters({
  query,
  set,
  children,
}: {
  query: string;
  set: (s: string) => void;
  children?: ReactNode;
}) {
  return (
    <div className="filters">
      <SearchBox value={query} set={set} />
      {children}
    </div>
  );
}
export function Info({ values }: { values: Record<string, ReactNode> }) {
  return (
    <dl>
      {Object.entries(values).map(([key, value]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{value || value === 0 ? value : "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
type Source = { loading: boolean; error: string | null; reload: () => void };
export function Table<T extends { id: string | number }>({
  rows,
  cols,
  source,
  open,
  empty = "No matching records",
  card,
  pageSize = 15,
}: {
  rows: T[];
  cols: Record<string, (row: T) => ReactNode>;
  source?: Source;
  open?: (row: T) => void;
  empty?: string;
  card?: (row: T) => ReactNode;
  pageSize?: number;
}) {
  const [index, set] = useState(0);
  if (source?.loading || source?.error) return <State {...source} />;
  if (!rows.length) return <Empty>{empty}</Empty>;
  const last = Math.ceil(rows.length / pageSize) - 1,
    page = Math.min(index, last),
    from = page * pageSize,
    visible = rows.slice(from, from + pageSize);
  return (
    <>
      {card ? (
        <div className="cards">
          {visible.map((r) => (
            <button
              key={r.id}
              className="person-card"
              onClick={() => open?.(r)}
            >
              {card(r)}
            </button>
          ))}
        </div>
      ) : (
        <div className="sheet">
          <table>
            <thead>
              <tr>
                {Object.keys(cols).map((c) => (
                  <th key={c}>{c}</th>
                ))}
                {open && <th />}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr
                  key={r.id}
                  className={open ? "clickable" : ""}
                  onClick={open ? () => open(r) : undefined}
                >
                  {Object.entries(cols).map(([k, render], i) => (
                    <td key={k}>
                      {i === 0 && open ? (
                        <button className="row-link">{render(r)}</button>
                      ) : (
                        render(r)
                      )}
                    </td>
                  ))}
                  {open && (
                    <td>
                      <ChevronRight />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {last > 0 && (
        <div className="pager">
          {from + 1}–{from + visible.length} of {rows.length}
          <button
            aria-label="Previous page"
            disabled={!page}
            onClick={() => set(page - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Next page"
            disabled={page === last}
            onClick={() => set(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </>
  );
}
export const text = (d: FormData, k: string) => String(d.get(k) ?? "").trim();
export const human = (s: string) =>
  s.charAt(0) + s.slice(1).toLowerCase().replaceAll("_", " ");
export const matches = (q: string, ...values: unknown[]) =>
  values.join(" ").toLowerCase().includes(q.trim().toLowerCase());
export const date = (s?: string | null) =>
  s
    ? new Date(s.slice(0, 10) + "T12:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
export const money = (v: number | string, currency = "INR") => {
  const n = Number(v);
  try {
    return n.toLocaleString("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  } catch {
    return currency + " " + n.toFixed(2);
  }
};
