// The Journey ticket's server frame: it reads the station names and the next item from /content and hands the island
// plain strings. The island does the punching (see islands/journey-ticket.tsx).
import { copy } from "@content/site";
import { nextStation } from "@/lib/content";
import { JourneyTicket as Ticket } from "@/components/islands/journey-ticket";
import { STOPS } from "@/lib/ticket";

export function JourneyTicket() {
  const next = nextStation();
  return (
    <Ticket
      route={copy.upline.map((s) => s.en)}
      next={
        next ? { title: next.title, disclaimer: next.disclaimer ?? null } : null
      }
      caption={copy.ticket.next}
      total={STOPS.length}
    />
  );
}
