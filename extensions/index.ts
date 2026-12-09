import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";

const ADJ = [
  "Cobalt",
  "Neon",
  "Rusty",
  "Crimson",
  "Velvet",
  "Quantum",
  "Amber",
  "Frozen",
  "Electric",
  "Hollow",
  "Lunar",
  "Savage",
  "Silent",
  "Turbo",
  "Violet",
  "Wicked",
  "Mellow",
  "Atomic",
];
const NOUN = [
  "Fox",
  "Valkyrie",
  "Orbit",
  "Falcon",
  "Cactus",
  "Kraken",
  "Comet",
  "Badger",
  "Phantom",
  "Otter",
  "Reactor",
  "Nomad",
  "Pixel",
  "Lynx",
  "Voyager",
  "Wolf",
  "Mantis",
  "Tundra",
];

const pick = <T>(a: T[], r = Math.random()) => a[Math.floor(r * a.length)];
const randomName = () => `${pick(ADJ)} ${pick(NOUN)}`;

// [left, right] decorations
const DECOR: [string, string][] = [
  ["Ƹ̵̡Ӝ̵̨̄Ʒ", "Ƹ̵̡Ӝ̵̨̄Ʒ"], // butterfly
  ["@_'-'", "@_'-'"], // face
  ["一═デ︻", "︻デ═一"], // gun
  ["≋≋≋", "≋≋≋"],
  ["★彡", "彡★"],
  ["▁▂▃▄▅▆▇", "▇▆▅▄▃▂▁"],
  ["◤◢◤◢", "◢◤◢◤"],
  ["~(˘▾˘)~", "~(˘▾˘)~"],
];
const GLYPHS = [
  ".",
  ":",
  "·",
  "•",
  "°",
  "*",
  "+",
  "~",
  "=",
  "-",
  "<",
  ">",
  "░",
  "▒",
  "▓",
  "◆",
  "◇",
];

function hash(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// stable decoration for a name: a preset or a generated pattern
function decorFor(name: string): [string, string] {
  const r = rng(hash(name));
  const i = Math.floor(r() * (DECOR.length + 3));
  if (i < DECOR.length) return DECOR[i];
  const left = Array.from({ length: 4 + Math.floor(r() * 3) }, () =>
    pick(GLYPHS, r()),
  ).join("");
  return [left, [...left].reverse().join("")];
}

function hsl(h: number, s: number, l: number): [number, number, number] {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [
    Math.round(f(0) * 255),
    Math.round(f(8) * 255),
    Math.round(f(4) * 255),
  ];
}
const hex = (c: number[]) =>
  "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");

export default function (pi: ExtensionAPI) {
  let name = process.env.PI_AGENT_NAME || "";
  let overlay: any = null;
  let tuiRef: any = null;

  // 3-line banner, name on the middle line
  const banner = {
    render(width: number): string[] {
      const [r, g, b] = hsl(hash(name) % 360, 0.75, 0.62);
      const paint = (s: string) =>
        `\x1b[1;38;2;20;20;20;48;2;${r};${g};${b}m${s}\x1b[0m`;
      const [l, rt] = decorFor(name);
      const label = truncateToWidth(
        `${l}  ${name.toUpperCase()}  ${rt}`,
        width,
      );
      const pad = Math.max(0, width - visibleWidth(label));
      const left = " ".repeat(Math.floor(pad / 2));
      const right = " ".repeat(pad - left.length);
      const blank = " ".repeat(width);
      return [paint(blank), paint(left + label + right), paint(blank)];
    },
    invalidate() {},
  };

  function decorate(ctx: any) {
    const h = hash(name) % 360;
    ctx.ui.setTitle(`π ${name}`);
    process.stdout.write(`\x1b]11;${hex(hsl(h, 0.35, 0.09))}\x07`); // background tint
    tuiRef?.requestRender?.();
  }

  function mount(ctx: any) {
    overlay?.hide?.();
    overlay = null;
    try {
      // not awaited: the promise only resolves when the overlay closes
      void ctx.ui
        .custom(
          (tui: any) => {
            tuiRef = tui;
            return banner;
          },
          {
            overlay: true,
            overlayOptions: { anchor: "top-center", width: "100%", margin: 0 },
            onHandle: (handle: any) => {
              overlay = handle;
              handle.unfocus?.(); // keep typing in the editor
            },
          },
        )
        .catch(() => fallback(ctx));
    } catch {
      fallback(ctx);
    }
  }

  // plain widget above the editor, if the overlay doesn't work
  function fallback(ctx: any) {
    ctx.ui.setWidget("agent-id", () => banner, { placement: "aboveEditor" });
  }

  function save(name_: string) {
    name = name_;
    pi.appendEntry("agent-id", { name });
  }

  pi.on("session_start", async (_event, ctx: any) => {
    if (!name) {
      for (const e of ctx.sessionManager.getEntries() as any[]) {
        if (e.type === "custom" && e.customType === "agent-id" && e.data?.name)
          name = e.data.name;
      }
    }
    if (!name) save(randomName());
    if (ctx.mode !== "tui") return;
    mount(ctx);
    decorate(ctx);
  });

  pi.on("session_shutdown", async () => {
    overlay?.hide?.();
    process.stdout.write("\x1b]111\x07"); // restore default background
  });

  // /agent           -> new random name
  // /agent <name>    -> set a name
  pi.registerCommand("agent", {
    description: "Rename this agent: /agent <name> (no name = random)",
    handler: async (args: string, ctx: any) => {
      save(args.trim() || randomName());
      decorate(ctx);
    },
  });
}
