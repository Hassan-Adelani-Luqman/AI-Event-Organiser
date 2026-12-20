import { useSyncExternalStore } from "react";

// Remembers, in this browser, the ticket link of events a guest registered
// for, so the event page can say "You're registered" without an account.
const key = (eventId: string) => `spott:guest-ticket:${eventId}`;
const CHANGE_EVENT = "spott:guest-tickets";

export function rememberGuestTicket(eventId: string, ticketToken: string) {
  localStorage.setItem(key(eventId), ticketToken);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** The remembered ticket link for an event, if any (null on the server). */
export function useGuestTicket(eventId: string | undefined) {
  return useSyncExternalStore(
    subscribe,
    () => (eventId ? localStorage.getItem(key(eventId)) : null),
    () => null
  );
}
