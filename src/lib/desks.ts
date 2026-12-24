// The six desks: their order in the icon row, their names in the address, and how one is chosen.
export const DESKS = [
  {
    id: "weather",
    name: "Weather desk",
    about:
      "A window that obeys a desk of dials: time, wind, the moon, and what falls from the sky. A cat lies on the desk.",
  },
  {
    id: "patch",
    name: "Patch bench",
    about:
      "A workbench with four signals on cables, which plug into a moon, a duck, a cat, a fern or a lamp and make it move.",
  },
  {
    id: "gears",
    name: "Scratching engine",
    about: "A wall of gears and a crank. All it does is work a wooden arm that scratches a cat.",
  },
  {
    id: "toast",
    name: "Toast control",
    about: "A cat presses a red button and, outside the window, a toaster launches toast at the moon.",
  },
  {
    id: "pals",
    name: "Panel pals",
    about: "A shelf of machines with gauges for eyes and a dial for a nose. Turning a nose changes the mood.",
  },
  {
    id: "scenery",
    name: "Paper view",
    about:
      "A cat in a cap steers past a window that is really a paper scroll, with a sun on a string and a cloud on a stick.",
  },
] as const;

export type DeskId = (typeof DESKS)[number]["id"];

/** A desk by name or by its place in the row (1 to 6), or null if the value means nothing. */
export function deskFrom(value: string | null | undefined): DeskId | null {
  const v = (value ?? "").trim().toLowerCase();
  const byName = DESKS.find((d) => d.id === v);
  if (byName) return byName.id;
  return /^[1-6]$/.test(v) ? DESKS[Number(v) - 1].id : null;
}

/** ?desk=toast wins, then #toast, and anything else gets a random desk. */
export function pickDesk(search: string, hash: string, random: () => number = Math.random): DeskId {
  return (
    deskFrom(new URLSearchParams(search).get("desk")) ??
    deskFrom(hash.replace(/^#/, "")) ??
    DESKS[Math.min(DESKS.length - 1, Math.floor(random() * DESKS.length))].id
  );
}
