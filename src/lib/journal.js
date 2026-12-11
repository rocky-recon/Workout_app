// Training journal: settings and pure checks. No network and no React here, so it is easy to
// unit test. The database enforces the same rules again (supabase/migrations/*_journal.sql);
// these checks only give people a clear message before a request is sent.

import { toDateKey } from "./wod.js";

// Public values, made to ship in the browser. The publishable key only identifies the
// project: every journal read and write is still limited by the database rules (own
// entries only, two-step verification required). The secret key never goes in this app.
export const SUPABASE = Object.freeze({
  url: "https://kgbulaevlvkmmehwalkp.supabase.co",
  publishableKey: "sb_publishable_MjlANDpN7Q3Ea6aYig3Y1Q_A2Xi6sAN",
});

// Invite-only while in testing: public sign-up is also turned off in Supabase (the real
// control, since the sign-up API is public). This only hides the "Create an account" option.
export const SIGNUPS_OPEN = false;

// Where the sign-in session is kept in this browser (localStorage).
export const AUTH_STORAGE_KEY = "slodrip.auth.v1";

export const NOTES_MAX = 2000;
export const PASSWORD_MIN = 10;
// bcrypt, which Supabase uses for passwords, ignores anything past 72 bytes.
export const PASSWORD_MAX_BYTES = 72;
export const LEVELS = Object.freeze(["amateur", "bro", "athlete"]);
const WORKOUT_ID = /^[a-z0-9-]{1,64}$/;

/** True when this browser already holds a journal sign-in. */
export function hasStoredSession(storage) {
  try {
    // Looked up inside the try: reading localStorage itself throws when storage is blocked.
    return Boolean((storage ?? globalThis.localStorage)?.getItem(AUTH_STORAGE_KEY));
  } catch {
    return false;
  }
}

/**
 * True when another website has put this page in a frame. The journal won't open there,
 * so a hidden frame can't trick someone into clicking journal buttons (clickjacking).
 * GitHub Pages can't send the frame-ancestors header that would block this outright.
 */
export function framedByOtherSite(win = globalThis.window) {
  try {
    if (!win || win.top === win.self) return false;
    return win.top.location.origin !== win.location.origin;
  } catch {
    return true; // reading the top page was blocked, so it's another site
  }
}

/** True when the page was opened from a sign-in email link (success or error). */
export function isAuthRedirect(href) {
  const url = new URL(href);
  const hash = new URLSearchParams(url.hash.slice(1));
  return url.searchParams.has("code") || url.searchParams.has("error_description") || hash.has("error_description");
}

/**
 * Reads an error sent back by a sign-in email link and returns a short message, or null.
 * The provider's own text is not shown, so nothing from the address bar is echoed.
 */
export function authLinkError(href) {
  const url = new URL(href);
  const hash = new URLSearchParams(url.hash.slice(1));
  const code = url.searchParams.get("error_code") ?? hash.get("error_code");
  const failed = url.searchParams.has("error_description") || hash.has("error_description");
  if (!failed) return null;
  if (code === "otp_expired") return "That email link has expired or was already used. Sign in to get a new one.";
  return "That email link didn't work. Try signing in again.";
}

/** The page address without any sign-in leftovers, for history.replaceState. */
export function cleanAuthUrl(href) {
  const url = new URL(href);
  for (const key of ["code", "error", "error_code", "error_description"]) url.searchParams.delete(key);
  if (/error_description|access_token/.test(url.hash)) url.hash = "";
  return url.toString();
}

/** Keeps only digits, at most six, from what was typed or pasted into a code box. */
export function cleanCode(input) {
  return String(input ?? "").replace(/\D/g, "").slice(0, 6);
}

export const isSixDigitCode = (code) => /^\d{6}$/.test(code);

/** Returns a message if the password can't be used for a new account, else null. */
export function passwordProblem(password) {
  if (typeof password !== "string" || password.length < PASSWORD_MIN) {
    return `Use at least ${PASSWORD_MIN} characters.`;
  }
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return "Use a shorter password (72 bytes at most).";
  }
  return null;
}

/**
 * Builds the row to save for one day. Returns { row } or { error } with a message.
 * The date is the calendar day the person sees, not UTC.
 */
export function buildEntry({ userId, date, workoutId, level, completed, effort, notes }) {
  if (typeof userId !== "string" || !userId) return { error: "Sign in again to save." };
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return { error: "Pick a day first." };
  if (!WORKOUT_ID.test(workoutId ?? "")) return { error: "This workout can't be logged." };
  if (!LEVELS.includes(level)) return { error: "Pick a level first." };
  let effortValue = null;
  if (effort !== "" && effort !== null && effort !== undefined) {
    effortValue = Number(effort);
    if (!Number.isInteger(effortValue) || effortValue < 1 || effortValue > 10) {
      return { error: "Effort is a number from 1 to 10." };
    }
  }
  const text = String(notes ?? "").trim();
  if (text.length > NOTES_MAX) return { error: `Notes can be up to ${NOTES_MAX} characters.` };
  return {
    row: {
      user_id: userId,
      entry_date: toDateKey(date),
      workout_id: workoutId,
      level,
      completed: Boolean(completed),
      effort: effortValue,
      notes: text,
    },
  };
}

/**
 * Turns a sign-in or database error into a short, plain message. Known cases get specific
 * advice; anything else gets a generic line, so internal details are never shown.
 */
export function friendlyError(error) {
  const code = error?.code ?? "";
  const status = error?.status ?? 0;
  const message = String(error?.message ?? "");
  if (code === "invalid_credentials" || /invalid login credentials/i.test(message)) {
    return "Email or password is wrong.";
  }
  if (code === "email_not_confirmed" || /email not confirmed/i.test(message)) {
    return "Confirm your email first: open the link we sent you.";
  }
  if (code === "user_already_exists" || /already registered/i.test(message)) {
    return "That email already has an account. Sign in instead.";
  }
  if (code === "weak_password") return "Pick a stronger password: longer, and not a common one.";
  if (code === "mfa_verification_failed" || /invalid totp code/i.test(message)) {
    return "That code didn't match. Use the newest code from your authenticator app.";
  }
  if (code === "mfa_challenge_expired") return "That took too long. Enter a fresh code.";
  if (code === "signup_disabled" || /signups not allowed/i.test(message)) {
    return "The journal is invite-only for now. Sign in if you were invited.";
  }
  if (code === "email_address_not_authorized") {
    return "Sign-up email can't be sent to that address yet. The journal is in private testing.";
  }
  if (status === 429 || /rate limit|too many/i.test(message)) {
    return "Too many tries. Wait a few minutes and try again.";
  }
  if (code === "42501" || status === 401 || status === 403) {
    return "Your sign-in has expired. Sign in again.";
  }
  if (/fetch|network/i.test(message)) return "Can't reach the journal. Check your connection and try again.";
  return "Something went wrong. Try again.";
}
