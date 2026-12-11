import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  AUTH_STORAGE_KEY,
  authLinkError,
  buildEntry,
  cleanAuthUrl,
  cleanCode,
  friendlyError,
  framedByOtherSite,
  hasStoredSession,
  isAuthRedirect,
  isSixDigitCode,
  NOTES_MAX,
  passwordProblem,
  SIGNUPS_OPEN,
  SUPABASE,
} from "../src/lib/journal.js";

const SITE = "https://rocky-recon.github.io/Workout_app/";
const good = {
  userId: "7b1f0c9e-5d6a-4c1e-9a52-3c2f1d0e8b77",
  date: new Date(2026, 11, 11),
  workoutId: "hm-job-specific-13",
  level: "bro",
  completed: true,
  effort: "7",
  notes: "  Felt strong.  ",
};

test("only public Supabase values ship in the app", () => {
  assert.match(SUPABASE.url, /^https:\/\/[a-z0-9]+\.supabase\.co$/);
  assert.match(SUPABASE.publishableKey, /^sb_publishable_/);
  // A secret or service-role key must never be in the browser code.
  for (const file of ["src/lib/journal.js", "src/lib/supabaseClient.js", "src/components/JournalPanel.jsx"]) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(text, /sb_secret_|service_role/i, file);
  }
});

test("the build's security policy allows the journal's project and nothing wider", () => {
  const config = readFileSync(new URL("../vite.config.js", import.meta.url), "utf8");
  assert.match(config, /connect-src 'self' \$\{SUPABASE\.url\}/);
  assert.doesNotMatch(config, /connect-src[^\n]*\*/);
});

test("sign-up stays hidden while the journal is invite-only", () => {
  assert.equal(SIGNUPS_OPEN, false);
});

test("the journal refuses to open inside another site's frame", () => {
  const self = { location: { origin: "https://rocky-recon.github.io" } };
  self.self = self;
  self.top = self;
  assert.equal(framedByOtherSite(self), false); // not framed
  const sameSite = { ...self, top: { location: { origin: "https://rocky-recon.github.io" } } };
  sameSite.self = sameSite;
  assert.equal(framedByOtherSite(sameSite), false);
  const blocked = { ...self, top: { get location() { throw new Error("cross-origin"); } } };
  blocked.self = blocked;
  assert.equal(framedByOtherSite(blocked), true);
  assert.equal(framedByOtherSite(undefined), false);
});

test("builds a clean row for the day the person sees", () => {
  const { row, error } = buildEntry(good);
  assert.equal(error, undefined);
  assert.deepEqual(row, {
    user_id: good.userId,
    entry_date: "2026-12-11",
    workout_id: "hm-job-specific-13",
    level: "bro",
    completed: true,
    effort: 7,
    notes: "Felt strong.",
  });
});

test("effort is optional, but must be a whole number from 1 to 10", () => {
  assert.equal(buildEntry({ ...good, effort: "" }).row.effort, null);
  for (const bad of ["0", "11", "5.5", "abc", -1]) {
    assert.match(buildEntry({ ...good, effort: bad }).error, /1 to 10/, String(bad));
  }
});

test("rejects rows the database would refuse", () => {
  assert.ok(buildEntry({ ...good, userId: "" }).error);
  assert.ok(buildEntry({ ...good, date: new Date("nope") }).error);
  assert.ok(buildEntry({ ...good, workoutId: "Bad ID!" }).error);
  assert.ok(buildEntry({ ...good, level: "pro" }).error);
  assert.ok(buildEntry({ ...good, notes: "x".repeat(NOTES_MAX + 1) }).error);
  assert.ok(buildEntry({ ...good, notes: "x".repeat(NOTES_MAX) }).row);
});

test("code boxes keep only six digits", () => {
  assert.equal(cleanCode(" 123 456 "), "123456");
  assert.equal(cleanCode("12345678"), "123456");
  assert.equal(cleanCode(null), "");
  assert.ok(isSixDigitCode("004211"));
  assert.ok(!isSixDigitCode("12345"));
  assert.ok(!isSixDigitCode("12345a"));
});

test("new passwords need 10+ characters and fit bcrypt's 72-byte limit", () => {
  assert.match(passwordProblem("short"), /10/);
  assert.equal(passwordProblem("correct horse battery"), null);
  assert.match(passwordProblem("a".repeat(73)), /72/);
  assert.match(passwordProblem("🏃".repeat(19)), /72/); // 76 bytes, though only 38 characters
});

test("recognizes sign-in email links and cleans them out of the address bar", () => {
  assert.ok(isAuthRedirect(`${SITE}?code=abc`));
  assert.ok(isAuthRedirect(`${SITE}#error=access_denied&error_code=otp_expired&error_description=x`));
  assert.ok(!isAuthRedirect(SITE));
  assert.equal(cleanAuthUrl(`${SITE}?code=abc`), SITE);
  assert.equal(cleanAuthUrl(`${SITE}#error=access_denied&error_description=x`), SITE);
});

test("email link errors get a fixed message, never the text from the link", () => {
  assert.equal(authLinkError(SITE), null);
  assert.match(authLinkError(`${SITE}#error_code=otp_expired&error_description=x`), /expired/);
  const msg = authLinkError(`${SITE}?error_description=%3Cscript%3Ealert(1)%3C%2Fscript%3E`);
  assert.doesNotMatch(msg, /script|alert/);
});

test("knows when this browser holds a session", () => {
  const store = (value) => ({ getItem: (k) => (k === AUTH_STORAGE_KEY ? value : null) });
  assert.ok(hasStoredSession(store("{}")));
  assert.ok(!hasStoredSession(store(null)));
  assert.ok(!hasStoredSession({ getItem: () => { throw new Error("blocked"); } }));
  const before = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("SecurityError"); } });
  try {
    assert.equal(hasStoredSession(), false); // blocked storage: no crash
  } finally {
    if (before) Object.defineProperty(globalThis, "localStorage", before);
    else delete globalThis.localStorage;
  }
});

test("errors become short, plain messages without internal details", () => {
  assert.match(friendlyError({ code: "invalid_credentials" }), /wrong/);
  assert.match(friendlyError({ message: "Email not confirmed" }), /Confirm/);
  assert.match(friendlyError({ code: "mfa_verification_failed" }), /code/);
  assert.match(friendlyError({ status: 429 }), /Too many/);
  assert.match(friendlyError({ code: "signup_disabled" }), /invite-only/);
  assert.match(friendlyError({ code: "42501", message: "permission denied for table journal_entries" }), /Sign in again/);
  assert.equal(friendlyError({ message: 'relation "x" does not exist' }), "Something went wrong. Try again.");
  assert.equal(friendlyError(undefined), "Something went wrong. Try again.");
});
