"use client";
import { useState } from "react";
import { useUsers, userApi } from "@/hooks/useUsers";
import { useAuth } from "@/hooks/useAuth";
import { ROLE_LABELS, type UserRole } from "@/lib/auth";
import type { User } from "@/types/auth";
import {
  Page,
  Table,
  Active,
  Filters,
  Person,
  Form,
  Field,
  Select,
  Modal,
  matches,
  text,
} from "@/components/workspace";

export default function Users() {
  const users = useUsers(),
    { user } = useAuth();
  const [q, search] = useState(""),
    [role, filter] = useState(""),
    [row, edit] = useState<User>();
  const roles = Object.entries(ROLE_LABELS).map(([v, label]) => (
    <option key={v} value={v}>
      {label}
    </option>
  ));
  const rows = (users.data ?? []).filter(
    (r) =>
      (!role || r.role === role) &&
      matches(q, r.first_name, r.last_name, r.username, r.email),
  );
  return (
    <Page
      title="User access"
      sub="Manage roles and sign-in access for existing accounts."
    >
      <Filters query={q} set={search}>
        <select
          aria-label="Filter role"
          value={role}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All roles</option>
          {roles}
        </select>
      </Filters>
      <Table
        rows={rows}
        source={users}
        open={edit}
        cols={{
          Account: (r) => (
            <Person
              name={[r.first_name, r.last_name].join(" ").trim() || r.username}
              detail={r.username}
            />
          ),
          Email: (r) => r.email,
          Role: (r) => ROLE_LABELS[r.role],
          Status: (r) => <Active value={!!r.is_active} />,
        }}
      />
      {row && (
        <Modal title={row.username} close={() => edit(undefined)}>
          {row.id === user?.id ? (
            <p>You cannot change your own access.</p>
          ) : (
            <Form
              label="Save access"
              save={async (d) => {
                await userApi.update(String(row.id), {
                  role: text(d, "role") as UserRole,
                  is_active: d.has("active"),
                });
                edit(undefined);
                users.reload();
              }}
            >
              <Select label="Role" name="role" defaultValue={row.role}>
                {roles}
              </Select>
              <Field
                type="checkbox"
                label="Active account"
                name="active"
                defaultChecked={row.is_active}
              />
            </Form>
          )}
        </Modal>
      )}
    </Page>
  );
}
