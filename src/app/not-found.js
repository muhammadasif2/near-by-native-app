import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="state">
      <h1>Page not found</h1>
      <Link className="button" href="/">
        Back to the map
      </Link>
    </main>
  );
}
