import { useTranslations } from "next-intl";
import Link from "next/link";

const LINKS = [
  { href: "/explore", label: "explore" },
  { href: "/create-event", label: "createEvent" },
  { href: "/tickets/find", label: "findTickets" },
  { href: "/privacy", label: "privacy" },
  { href: "/terms", label: "terms" },
] as const;

export default function Footer() {
  const t = useTranslations("Footer");
  return (
    <footer className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 border-t px-6 py-8 text-sm text-muted-foreground md:flex-row">
      <p>
        © {new Date().getFullYear()} spott<span className="text-purple-400">*</span>{" "}
        · {t("tagline")}
      </p>
      <nav aria-label={t("nav")}>
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="hover:text-foreground">
                {t(link.label)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
