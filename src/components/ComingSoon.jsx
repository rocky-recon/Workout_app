// Placeholders for features whose services aren't connected yet. They say plainly what is
// coming and how it will treat people's data; there are no buttons that don't work.

export function DemosComingSoon() {
  return (
    <section className="panel coming-soon" aria-labelledby="demos-title">
      <h2 id="demos-title">
        Movement demos <span className="pill">Coming soon</span>
      </h2>
      <p>Short how-to clips and photos for the main lifts in each workout.</p>
    </section>
  );
}

export function JournalComingSoon() {
  return (
    <section className="panel coming-soon" aria-labelledby="journal-title">
      <h2 id="journal-title">
        Training journal <span className="pill">Coming soon</span>
      </h2>
      <p>Log what you did, how hard it felt, and a few notes.</p>
      <ul>
        <li>Private to you, protected by two-step verification.</li>
        <li>No location or body measurements are stored.</li>
        <li>Delete your account and every entry at any time.</li>
      </ul>
    </section>
  );
}
