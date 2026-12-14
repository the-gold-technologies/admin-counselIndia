/**
 * Event date / time text ↔ date & time pickers.
 *
 * The website shows an event's date and time as text ("August 11th - 13th, 2024",
 * "8:00 PM to 9:30 PM"). The admin form uses pickers and writes that text from them; for an
 * existing event it reads the saved text back into the pickers where it can.
 */

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function ordinal(n: number): string {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  return `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"}`;
}

/** "2024-08-11" → [2024, 7, 11] (month 0-based), or null. */
function parts(iso: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return m ? [Number(m[1]), Number(m[2]) - 1, Number(m[3])] : null;
}

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** Start (and optional end) date → "August 11th, 2024" / "August 11th - 13th, 2024" / ... */
export function formatEventDate(start: string, end?: string): string {
  const s = parts(start);
  if (!s) return "";
  const e = end ? parts(end) : null;
  const [sy, sm, sd] = s;
  if (!e || iso(...e) <= iso(...s)) return `${MONTHS[sm]} ${ordinal(sd)}, ${sy}`;
  const [ey, em, ed] = e;
  if (sy !== ey) return `${MONTHS[sm]} ${ordinal(sd)}, ${sy} - ${MONTHS[em]} ${ordinal(ed)}, ${ey}`;
  if (sm !== em) return `${MONTHS[sm]} ${ordinal(sd)} - ${MONTHS[em]} ${ordinal(ed)}, ${sy}`;
  return `${MONTHS[sm]} ${ordinal(sd)} - ${ordinal(ed)}, ${sy}`;
}

/** Best-effort reading of saved date text into picker values. Empty strings when unsure. */
export function parseEventDate(text: string): { start: string; end: string } {
  const none = { start: "", end: "" };
  if (!text) return none;
  const monthRe = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?/gi;
  const months: { idx: number; at: number }[] = [];
  for (const m of text.matchAll(monthRe)) {
    const idx = MONTHS.findIndex((name) => name.slice(0, 3).toLowerCase() === m[1].toLowerCase());
    months.push({ idx, at: m.index ?? 0 });
  }
  const yearMatch = /\b(20\d{2})\b/.exec(text) || /\b(\d{2})\s*$/.exec(text.trim());
  if (!months.length || !yearMatch) return none;
  const year = yearMatch[1].length === 2 ? 2000 + Number(yearMatch[1]) : Number(yearMatch[1]);

  // Day numbers: 1-31, not part of the year
  const days: { day: number; at: number }[] = [];
  for (const m of text.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\b/gi)) {
    const at = m.index ?? 0;
    if (
      yearMatch.index !== undefined &&
      at >= yearMatch.index &&
      at < yearMatch.index + yearMatch[0].length
    )
      continue;
    const day = Number(m[1]);
    if (day >= 1 && day <= 31) days.push({ day, at });
  }
  if (!days.length) return none;

  const monthFor = (at: number) => {
    // the month written closest before this day, else the first month after it
    const before = months.filter((m) => m.at <= at).pop();
    return (before || months[0]).idx;
  };
  const first = days[0];
  const last = days[days.length - 1];
  const valid = (y: number, m: number, d: number) => {
    const dt = new Date(Date.UTC(y, m, d));
    return dt.getUTCMonth() === m && dt.getUTCDate() === d;
  };
  const sm = monthFor(first.at);
  const em = months.length > 1 ? monthFor(last.at) : sm;
  if (!valid(year, sm, first.day)) return none;
  const start = iso(year, sm, first.day);
  const end = last !== first && valid(year, em, last.day) ? iso(year, em, last.day) : "";
  return { start, end: end > start ? end : "" };
}

/** "20:00" → "8:00 PM" */
function to12h(hhmm: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm || "");
  if (!m) return "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/** Start / end time pickers → "8:00 PM to 9:30 PM" */
export function formatEventTime(start: string, end: string): string {
  const s = to12h(start);
  const e = to12h(end);
  return s && e ? `${s} to ${e}` : s || "";
}

/** "8:30 P.M. to 10:00 P.M." / "7pm to 9:30pm" / "11 AM - 2 PM" → ["20:30", "22:00"] */
export function parseEventTime(text: string): { start: string; end: string } {
  const found: string[] = [];
  for (const m of (text || "").matchAll(/(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m\.?/gi)) {
    let h = Number(m[1]);
    const min = Number(m[2] || 0);
    if (h < 1 || h > 12 || min > 59) continue;
    const pm = m[3].toLowerCase() === "p";
    if (pm && h !== 12) h += 12;
    if (!pm && h === 12) h = 0;
    found.push(`${pad(h)}:${pad(min)}`);
  }
  return { start: found[0] || "", end: found[1] || "" };
}
