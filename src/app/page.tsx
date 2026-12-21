import Link from "next/link";
import { PublicHeader } from "@/components/site-chrome";
import { FacadeStudy } from "@/components/study/facade-study";

export default function Home() {
  return (
    <>
      <PublicHeader />
      <main id="main-content" tabIndex={-1} className="landing">
        <section className="landing-hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="technical eyebrow">Brief review for real-estate teams</p>
            <h1 id="hero-title">Every revision,<br className="desktop-break" /> accounted for.</h1>
            <p className="lede">See what changed in a project brief, check the source, and send approved updates to the teams that need them.</p>
            <Link href="/projects" className="primary-action">Open your workspace <span aria-hidden="true">↗</span></Link>
          </div>
          <FacadeStudy />
        </section>
        <section className="workflow-summary" aria-labelledby="workflow-title">
          <div>
            <p className="technical eyebrow">From brief to decision</p>
            <h2 id="workflow-title">A clear record for each team.</h2>
          </div>
          <dl>
            <div><dt>Design</dt><dd>Upload a revised brief and keep the original version on record.</dd></div>
            <div><dt>Review</dt><dd>Compare values and source quotes, then approve or reject with a recorded decision.</dd></div>
            <div><dt>Marketing &amp; Sales</dt><dd>See approved changes and the actions relevant to your department.</dd></div>
          </dl>
        </section>
      </main>
    </>
  );
}
