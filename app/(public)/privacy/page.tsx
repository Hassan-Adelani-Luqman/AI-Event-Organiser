import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy · Spott" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="December 2026">
      <p>
        Spott helps people find and host events in Rwanda. This page explains
        what personal data we collect, why, and the choices you have, in line
        with Rwanda&apos;s Law No. 058/2021 on the protection of personal data
        and privacy.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Account details from sign-in: your name, email address and profile picture.</li>
        <li>When you register for an event: the name, email and (optional) phone number you enter.</li>
        <li>Preferences you choose: your city and the categories you&apos;re interested in.</li>
        <li>Events you create, and who has registered and checked in to them.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To run events: issuing tickets, checking people in, and showing organizers their attendee list.</li>
        <li>To email you about events you registered for: your ticket, a reminder, and notices if the event changes or is cancelled.</li>
        <li>To suggest events, using your city and interests.</li>
        <li>We only email you about other events if you tick the box to agree.</li>
      </ul>

      <h2>Who else sees it</h2>
      <p>
        Organizers see the name, email and phone number of people registered for
        their events. We use these services to run Spott, which process data
        outside Rwanda: Clerk (sign-in), Convex (database), Brevo (email), Google
        Gemini (drafting event text, when an organizer asks) and Unsplash (cover
        photos). We don&apos;t sell personal data.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete your personal data, or object to
        how we use it. You can cancel a registration from your ticket at any
        time.
      </p>

      <h2>Contact</h2>
      <p>For privacy questions, contact the Spott team at the address we publish here before launch.</p>
    </LegalPage>
  );
}
