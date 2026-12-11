import { useCallback, useEffect, useId, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";
import {
  authLinkError,
  buildEntry,
  cleanAuthUrl,
  cleanCode,
  friendlyError,
  isAuthRedirect,
  isSixDigitCode,
  NOTES_MAX,
  PASSWORD_MIN,
  passwordProblem,
  SIGNUPS_OPEN,
} from "../lib/journal.js";
import { toDateKey } from "../lib/wod.js";

// The signed-in journal. Steps, in order:
//   signedOut -> (sign in) -> enroll or verify (two-step verification) -> ready
// The database refuses every journal read and write until the session has finished
// two-step verification (aal2), so these screens are for clarity, not the security boundary.

const appUrl = () => {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  return url.toString();
};

export default function JournalPanel({ date, workout, level }) {
  const [stage, setStage] = useState("loading");
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState(() =>
    authLinkError(window.location.href)
      ? { kind: "error", text: authLinkError(window.location.href) }
      : null
  );
  const headingRef = useRef(null);
  const firstStage = useRef(true);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const session = data?.session;
    if (!session) {
      setUser(null);
      setStage("signedOut");
      return;
    }
    setUser(session.user);
    const { data: aal, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) throw error;
    if (aal.currentLevel === "aal2") setStage("ready");
    else if (aal.nextLevel === "aal2") setStage("verify");
    else setStage("enroll");
  }, []);

  useEffect(() => {
    let alive = true;
    const run = () =>
      refresh().catch((err) => {
        if (!alive) return;
        setStage("signedOut");
        setMessage({ kind: "error", text: friendlyError(err) });
      });

    run().then(() => {
      // An email link that still carries a code here couldn't be used in this browser
      // (for example, it was opened on another device). The email is confirmed anyway.
      if (!alive || !isAuthRedirect(window.location.href)) return;
      const hadCode = new URL(window.location.href).searchParams.has("code");
      window.history.replaceState(window.history.state, "", cleanAuthUrl(window.location.href));
      if (hadCode) setMessage({ kind: "info", text: "If you just confirmed your email, sign in below." });
    });

    // Supabase warns against calling it from inside this callback, so defer the refresh.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "INITIAL_SESSION") setTimeout(() => alive && run(), 0);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [refresh]);

  // Move focus to the new step's heading so screen reader and keyboard users know it changed.
  useEffect(() => {
    if (stage === "loading") return;
    if (firstStage.current) {
      firstStage.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [stage]);

  const say = (kind, text) => setMessage(text ? { kind, text } : null);
  const fail = (err) => say("error", friendlyError(err));
  const signOut = async () => {
    say(null);
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) fail(error);
  };

  return (
    <div className="journal-body">
      {message && (
        <p className={`journal-msg ${message.kind}`} role={message.kind === "error" ? "alert" : "status"}>
          {message.text}
        </p>
      )}

      {stage === "loading" && <p role="status">Checking your sign-in…</p>}

      {stage === "signedOut" && <SignIn headingRef={headingRef} say={say} fail={fail} />}

      {stage === "enroll" && (
        <Enroll headingRef={headingRef} say={say} fail={fail} onDone={refresh} onSignOut={signOut} />
      )}

      {stage === "verify" && (
        <Verify headingRef={headingRef} say={say} fail={fail} onDone={refresh} onSignOut={signOut} />
      )}

      {stage === "ready" && user && (
        <>
          <Entry
            headingRef={headingRef}
            userId={user.id}
            date={date}
            workout={workout}
            level={level}
            say={say}
            fail={fail}
          />
          <Account email={user.email} say={say} fail={fail} onSignOut={signOut} />
        </>
      )}
    </div>
  );
}

function SignIn({ headingRef, say, fail }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const hintId = useId();
  const signUp = SIGNUPS_OPEN && mode === "signup";

  const submit = async (event) => {
    event.preventDefault();
    say(null);
    if (signUp) {
      const problem = passwordProblem(password);
      if (problem) return say("error", problem);
    }
    setBusy(true);
    try {
      if (signUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: appUrl() },
        });
        if (error) throw error;
        setPassword("");
        setMode("signin");
        say("info", "Check your email for a link to confirm your account, then sign in here.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setPassword("");
      }
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="journal-form" onSubmit={submit} aria-labelledby="journal-step">
      <h3 id="journal-step" ref={headingRef} tabIndex={-1}>
        {signUp ? "Create your account" : "Sign in"}
      </h3>
      <label>
        Email
        <input
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label>
        Password
        <input
          type="password"
          autoComplete={signUp ? "new-password" : "current-password"}
          required
          minLength={signUp ? PASSWORD_MIN : undefined}
          aria-describedby={signUp ? hintId : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      {signUp && (
        <p id={hintId} className="journal-hint">
          At least {PASSWORD_MIN} characters. A password manager makes this easy.
        </p>
      )}
      <div className="journal-actions">
        <button type="submit" className="primary-btn" disabled={busy}>
          {busy ? "Please wait…" : signUp ? "Create account" : "Sign in"}
        </button>
        {SIGNUPS_OPEN && (
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              say(null);
              setMode(signUp ? "signin" : "signup");
            }}
          >
            {signUp ? "I already have an account" : "New here? Create an account"}
          </button>
        )}
      </div>
    </form>
  );
}

