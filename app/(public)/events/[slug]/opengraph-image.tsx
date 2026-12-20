import { ImageResponse } from "next/og";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { formatEventDate, formatLocation, formatPrice } from "@/lib/format";

export const alt = "Event on Spott";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The preview card shown when an event link is shared
export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await fetchQuery(api.events.getEventBySlug, { slug });

  const title = event?.title ?? "Event not found";
  const when = event
    ? formatEventDate(event.startDate, "EEEE d MMMM yyyy · h:mm a", event.timezone)
    : "";
  const where = event ? formatLocation(event) : "";
  const price = event
    ? event.ticketType === "free"
      ? "Free"
      : formatPrice(event.ticketPrice ?? 0, event.currency)
    : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: event?.themeColor ?? "#1e3a8a",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 36, fontWeight: 700, opacity: 0.9 }}>spott*</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: title.length > 50 ? 60 : 76, fontWeight: 800, lineHeight: 1.05 }}>
            {title}
          </div>
          {event && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 34, opacity: 0.9 }}>
              <div>{when}</div>
              <div>{`${where} · ${price}`}</div>
            </div>
          )}
        </div>
      </div>
    ),
    size
  );
}
