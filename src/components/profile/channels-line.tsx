// "I post as KnowAi, trading_kar, … and Digital Mayank." The names are in /content; none of them links anywhere yet.
import { channels } from "@content/creator";
import { channelsSentence } from "@/lib/sentences";

export function ChannelsLine() {
  const names = channels.map((c) => c.name);
  const sentence = channelsSentence(names);
  // Wrap each name in <b> without touching the words around it.
  const parts: (string | { name: string })[] = [];
  let rest = sentence;
  for (const name of names) {
    const at = rest.indexOf(name);
    if (at < 0) continue;
    if (at > 0) parts.push(rest.slice(0, at));
    parts.push({ name });
    rest = rest.slice(at + name.length);
  }
  if (rest) parts.push(rest);
  return (
    <p className="channels">
      {parts.map((p, i) =>
        typeof p === "string" ? p : <b key={i}>{p.name}</b>,
      )}
    </p>
  );
}
