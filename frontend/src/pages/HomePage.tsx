import { Link } from "react-router-dom";
import { BrandMark } from "../components/BrandMark";
import { GithubMark } from "../components/GithubMark";

const STEPS = [
  {
    title: "Drop the work",
    body: "Paste a list, upload a PDF, or attach screenshots in Workspace. Add project context when the agents need it.",
  },
  {
    title: "The fleet runs",
    body: "Multiple agents take the work against the repositories you connect. They use your tools and the context you supplied.",
  },
  {
    title: "Review what resolved",
    body: "Each item lands back in Workspace with status and a report. Mark it resolved when you are satisfied.",
  },
] as const;

export function HomePage() {
  return (
    <div className="home">
      <header className="home-top">
        <Link to="/" className="home-top-brand" aria-label="FleetAI home">
          <BrandMark />
        </Link>
        <nav className="home-top-nav" aria-label="Account">
          <Link to="/login">Sign in</Link>
          <Link className="btn btn-primary" to="/signup">
            Build your Fleet
          </Link>
        </nav>
      </header>

      <main>
        <section className="home-hero" aria-labelledby="home-headline">
          <div className="home-hero-copy">
            <p className="home-hero-brand">
              <BrandMark />
            </p>
            <h1 id="home-headline">A fleet of agents that take the work and finish it.</h1>
            <p className="home-lede">
              Give FleetAI the context. It runs multiple agents on that work—against the code you
              connect—and brings the results back to Workspace.
            </p>
            <div className="home-actions">
              <Link className="btn btn-primary" to="/signup">
                Build your Fleet
              </Link>
              <Link className="btn btn-ghost" to="/login">
                Sign in
              </Link>
            </div>
          </div>

          <div className="home-stage" aria-hidden="true">
            <div className="home-stage-glow" />
            <div className="home-stage-board">
              <div className="home-stage-col">
                <span className="home-stage-label">Intake</span>
                <span className="home-stage-item is-in">Auth form alignment</span>
                <span className="home-stage-item is-in">Publish self-improve</span>
                <span className="home-stage-item is-in">GitHub connect flow</span>
              </div>
              <div className="home-stage-col is-active">
                <span className="home-stage-label">Fleet</span>
                <span className="home-stage-item is-run">Agent A · reviewing</span>
                <span className="home-stage-item is-run">Agent B · patching</span>
                <span className="home-stage-item is-run">Agent C · verifying</span>
              </div>
              <div className="home-stage-col">
                <span className="home-stage-label">Resolved</span>
                <span className="home-stage-item is-out">CSRF on mutating routes</span>
                <span className="home-stage-item is-out">Workspace sidebar</span>
                <span className="home-stage-item is-out">Session idle lock</span>
              </div>
            </div>
          </div>
        </section>

        <section className="home-how" aria-labelledby="home-how-title">
          <h2 id="home-how-title">How the fleet works</h2>
          <p className="home-how-lede">
            One Workspace for intake and outcomes. No ticket queue to babysit—agents handle the work
            you give them.
          </p>
          <ol className="home-steps">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="home-step-index">{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="home-connect" aria-labelledby="home-connect-title">
          <h2 id="home-connect-title">Connects to the tools you already use</h2>
          <div className="home-connect-row">
            <GithubMark />
            <div>
              <strong>GitHub</strong>
              <p>Repositories the agents work in. Connect them under Connectors after you sign in.</p>
            </div>
          </div>
        </section>

        <section className="home-close">
          <h2>Ready to run the fleet?</h2>
          <p>Create an account and drop your first piece of work into Workspace.</p>
          <Link className="btn btn-primary" to="/signup">
            Build your Fleet
          </Link>
        </section>
      </main>
    </div>
  );
}
