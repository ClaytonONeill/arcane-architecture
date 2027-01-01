import { site, workspacePackages } from '../lib/site';

/** Placeholder home page. The real shell, tokens and routes arrive in WP-06 and WP-07. */
export default function HomePage() {
  return (
    <main>
      <h1>{site.name}</h1>
      <p>{site.description}</p>
      <p>Scaffold (WP-01). Wired packages:</p>
      <ul>
        {workspacePackages.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </main>
  );
}
