# sparkctl — Spark Config Helper

A developer tool for managing Apache Spark CLI configurations. Built for engineers who frequently run `spark-sql` / `spark-shell` with many `--conf` / `-c` flags and need to quickly toggle individual configs without making mistakes.

## Stack

- **Vite** + **React 18** (JSX, no TypeScript)
- Single CSS file (`src/index.css`) with CSS variables — no CSS framework
- `localStorage` for persistence (key: `sparkctl_v1`)
- Deployed to GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`)
- Live at: https://dharanad.github.io/sparkctl/

## Running locally

```bash
npm install
npm run dev      # http://localhost:5173/sparkctl/
npm run build    # output → dist/
```

## Project structure

```
src/
├── main.jsx                   # React root mount
├── App.jsx                    # All state + profile management; resize hook
├── index.css                  # Single global CSS file (dark GitHub theme)
├── data.js                    # DEFAULT_CONFIGS, CATEGORY_COLORS, CATEGORIES, ID counter
├── utils.js                   # Pure functions: command gen, parser, type detection, storage
└── components/
    ├── Header.jsx             # Logo, command-type select, profile switcher
    ├── Toolbar.jsx            # Search, Enable All, Disable All, Import, Add Config
    ├── ConfigPanel.jsx        # CategorySection + ConfigRow + Toggle + CatBadge
    ├── ValueInput.jsx         # Type-aware value widget (bool / enum / string)
    ├── CommandPanel.jsx       # Syntax-highlighted command output + copy button
    ├── AddConfigForm.jsx      # Inline add form with auto type/category detection
    └── Modals.jsx             # ImportModal + ProfileModal
```

## Key concepts

### Config data model
```js
{ id: number, key: string, value: string, category: string, enabled: boolean }
```
All values are strings — Spark CLI only accepts strings. Type is derived at render time, never stored.

### Value types (`src/utils.js`)
- **`getValueType(key, value)`** — for existing rows: checks `ENUM_OPTIONS` map, then sniffs `"true"` / `"false"`
- **`inferTypeFromKey(key)`** — for the add form (empty value): checks `ENUM_OPTIONS`, then `/\.enabled$|Enabled/` pattern
- **`ENUM_OPTIONS`** — explicit map of keys with known enum values (log level, timestamp type, auth type). Add entries here to extend.
- `ValueInput` component renders: bool → segmented `[true][false]` buttons; enum → `<select>`; string → `<input>`

### Command generation (`src/utils.js`)
- `quoteValue(v)` — only quotes values containing whitespace; prefers single quotes, falls back to double
- `generateCommand(commandType, configs)` — plain text for clipboard
- `tokenizeCommand(commandType, configs)` — token stream for syntax highlighting in CommandPanel

### Import parser (`src/utils.js → parseCommand`)
Handles multi-line commands (backslash continuations), `-c key=value`, `--conf key=value`, single/double quoted values.

### Profiles
Stored in `localStorage` as `{ profiles: { [name]: { commandType, configs[] } }, activeProfile, collapsed }`. Profile operations live in `App.jsx`. Cloning deep-copies via `JSON.parse(JSON.stringify(...))`.

### Resizable command panel
Custom `useResize(initialWidth)` hook in `App.jsx` — uses `mousedown` on `.resizer` div, tracks delta from drag start, clamps between 280–780px.

### CSS conventions
- Dark GitHub palette via CSS variables (see `:root` in `index.css`)
- All config row inputs (`config-key`, `config-value`, `bool-seg`, `config-value-select`) share the same height: `font-size: 12.5px; line-height: 1.2; padding: 2px 5px`
- **Important**: `.config-value-select` must remain after the global `select` rule in `index.css` — it overrides `background/border/padding` to make enum dropdowns blend in like text inputs

## Default configs

Pre-populated in `src/data.js` covering: Core (Gluten plugin, shuffle manager), Memory (off-heap), Gluten UI, Gluten DP flags, SQL/CBO, Hive metastore, GCS/Hadoop auth, JVM (extraClassPath, extraJavaOptions with module opens), Debug (JDWP agent on port 6050).

The two `spark.driver.extraJavaOptions` entries (JVM module opens + JDWP debug agent) are intentionally separate — in Spark CLI the last `-c` for a key wins, so having them separate lets the user choose which to enable.

## Extending

- **New enum config**: add an entry to `ENUM_OPTIONS` in `src/utils.js`
- **New category**: add to `CATEGORY_COLORS` in `src/data.js` (order determines display order)
- **New default config**: add a `mk(...)` call in `DEFAULT_CONFIGS` in `src/data.js`
