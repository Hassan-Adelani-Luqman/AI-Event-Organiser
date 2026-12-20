import Link from "next/link";

const LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/create-event", label: "Create an event" },
  { href: "/tickets/find", label: "Find my tickets" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export default function Footer() {
  return (
    <footer className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 border-t px-6 py-8 text-sm text-muted-foreground md:flex-row">
      <p>
        © {new Date().getFullYear()} spott<span className="text-purple-400">*</span>{" "}
        · Events in Rwanda
      </p>
      <nav aria-label="Footer">
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="hover:text-foreground">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
