import { HostIntegration } from "./HostIntegration";
import { FileBrowser } from "h2-react-file-browser";
import { initial } from "../playground/sample";
import { docs, examples, packagePage, release, repo } from "./data";
import { Code, Inline, Notes } from "./Code";

export function PageTitle({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: string;
}) {
  return (
    <div className="page-title">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}

export function Overview() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            React UI library <span>·</span> v{docs.version}
          </span>
          <h1>A file browser for your React app</h1>
          <p>
            Browse, preview and select files in a panel that fits your app. Keep
            files, storage and permissions under your control.
          </p>
          <div className="hero-actions">
            <a className="solid" href="#install">
              Get started
            </a>
            <a className="secondary" href="#playground">
              Open playground
            </a>
          </div>
          <a className="release-link" href={release}>
            Release v{docs.version} <span aria-hidden>↗</span>
          </a>
        </div>
        <section
          className="hero-demo"
          aria-label="Interactive file browser example"
        >
          <div className="hero-demo-bar">
            <span aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <span>Project library</span>
            <span className="demo-caption">React 19</span>
          </div>
          <FileBrowser
            initialFiles={initial.filter(
              (file) => !file.folder && file.parent === "root",
            )}
            theme="soft"
            height="clamp(520px, 100dvh - 465px, 900px)"
            branding={{ name: "Library" }}
            sidebar={false}
            readOnly
            defaultAppearance={{ theme: "light" }}
          />
        </section>
      </section>
      <section className="overview-links" aria-label="Popular guides">
        <a href="#install">
          <strong>Embed a panel</strong>
          <span>Install in React or Next.js and bring your own file data.</span>
        </a>
        <a href="#api">
          <strong>Use the API</strong>
          <span>Find props, entry points and extension contracts.</span>
        </a>
        <a href="#examples">
          <strong>Try an integration</strong>
          <span>
            Compare a read-only library, picker and right-to-left layout.
          </span>
        </a>
      </section>
    </>
  );
}

export function Install() {
  const sample = `import { FileBrowser, type Entry } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

const files: Entry[] = [
  { id: "brief", parent: "root", name: "Brief.txt", date: 1, mime: "text/plain", body: "Kickoff notes" },
];

export default function App() {
  return <FileBrowser files={files} readOnly height={460} />;
}`;
  return (
    <>
      <PageTitle eyebrow="Get started" title="Install and embed">
        Add a file browser to an existing React 19 app with an ESM-aware
        bundler.
      </PageTitle>
      <div className="article">
        <h2>Install the current release</h2>
        <Code
          label="npm command"
          content={"npm install h2-react-file-browser@" + docs.version}
        />
        <p>
          Import the stylesheet once. Give the panel a height or set its height
          to 100% inside a parent with a defined size.
        </p>
        <Code label="React example" content={sample} />
        <h2>Choose who owns the files</h2>
        <p>
          Pass <code>files</code> for controlled entries. Handle{" "}
          <code>onFileAction</code> or <code>onFilesChange</code> to accept
          proposed changes. Pass <code>initialFiles</code> for a browser that
          keeps edits in memory. Add <code>readOnly</code> for browsing and
          preview.
        </p>
        <h2>Connect permissions and appearance</h2>
        <p>
          Use <code>allowInReadOnly</code> for a host action that can run on a
          locked file source. Connect the host color scheme with{" "}
          <code>appearance</code> and keep the panel mounted.
        </p>
        <p>
          For a source with no Trash location, set{" "}
          <code>deleteMode="permanent"</code>. Handle the confirmed{" "}
          <code>delete</code> event in the host. Send <code>requestedIds</code>{" "}
          to the host operation and refresh <code>files</code> after it
          succeeds.
        </p>
        <p>
          <a href="#examples/host-controls">Try the host integration</a>
        </p>
        <h2>App Router and form libraries</h2>
        <p>
          Import the CSS in the root Next.js layout and render file interactions
          in a client component. The example includes a React Hook Form picker
          with validation and reset.
        </p>
        <p>
          <a href={repo + "/tree/v" + docs.version + "/examples/next-app"}>
            Next.js and form example
          </a>{" "}
          · <a href={packagePage}>npm package</a>
        </p>
      </div>
    </>
  );
}

export function Api() {
  const [, target] = window.location.hash.slice(1).split("/");
  return (
    <>
      <PageTitle eyebrow="Reference" title="Component API">
        Look up controls, file ownership, accessibility and host integration
        props.
      </PageTitle>
      <div className="article wide-article">
        <p>
          <a href={repo + "/blob/v" + docs.version + "/docs/public-api.md"}>
            Supported import paths and versioning
          </a>{" "}
          ·{" "}
          <a href={repo + "/blob/v" + docs.version + "/ARCHITECTURE.md"}>
            Architecture and types
          </a>
        </p>
        <dl className="api-list">
          {docs.api.map((row) => (
            <div
              key={row.id}
              id={row.id}
              aria-current={target === row.id ? "location" : undefined}
            >
              <dt>
                <Inline text={row.name} />
              </dt>
              <dd>
                <Inline text={row.description} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}

export function Examples() {
  return (
    <>
      <PageTitle eyebrow="Examples" title="Explore the browser in context">
        Browse files as a guest, select images for a form, or mirror the layout
        for Arabic.
      </PageTitle>
      <div className="example-cards">
        <article className="panel-card">
          <h2>Read-only library</h2>
          <FileBrowser initialFiles={initial} readOnly compact height={350} />
        </article>
        <article className="panel-card">
          <h2>Image picker</h2>
          <FileBrowser
            files={initial}
            mode="picker"
            multiple
            maxSelection={3}
            accept={["image/*"]}
            compact
            height={350}
          />
        </article>
        <article className="panel-card">
          <h2>Right-to-left layout</h2>
          <FileBrowser
            initialFiles={initial}
            direction="rtl"
            readOnly
            compact
            height={350}
          />
        </article>
      </div>
      <HostIntegration />
      <p className="download-row">
        <a href={examples} className="secondary">
          Download offline examples
        </a>
      </p>
    </>
  );
}

export function Changelog() {
  return (
    <>
      <PageTitle eyebrow="Releases" title="Changelog">
        Follow changes to the package and its public integration contracts.
      </PageTitle>
      <div className="article">
        <p>
          <a href={release}>Current GitHub release</a>
        </p>
        <Notes text={docs.changelog} />
      </div>
    </>
  );
}

export function Migration() {
  return (
    <>
      <PageTitle eyebrow="Upgrade guide" title="Migrate from v1.9 to v2">
        Update your integration and verify the upgrade in your own React app.
      </PageTitle>
      <div className="article">
        <p>
          <a href={repo + "/blob/v" + docs.version + "/docs/MIGRATION-v2.md"}>
            Migration guide on GitHub
          </a>
        </p>
        <Notes text={docs.migration} />
      </div>
    </>
  );
}
