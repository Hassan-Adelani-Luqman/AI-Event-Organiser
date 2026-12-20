import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms · Spott" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="December 2026">
      <p>
        These terms cover using Spott to find, register for and host events.
        By using Spott you agree to them.
      </p>

      <h2>Registering for events</h2>
      <ul>
        <li>Events are run by their organizers, not by Spott.</li>
        <li>Paid events are paid at the venue. Spott doesn&apos;t take payments.</li>
        <li>Your ticket is personal: anyone with its link can use or cancel it, so keep it private.</li>
      </ul>

      <h2>Hosting events</h2>
      <ul>
        <li>You&apos;re responsible for your event, its description and anything you promise attendees.</li>
        <li>Only list real events you&apos;re organizing, and respect national observances and local rules.</li>
        <li>If you cancel, attendees are told by email. Events with registrations can be cancelled but not deleted.</li>
        <li>Use attendee details only to run your event, unless they&apos;ve agreed to hear more from you.</li>
      </ul>

      <h2>Acceptable use</h2>
      <p>
        Don&apos;t use Spott for anything unlawful, misleading or harmful, and
        don&apos;t try to get around its limits. We may remove events or
        accounts that break these terms.
      </p>

      <h2>Changes</h2>
      <p>We may update these terms; the date above shows when they last changed.</p>
    </LegalPage>
  );
}
