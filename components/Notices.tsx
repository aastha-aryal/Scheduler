import Link from "next/link";

export function Notices({ notices }: { notices: string[] }) {
  if (!notices.length) return null;
  return (
    <section className="panel" role="status">
      <h2>Notifications</h2>
      {notices.slice(0, 5).map((n) => <div className="today-item" key={n}>{n} <Link href="/marks">View sheet</Link></div>)}
    </section>
  );
}
