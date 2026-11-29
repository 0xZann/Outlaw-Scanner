import Link from "next/link";
export default function NotFound() {
  return (
    <div className="wrap page"><div className="panel error-card"><h1>Page not found</h1><p className="muted">That page doesn&apos;t exist.</p><div className="r-actions"><Link href="/">Go to the scanner</Link></div></div></div>
  );
}
