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
  {
    icon: Search,
    title: "Find what's on",
    text: "Browse events in Kigali, Musanze, Rubavu, Huye and across Rwanda, by city or by what you're into.",
  },
  {
    icon: Ticket,
    title: "Register in seconds",
    text: "No account needed. Your ticket arrives by email, with a calendar invite and a reminder the day before.",
  },
  {
    icon: QrCode,
    title: "Show your QR at the door",
    text: "Open your ticket on your phone, even if you registered as a guest.",
  },
];

const FOR_ORGANIZERS = [
  {
    icon: Sparkles,
    title: "Draft with AI",
    text: "Describe your idea and get a title, description and suggested capacity to start from.",
  },
  {
    icon: MessageCircle,
    title: "Share it anywhere",
    text: "Every event gets a page with a rich preview for WhatsApp, X and LinkedIn.",
  },
  {
    icon: CalendarCheck,
    title: "Check people in",
    text: "Scan tickets with your phone at the door, and keep attendees updated if plans change.",
  },
];

function Steps({ title, steps }: { title: string; steps: typeof FOR_ATTENDEES }) {
  return (
    <div>
      <h3 className="mb-6 text-2xl font-bold">{title}</h3>
      <ul className="space-y-6">
        {steps.map(({ icon: Icon, title: stepTitle, text }) => (
          <li key={stepTitle} className="flex gap-4">
            <div className="h-fit rounded-lg bg-purple-500/15 p-2.5 text-purple-500">
              <Icon className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <p className="font-semibold">{stepTitle}</p>
              <p className="text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function LandingPage() {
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
              Discover &<br />
              create amazing
              <br />
              <span className="bg-linear-to-r from-blue-400 via-purple-400 to-orange-400 bg-clip-text text-transparent">
                events.
              </span>
            </h1>

            <p className="mb-12 max-w-lg text-lg font-light text-muted-foreground sm:text-xl">
              Meetups, concerts, workshops and more across Rwanda. Register in
              seconds, or host your own.
            </p>

            <div className="flex flex-wrap justify-center gap-3 sm:justify-start">
              <Button asChild size="xl" className="rounded-full">
                <Link href="/explore">Get Started</Link>
              </Button>
              <Button asChild size="xl" variant="outline" className="rounded-full">
                <Link href="/create-event">Host an event</Link>
              </Button>
            </div>
          </div>

          <div className="relative block">
            <Image
              src="/hero.webp"
              alt="The Spott app showing an event on a phone"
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
            <h2 className="text-3xl font-bold">Happening soon</h2>
            <p className="text-muted-foreground">Popular events coming up</p>
          </div>
          <Button asChild variant="outline">
            <Link href="/explore">See all events</Link>
          </Button>
        </div>
        <LandingEvents />
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl">
        <h2 className="mb-10 text-3xl font-bold">How Spott works</h2>
        <div className="grid gap-12 md:grid-cols-2">
          <Steps title="Going to an event" steps={FOR_ATTENDEES} />
          <Steps title="Hosting one" steps={FOR_ORGANIZERS} />
        </div>
      </section>

      {/* Call to action */}
      <section className="mx-auto max-w-7xl rounded-2xl bg-linear-to-r from-purple-600 to-pink-600 p-10 text-center text-white">
        <h2 className="mb-3 text-3xl font-bold">Have something to share?</h2>
        <p className="mb-6 text-white/85">
          Create an event in minutes. It&apos;s free, and you can start before
          making an account.
        </p>
        <Button asChild size="xl" variant="secondary" className="rounded-full">
          <Link href="/create-event">Create an event</Link>
        </Button>
      </section>
    </div>
  );
}
