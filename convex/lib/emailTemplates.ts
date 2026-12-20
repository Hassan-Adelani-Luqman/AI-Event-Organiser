import type { Doc } from "../_generated/dataModel";
import { getCity, getDistrict } from "./locations";

export type RenderedEmail = { subject: string; html: string; text: string };

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** "Saturday, 27 March 2027, 6:00 PM – 9:00 PM" in the event's time zone. */
export function describeWhen(event: Doc<"events">) {
  const day = new Intl.DateTimeFormat("en-GB", {
    timeZone: event.timezone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: event.timezone,
    hour: "numeric",
    minute: "2-digit",
  });
  return `${day.format(event.startDate)}, ${time.format(event.startDate)} – ${time.format(event.endDate)}`;
}

/** Where the event is, in words (online events point to the ticket page). */
export function describeWhere(event: Doc<"events">) {
  if (event.locationType === "online") {
    return "Online (the link to join is on your ticket page)";
  }
  const city = event.citySlug ? getCity(event.citySlug)?.name : undefined;
  const district = event.district ? getDistrict(event.district)?.name : undefined;
  const place = [district !== city ? district : undefined, city]
    .filter(Boolean)
    .join(", ");
  return [event.address, place].filter(Boolean).join(" · ") || "See the event page";
}

function layout(heading: string, paragraphs: string[], button?: { label: string; url: string }) {
  const body = paragraphs
    .map((p) => `<p style="margin:0 0 16px;line-height:1.5">${p}</p>`)
    .join("");
  const cta = button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(button.url)}" style="background:#7c3aed;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">${escapeHtml(button.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#18181b"><div style="max-width:560px;margin:0 auto;padding:32px 24px;background:#fff"><p style="margin:0 0 24px;font-weight:700;color:#7c3aed">spott*</p><h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(heading)}</h1>${body}${cta}<p style="margin:32px 0 0;font-size:12px;color:#71717a">You're getting this email because you registered for an event on Spott.</p></div></body></html>`;
}

function details(event: Doc<"events">) {
  return [
    `<strong>When:</strong> ${escapeHtml(describeWhen(event))}`,
    `<strong>Where:</strong> ${escapeHtml(describeWhere(event))}`,
  ];
}

function detailsText(event: Doc<"events">) {
  return `When: ${describeWhen(event)}\nWhere: ${describeWhere(event)}`;
}

type TicketArgs = { event: Doc<"events">; attendeeName: string; ticketUrl: string };

export function ticketEmail({ event, attendeeName, ticketUrl }: TicketArgs): RenderedEmail {
  return {
    subject: `Your ticket: ${event.title}`,
    html: layout(
      `You're going to ${event.title}`,
      [
        `Hi ${escapeHtml(attendeeName)}, you're registered.`,
        ...details(event),
        "Show the QR code at the door: it's attached to this email and on your ticket page. The calendar invite is attached too.",
      ],
      { label: "View your ticket", url: ticketUrl }
    ),
    text: `Hi ${attendeeName}, you're registered for ${event.title}.\n\n${detailsText(event)}\n\nYour ticket (show the QR code at the door): ${ticketUrl}\n`,
  };
}

export function reminderEmail({ event, attendeeName, ticketUrl }: TicketArgs): RenderedEmail {
  return {
    subject: `Tomorrow: ${event.title}`,
    html: layout(
      `${event.title} is coming up`,
      [`Hi ${escapeHtml(attendeeName)}, a reminder that it starts soon.`, ...details(event)],
      { label: "View your ticket", url: ticketUrl }
    ),
    text: `Hi ${attendeeName}, a reminder that ${event.title} starts soon.\n\n${detailsText(event)}\n\nYour ticket: ${ticketUrl}\n`,
  };
}

export function eventUpdatedEmail({ event, attendeeName, ticketUrl }: TicketArgs): RenderedEmail {
  return {
    subject: `Updated: ${event.title}`,
    html: layout(
      `${event.title} has changed`,
      [
        `Hi ${escapeHtml(attendeeName)}, the organizer changed the time or place. Here are the latest details:`,
        ...details(event),
        "Your ticket still works.",
      ],
      { label: "View your ticket", url: ticketUrl }
    ),
    text: `Hi ${attendeeName}, the organizer changed the time or place of ${event.title}.\n\n${detailsText(event)}\n\nYour ticket still works: ${ticketUrl}\n`,
  };
}

export function eventCancelledEmail({
  event,
  attendeeName,
}: Omit<TicketArgs, "ticketUrl">): RenderedEmail {
  return {
    subject: `Cancelled: ${event.title}`,
    html: layout(`${event.title} has been cancelled`, [
      `Hi ${escapeHtml(attendeeName)}, sorry: the organizer has cancelled this event, so your ticket is no longer valid.`,
      `<strong>It was planned for:</strong> ${escapeHtml(describeWhen(event))}`,
      event.ticketType === "paid"
        ? "Tickets for this event were paid at the door, so you haven't been charged."
        : "",
    ].filter(Boolean)),
    text: `Hi ${attendeeName}, the organizer has cancelled ${event.title} (planned for ${describeWhen(event)}). Your ticket is no longer valid.\n`,
  };
}

export function ticketLinksEmail(
  tickets: { title: string; when: string; url: string }[]
): RenderedEmail {
  const items = tickets
    .map(
      (t) =>
        `<a href="${escapeHtml(t.url)}" style="color:#7c3aed;font-weight:600">${escapeHtml(t.title)}</a><br><span style="color:#71717a">${escapeHtml(t.when)}</span>`
    );
  return {
    subject: "Your Spott tickets",
    html: layout("Your tickets", [
      "Here are the upcoming events registered with this email address:",
      ...items,
    ]),
    text: `Your upcoming Spott tickets:\n\n${tickets
      .map((t) => `${t.title} (${t.when}): ${t.url}`)
      .join("\n")}\n`,
  };
}
