import { useTranslations } from "next-intl";
import Image from "next/image";
import Link from "next/link";
import {
  CalendarCheck,
  MessageCircle,
  QrCode,
  Search,
  Sparkles,
  Ticket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import LandingEvents from "@/components/landing-events";

const FOR_ATTENDEES = [
  { icon: Search, key: "find" },
  { icon: Ticket, key: "register" },
  { icon: QrCode, key: "door" },
] as const;

const FOR_ORGANIZERS = [
  { icon: Sparkles, key: "ai" },
  { icon: MessageCircle, key: "share" },
  { icon: CalendarCheck, key: "checkIn" },
] as const;

type Step = (typeof FOR_ATTENDEES)[number] | (typeof FOR_ORGANIZERS)[number];

function Steps({ title, steps }: { title: string; steps: readonly Step[] }) {
  const t = useTranslations("Landing.steps");
  return (
    <div>
      <h3 className="mb-6 text-2xl font-bold">{title}</h3>
      <ul className="space-y-6">
        {steps.map(({ icon: Icon, key }) => (
          <li key={key} className="flex gap-4">
            <div className="h-fit rounded-lg bg-purple-500/15 p-2.5 text-purple-500">
              <Icon className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <p className="font-semibold">{t(`${key}.title`)}</p>
              <p className="text-muted-foreground">{t(`${key}.text`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function LandingPage() {
  const t = useTranslations("Landing");
  return (
    <div className="space-y-24 pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div className="text-center sm:text-left">
            <p className="mb-6 font-light tracking-wide text-muted-foreground">
              spott<span className="text-purple-400">*</span>
            </p>

            <h1 className="mb-6 text-5xl font-bold leading-[0.95] tracking-tight sm:text-6xl md:text-7xl">
              {t("titleLine1")}
              <br />
              {t("titleLine2")}
              <br />
              <span className="bg-linear-to-r from-blue-400 via-purple-400 to-orange-400 bg-clip-text text-transparent">
                {t("titleAccent")}
              </span>
            </h1>

            <p className="mb-12 max-w-lg text-lg font-light text-muted-foreground sm:text-xl">
              {t("intro")}
            </p>

            <div className="flex flex-wrap justify-center gap-3 sm:justify-start">
              <Button asChild size="xl" className="rounded-full">
                <Link href="/explore">{t("getStarted")}</Link>
              </Button>
              <Button asChild size="xl" variant="outline" className="rounded-full">
                <Link href="/create-event">{t("host")}</Link>
              </Button>
            </div>
          </div>

          <div className="relative block">
            <Image
              src="/hero.webp"
              alt={t("heroAlt")}
              width={1013}
              height={1080}
              className="h-auto w-full"
              priority
            />
          </div>
        </div>
      </section>

      {/* Upcoming events */}
      <section className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">{t("soonTitle")}</h2>
            <p className="text-muted-foreground">{t("soonBody")}</p>
          </div>
          <Button asChild variant="outline">
            <Link href="/explore">{t("seeAll")}</Link>
          </Button>
        </div>
        <LandingEvents />
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl">
        <h2 className="mb-10 text-3xl font-bold">{t("howTitle")}</h2>
        <div className="grid gap-12 md:grid-cols-2">
          <Steps title={t("attending")} steps={FOR_ATTENDEES} />
          <Steps title={t("hosting")} steps={FOR_ORGANIZERS} />
        </div>
      </section>

      {/* Call to action */}
      <section className="mx-auto max-w-7xl rounded-2xl bg-linear-to-r from-purple-600 to-pink-600 p-10 text-center text-white">
        <h2 className="mb-3 text-3xl font-bold">{t("ctaTitle")}</h2>
        <p className="mb-6 text-white/85">{t("ctaBody")}</p>
        <Button asChild size="xl" variant="secondary" className="rounded-full">
          <Link href="/create-event">{t("ctaButton")}</Link>
        </Button>
      </section>
    </div>
  );
}
