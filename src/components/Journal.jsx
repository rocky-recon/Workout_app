import { Component, lazy, Suspense, useState } from "react";
import { framedByOtherSite, hasStoredSession, isAuthRedirect } from "../lib/journal.js";

// The journal code (and the Supabase client) loads only when someone opens the journal, or
// arrives already signed in or from a sign-in email link. Everyone else gets just the workout.
const JournalPanel = lazy(() => import("./JournalPanel.jsx"));

export default function Journal(props) {
  const [open, setOpen] = useState(
    () => hasStoredSession() || isAuthRedirect(window.location.href)
  );

  if (framedByOtherSite()) {
    return (
      <section className="panel journal" aria-labelledby="journal-title">
        <h2 id="journal-title">Training journal</h2>
        <p>Open SLO Drip in its own tab to use the journal.</p>
      </section>
    );
  }

  return (
    <section className="panel journal" aria-labelledby="journal-title">
      <h2 id="journal-title">Training journal</h2>
      {open ? (
        <LoadError>
          <Suspense fallback={<p role="status">Loading the journal…</p>}>
            <JournalPanel {...props} />
          </Suspense>
        </LoadError>
      ) : (
        <>
          <p>Log what you did, how hard it felt, and a few notes.</p>
          <ul className="journal-promises">
            <li>Private to you, protected by two-step verification.</li>
            <li>No location or body measurements are stored.</li>
            <li>Delete your account and every entry at any time.</li>
            <li>Stored with our database provider, Supabase. Never sold or used for ads.</li>
          </ul>
          <p>Invite-only while in testing.</p>
          <button type="button" className="text-btn" onClick={() => setOpen(true)}>
            Open the journal
          </button>
        </>
      )}
    </section>
  );
}

// If the journal code can't be downloaded (offline, or a new version replaced it), say so
// instead of leaving a blank box.
class LoadError extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <p role="alert">
        The journal didn't load. Check your connection, then reload the page.
      </p>
    );
  }
}
