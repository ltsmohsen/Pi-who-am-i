# pi-who-am-i

Never prompt the wrong [pi](https://pi.dev) agent again.

Running several pi agents side by side makes it easy to type a prompt into the wrong window. `pi-who-am-i` gives every agent a loud, unmistakable identity:

- **A fixed 3-line banner** pinned to the top of the terminal. It stays put while the conversation scrolls, and the agent name sits on the middle line.
- **A name and a color per agent.** The color is derived from the name, so the same agent always looks the same.
- **A random name at startup**, such as `Cobalt Fox`, `Neon Valkyrie` or `Rusty Orbit`.
- **ASCII decoration** on both sides of the name: butterflies, faces, guns, waves, or a freshly generated glyph pattern.
- **A terminal/tab title** (`π Cobalt Fox`) so the agent is identifiable in your taskbar, tab bar or window switcher.
- **A subtle background tint** in the agent's color, so the whole window looks slightly different.

```
 ████████████████████████████████████████████████████████████
 ██     一═デ︻  COBALT FOX  ︻デ═一                          ██
 ████████████████████████████████████████████████████████████
```

## Install

```bash
pi install npm:pi-who-am-i
```

Or straight from GitHub:

```bash
pi install git:github.com/<your-username>/pi-who-am-i
```

Start pi as usual. The banner appears automatically.

## Usage

| What                        | How                               |
| --------------------------- | --------------------------------- |
| Get a new random name       | `/agent`                          |
| Set a specific name         | `/agent api-refactor`             |
| Set the name when launching | `PI_AGENT_NAME="api-refactor" pi` |

Name priority at startup:

1. `PI_AGENT_NAME` environment variable, if set.
2. The name already saved in the session (so resuming a session keeps its identity).
3. A new random name.

The name is stored in the session file as a custom entry. It is not sent to the model.

## How it works

- The banner is drawn with pi's TUI **overlay** feature, anchored to the top of the terminal. Normal pi headers are part of the scrolling content, which is why they disappear as the chat grows. An overlay is composited on top of the screen instead.
- The overlay releases keyboard focus immediately so typing still goes to the editor.
- If the overlay can't be created, the extension falls back to a 3-line widget above the editor.
- The title is set through pi's UI API. The background tint is set with the OSC 11 escape sequence and reset with OSC 111 when pi exits.
- Color comes from a hash of the agent name. Decoration comes from the same hash, so a given name always gets the same look.

## Things to know

- **The overlay covers the top 3 rows** of your terminal. The first 3 visible lines of pi's output sit underneath it.
- **The background tint** relies on terminal support for OSC 11 (modern terminals such as kitty, WezTerm, foot and iTerm2 generally support it). It may not apply inside tmux or screen without passthrough enabled. The banner and title work regardless.
- **Same folder, several agents?** Names are random, so each agent still gets its own identity. Use `/agent <name>` or `PI_AGENT_NAME` when you want meaningful names.
- Some decorations use combining characters (the butterfly) or wide characters (the gun). Terminals and fonts differ in how they measure these, so the banner may look one cell off in some setups.
- The extension only runs in the interactive TUI. It does nothing in non-interactive modes.

## Troubleshooting

**Nothing shows up.** Run it directly to see load errors:

```bash
pi -e path/to/pi-who-am-i
```

Then run `/reload` or restart pi. If you previously copied `agent-id.ts` into `~/.pi/agent/extensions/`, remove it so two copies don't load.

**I can't type.** The overlay may be holding focus on your pi version. Please open an issue with your pi version.

**The background color didn't reset.** Your terminal may not support OSC 111. Reset it from your terminal's settings, or open a new window.

## Uninstall

```bash
pi remove npm:pi-who-am-i
```

## Contributing

Issues and pull requests are welcome. Ideas: more decoration presets, configurable color palette, an option to disable the tint, and a configurable banner height.

## License

[MIT](./LICENSE)
