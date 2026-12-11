// Runs the journal migration in a real Postgres (PGlite, in memory) and tries to break it.
// A small stand-in for Supabase's auth schema provides users, auth.uid() and auth.jwt();
// tests act as a signed-in person by setting the same JWT claims Supabase sets.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const MIGRATION = readFileSync(
  new URL("../supabase/migrations/20261211000000_journal.sql", import.meta.url),
  "utf8"
);

const ALICE = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";

// Like Supabase: roles, an auth schema, and default grants on new public tables.
const SUPABASE_STANDIN = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
  $$;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(auth.jwt() ->> 'sub', '')::uuid
  $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on all functions in schema auth to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

let db;

before(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STANDIN);
  await db.exec(MIGRATION);
  await db.exec(`insert into auth.users (id) values ('${ALICE}'), ('${BOB}');`);
});

/** Runs fn as a role with JWT claims, inside a transaction that is always rolled back. */
async function as(role, claims, fn) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims ?? {})]);
    await tx.exec(`set local role ${role}`);
    try {
      return await fn(tx);
    } finally {
      await tx.rollback();
    }
  });
}

/** Runs fn as a role with JWT claims and keeps the changes. */
async function commitAs(role, claims, fn) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims ?? {})]);
    await tx.exec(`set local role ${role}`);
    return fn(tx);
  });
}

const mfa = (sub) => ({ sub, role: "authenticated", aal: "aal2" });
const passwordOnly = (sub) => ({ sub, role: "authenticated", aal: "aal1" });

const insert = (tx, fields = {}) =>
  tx.query(
    `insert into public.journal_entries (entry_date, workout_id, level, completed, effort, notes)
     values ($1, $2, $3, $4, $5, $6) returning user_id`,
    [
      fields.entry_date ?? "2026-12-11",
      fields.workout_id ?? "hm-job-specific-13",
      fields.level ?? "amateur",
      fields.completed ?? true,
      fields.effort ?? 6,
      fields.notes ?? "Felt good.",
    ]
  );

const rejects = (promise, pattern) => assert.rejects(promise, pattern);

test("journal: stores only the approved fields (data minimization)", async () => {
  const { rows } = await db.query(
    `select column_name from information_schema.columns
     where table_schema = 'public' and table_name = 'journal_entries' order by column_name`
  );
  // Adding a column (location, body measurements, ...) must be a deliberate, reviewed change.
  assert.deepEqual(
    rows.map((r) => r.column_name),
    ["completed", "created_at", "effort", "entry_date", "id", "level", "notes", "updated_at", "user_id", "workout_id"]
  );
});

test("journal: a person with MFA can add and read their own entry", async () => {
  await as("authenticated", mfa(ALICE), async (tx) => {
    const { rows } = await insert(tx);
    assert.equal(rows[0].user_id, ALICE);
    const read = await tx.query(`select notes from public.journal_entries`);
    assert.deepEqual(read.rows, [{ notes: "Felt good." }]);
  });
});

test("journal: password only (no MFA) can neither read nor write", async () => {
  await commitAs("authenticated", mfa(ALICE), (tx) => insert(tx, { entry_date: "2026-12-01" }));
  await as("authenticated", passwordOnly(ALICE), async (tx) => {
    const read = await tx.query(`select * from public.journal_entries`);
    assert.equal(read.rows.length, 0);
    await rejects(insert(tx, { entry_date: "2026-12-02" }), /row-level security/);
  });
});

test("journal: nobody can read, change or delete someone else's entries", async () => {
  await as("authenticated", mfa(BOB), async (tx) => {
    const read = await tx.query(`select * from public.journal_entries`);
    assert.equal(read.rows.length, 0);
    const updated = await tx.query(`update public.journal_entries set notes = 'hacked'`);
    assert.equal(updated.affectedRows, 0);
    const deleted = await tx.query(`delete from public.journal_entries`);
    assert.equal(deleted.affectedRows, 0);
  });
});

test("journal: you can't write an entry under someone else's id, or move yours to them", async () => {
  await as("authenticated", mfa(BOB), async (tx) => {
    await rejects(
      tx.query(
        `insert into public.journal_entries (user_id, entry_date, workout_id, level) values ($1, '2026-12-05', 'rest', 'bro')`,
        [ALICE]
      ),
      /row-level security/
    );
  });
  await as("authenticated", mfa(BOB), async (tx) => {
    await insert(tx, { entry_date: "2026-12-06" });
    await tx.query(`update public.journal_entries set user_id = $1`, [ALICE]);
    const mine = await tx.query(`select user_id from public.journal_entries`);
    assert.deepEqual(mine.rows, [{ user_id: BOB }]);
  });
});

test("journal: anonymous visitors have no access at all", async () => {
  await as("anon", {}, async (tx) => {
    await rejects(tx.query(`select * from public.journal_entries`), /permission denied/);
  });
  await as("anon", {}, async (tx) => {
    await rejects(insert(tx), /permission denied/);
  });
});

test("journal: every field is bounded", async () => {
  const bad = [
    { workout_id: "Robert'); drop table x;--" },
    { workout_id: "x".repeat(65) },
    { level: "superhuman" },
    { effort: 11 },
    { effort: 0 },
    { notes: "x".repeat(2001) },
    { entry_date: "1999-01-01" },
  ];
  for (const fields of bad) {
    await as("authenticated", mfa(ALICE), async (tx) => {
      await rejects(insert(tx, { entry_date: "2026-11-01", ...fields }), /violates check constraint/, JSON.stringify(fields));
    });
  }
});

test("journal: one entry per person per day", async () => {
  await as("authenticated", mfa(ALICE), async (tx) => {
    await insert(tx, { entry_date: "2026-10-01" });
    await rejects(insert(tx, { entry_date: "2026-10-01" }), /duplicate key/);
  });
});

test("account deletion: needs MFA, and only ever deletes the caller", async () => {
  await as("authenticated", passwordOnly(ALICE), async (tx) => {
    await rejects(tx.query(`select public.delete_my_account()`), /Two-step verification required/);
  });
  await as("anon", {}, async (tx) => {
    await rejects(tx.query(`select public.delete_my_account()`), /permission denied/);
  });
  await as("authenticated", {}, async (tx) => {
    await rejects(tx.query(`select public.delete_my_account()`), /Not signed in/);
  });
});

test("account deletion: removes the sign-in and every journal entry, and nobody else's", async () => {
  await commitAs("authenticated", mfa(BOB), (tx) => insert(tx, { entry_date: "2026-12-03" }));
  await commitAs("authenticated", mfa(ALICE), (tx) => insert(tx, { entry_date: "2026-12-04" }));

  await commitAs("authenticated", mfa(ALICE), (tx) => tx.query(`select public.delete_my_account()`));

  const users = await db.query(`select id from auth.users order by id`);
  assert.deepEqual(users.rows.map((r) => r.id), [BOB]);
  const left = await db.query(`select user_id from public.journal_entries`);
  assert.ok(left.rows.length > 0);
  assert.ok(left.rows.every((r) => r.user_id === BOB));
});
