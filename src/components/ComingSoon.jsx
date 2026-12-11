// Placeholder for a feature whose service isn't connected yet. It says plainly what is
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
