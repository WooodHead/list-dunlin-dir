import { Link } from "@tanstack/react-router";

export function Missing() {
  return (
    <main className="ld-wrap" style={{ paddingTop: 72, paddingBottom: 96 }}>
      <h1 style={{ fontSize: 38, margin: "0 0 12px" }}>Page not found</h1>
      <p className="ld-lead">That route does not exist in ListDunlin.</p>
      <div className="ld-mt">
        <Link to="/" className="ld-btn-primary">Return to directory</Link>
      </div>
    </main>
  );
}