function CodeField({ code, setCode }) {
  return (
    <label>
      6-digit code
      <input
        className="code-input"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        required
        value={code}
        onChange={(e) => setCode(cleanCode(e.target.value))}
      />
    </label>
  );
}

function Enroll({ headingRef, say, fail, onDone, onSignOut }) {
  const [factor, setFactor] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const start = async () => {
    say(null);
    setBusy(true);
    try {
      // Clear any half-finished setup from before, so the new one can use the same name.
      const { data: list, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) throw listError;
      for (const f of list.all) {
        if (f.factor_type === "totp" && f.status !== "verified") {
          const { error } = await supabase.auth.mfa.unenroll({ factorId: f.id });
          if (error) throw error;
        }
      }
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "SLO Drip" });
      if (error) throw error;
      setFactor({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (event) => {
    event.preventDefault();
    say(null);
    if (!isSixDigitCode(code)) return say("error", "Enter the 6-digit code from your authenticator app.");
    setBusy(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
      if (error) throw error;
      setCode("");
      await onDone();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="journal-form">
      <h3 id="journal-step" ref={headingRef} tabIndex={-1}>
        Set up two-step verification
      </h3>
      {!factor ? (
        <>
          <p>
            Your journal is locked behind a second step. You'll need an authenticator app, such as Google
            Authenticator, Microsoft Authenticator, 1Password or Bitwarden.
          </p>
          <div className="journal-actions">
            <button type="button" className="primary-btn" onClick={start} disabled={busy}>
              {busy ? "Please wait…" : "Start setup"}
            </button>
            <button type="button" className="link-btn" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={verify} className="journal-form" aria-labelledby="journal-step">
          <ol className="journal-steps">
            <li>In your authenticator app, add an account and scan this code.</li>
            <li>Type the 6-digit code the app shows.</li>
          </ol>
          <img className="journal-qr" src={factor.qr} alt="QR code that adds SLO Drip to an authenticator app" />
          <p className="journal-hint">
            Can't scan? Enter this key in the app instead:{" "}
            <code className="journal-secret">{factor.secret}</code>
          </p>
          <CodeField code={code} setCode={setCode} />
          <div className="journal-actions">
            <button type="submit" className="primary-btn" disabled={busy}>
              {busy ? "Checking…" : "Turn on"}
            </button>
            <button type="button" className="link-btn" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Verify({ headingRef, say, fail, onDone, onSignOut }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const verify = async (event) => {
    event.preventDefault();
    say(null);
    if (!isSixDigitCode(code)) return say("error", "Enter the 6-digit code from your authenticator app.");
    setBusy(true);
    try {
      const { data, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) throw listError;
      const factor = data.totp[0];
      if (!factor) return await onDone();
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
      if (error) throw error;
      setCode("");
      await onDone();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="journal-form" onSubmit={verify} aria-labelledby="journal-step">
      <h3 id="journal-step" ref={headingRef} tabIndex={-1}>
        Enter your code
      </h3>
      <p>Open your authenticator app and type the 6-digit code for SLO Drip.</p>
      <CodeField code={code} setCode={setCode} />
      <div className="journal-actions">
        <button type="submit" className="primary-btn" disabled={busy}>
          {busy ? "Checking…" : "Unlock journal"}
        </button>
        <button type="button" className="link-btn" onClick={onSignOut}>
          Sign out
        </button>
      </div>
    </form>
  );
}

const EFFORT_LABELS = { 1: "very easy", 3: "easy", 5: "moderate", 7: "hard", 9: "very hard", 10: "all out" };
const dayLabel = (date) =>
  date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });

function Entry({ headingRef, userId, date, workout, level, say, fail }) {
  const key = toDateKey(date);
  const [loadedKey, setLoadedKey] = useState(null);
  const [exists, setExists] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [effort, setEffort] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const countId = useId();

  useEffect(() => {
    // Until the new day loads, loadedKey !== key, so the form shows as busy.
    let alive = true;
    supabase
      .from("journal_entries")
      .select("completed, effort, notes")
      .eq("entry_date", key)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) fail(error);
        setExists(Boolean(data));
        setCompleted(data?.completed ?? false);
        setEffort(data?.effort ? String(data.effort) : "");
        setNotes(data?.notes ?? "");
        setLoadedKey(key);
      });
    return () => {
      alive = false;
    };
    // Reload only when the day changes; fail is a fresh function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const save = async (event) => {
    event.preventDefault();
    say(null);
    const built = buildEntry({ userId, date, workoutId: workout.id, level, completed, effort, notes });
    if (built.error) return say("error", built.error);
    setBusy(true);
    const { error } = await supabase
      .from("journal_entries")
      .upsert(built.row, { onConflict: "user_id,entry_date" });
    setBusy(false);
    if (error) return fail(error);
    setExists(true);
    say("info", `Saved for ${dayLabel(date)}.`);
  };

  const remove = async () => {
    say(null);
    setBusy(true);
    const { error } = await supabase.from("journal_entries").delete().eq("entry_date", key);
    setBusy(false);
    if (error) return fail(error);
    setExists(false);
    setCompleted(false);
    setEffort("");
    setNotes("");
    say("info", `Deleted the entry for ${dayLabel(date)}.`);
  };

  const loading = loadedKey !== key;

  return (
    <form className="journal-form" onSubmit={save} aria-labelledby="journal-step" aria-busy={loading}>
      <h3 id="journal-step" ref={headingRef} tabIndex={-1}>
        {dayLabel(date)}
      </h3>
      <p className="journal-hint">
        {workout.title} · {level[0].toUpperCase() + level.slice(1)}
        {exists ? " · saved" : ""}
      </p>
      <fieldset disabled={loading || busy}>
        <legend className="sr-only">Entry for {dayLabel(date)}</legend>
        <label className="journal-check">
          <input type="checkbox" checked={completed} onChange={(e) => setCompleted(e.target.checked)} />
          I did this workout
        </label>
        <label>
          How hard did it feel?
          <select value={effort} onChange={(e) => setEffort(e.target.value)}>
            <option value="">Not set</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
                {EFFORT_LABELS[n] ? ` – ${EFFORT_LABELS[n]}` : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Notes
          <textarea
            rows={4}
            maxLength={NOTES_MAX}
            aria-describedby={countId}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
        <p id={countId} className="journal-hint">
          {notes.length} of {NOTES_MAX} characters. Skip anything you wouldn't want stored.
        </p>
        <div className="journal-actions">
          <button type="submit" className="primary-btn">
            {busy ? "Saving…" : "Save"}
          </button>
          {exists && (
            <button type="button" className="link-btn" onClick={remove}>
              Delete this entry
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
}

function Account({ email, say, fail, onSignOut }) {
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const deleteAccount = async (event) => {
    event.preventDefault();
    if (confirm !== "DELETE") return;
    say(null);
    setBusy(true);
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      setBusy(false);
      return fail(error);
    }
    await supabase.auth.signOut({ scope: "local" });
    say("info", "Your account and every journal entry are deleted.");
  };

  return (
    <details className="journal-account">
      <summary>Account</summary>
      <p className="journal-hint">Signed in as {email}</p>
      <button type="button" className="text-btn" onClick={onSignOut}>
        Sign out
      </button>
      <form className="journal-form" onSubmit={deleteAccount}>
        <label>
          To delete your account and every journal entry, type DELETE
          <input
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </label>
        <div className="journal-actions">
          <button type="submit" className="danger-btn" disabled={confirm !== "DELETE" || busy}>
            {busy ? "Deleting…" : "Delete my account"}
          </button>
        </div>
      </form>
    </details>
  );
}
