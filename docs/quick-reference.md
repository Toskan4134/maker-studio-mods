# Quick Reference

One-page cheat sheet for the most common mod API calls.

## Entry point

```js
export function activate(ctx) {
  // Your mod starts here. ctx = mod context (ModContext)
}

export function deactivate() {
  // Optional cleanup. Auto-disposed items don't need manual cleanup.
}
```

## Multi-file mod (optional)

```js
// utils.js — place alongside index.js in your mod folder
export function myHelper() { return 42; }

// index.js (entry, matches manifest "main")
import { myHelper } from './utils.js';  // relative specifier required

export function activate(ctx) {
  ctx.ui.showToast({ message: `Answer: ${myHelper()}`, level: "info" });
}
```

All `.js` files in the mod directory (including subdirectories) are discovered.
Only `./` and `../` relative imports are rewritten. CommonJS mods stay single-file.

## Show a toast

Toasts dismiss after 8 seconds by default. Error toasts stay visible until dismissed. Set `durationMs: 0` for a persistent toast or set a positive duration in milliseconds for any level. Use `showCopyButton: false` to hide the copy button. It is visible by default.

```js
ctx.ui.showToast({ message: "Done!", level: "info" });
const choice = await ctx.ui.showUnsavedChangesDialog(); // "save", "discard", or "cancel"
// level: "info" | "warn" | "error"

// Up to two buttons: secondaryAction renders left of action. Clicking either
// dismisses the toast, then runs onClick.
ctx.ui.showToast({
  message: "No shortcut assigned to this yet.",
  durationMs: 0, // sticky until the user picks a button
  action: { label: "Assign shortcut", onClick: () => ctx.ui.openKeyboardShortcuts("edit.save") },
  secondaryAction: { label: "Don't show again", onClick: () => { /* mute it */ } },
});
// openKeyboardShortcuts(actionId?) opens Help's Keyboard Shortcuts dialog; with an
// actionId it's pre-scrolled and already listening for a keypress on that row.
```

## Add a menu item

```js
ctx.menu.registerMenuItem({
  menu: "Mods",
  label: "My Action",
  icon: "database",          // optional: built-in icon name, SVG markup, or unicode glyph
  shortcut: "Ctrl+Shift+D",  // optional: registers a real, rebindable binding (NOT just a hint)
  handler: () => { /* do something */ },
  isEnabled: () => true,
});
// `shortcut` binds the key and fires `handler`; it's rebindable in the editor's
// Keyboard Shortcuts dialog ("Mods" section). Don't also call registerShortcut
// for the same key — that double-registers it.
```

## Listen to editor events

```js
ctx.bus.on("map.loaded", (e) => {
  console.log(e.mapId, e.width, e.height);
});

ctx.bus.on("map.tile.changed", (e) => {
  console.log(e.mapId, e.layer, e.x, e.y, e.oldId, e.newId);
});

ctx.bus.on("save.before", async (e) => {
  return { cancel: true, reason: "not ready" }; // cancel save
});
```

## Read and write tiles

```js
const tileId = ctx.map.readTile(mapId, layer, x, y);
ctx.map.writeTile(mapId, layer, x, y, newTileId, "paint");
```

Tile and brush `saturation` fields use the [stored saturation encoding](api-reference.md#editor).

## Read map info

```js
const info = ctx.map.info(mapId);
// { id, name, width, height, tilesetId, layerCount }

const layers = ctx.map.layers(mapId);
// [{ index, name, visible, opacity, kind }]
```

## Connect maps and import a reference

Mod API 1.0.4.

```js
await ctx.map.setNeighbor(mapId, { neighborMapId: 8, side: "east", offset: -2 });
const plan = await ctx.map.addReference(mapId, "Graphics/Plans/Town.png");
await ctx.map.updateReference(mapId, plan.id, { x: 32, opacity: 60 });
await ctx.map.updateReference(mapId, plan.id, { placement: "below" });
ctx.bus.on("map.references.changed", ({ mapId }) => refreshReferences(mapId));
```

## Read tileset data

```js
const blobUrl = await ctx.tileset.getImageBlobUrl(tilesetId);
const props = ctx.tileset.getTileProperties(tilesetId, tileId);
// { passage, priority, terrainTag }
```

## Add custom terrain tags / priorities

```js
// Appear (named) in the Tileset Editor's Terrain Tag / Priority dropdowns.
// Built-in ids: terrain tags 0-17, priorities 0-5 — use 18+ / 6+ for custom.
ctx.tileset.registerTerrainTag({ id: 18, name: "Lava" });
ctx.tileset.registerPriority({ id: 6, name: "Above 6", color: "#00e5ff" }); // color optional
// The chosen id is written verbatim to @terrain_tags / @priorities. No runtime
// dispatcher — read it in-game via $game_map.terrain_tag(x, y) and branch on it.

// Restyle the Tileset Editor's tile markers (every field optional, merged over
// the defaults; later mod wins per field; disposed on unload):
ctx.tileset.setGlyphStyle({
  priority: ["#ffcc00", "#ff8a3d", "#ff5c8a"], // levels 1..n, cycles past the end
  passageOpen: "#66ff66", passageBlocked: "#ff4444", passagePartial: "#ffcc00",
  bush: "#66ff66", counter: "#66aaff", terrain: "#ff66aa",
  neutral: "rgba(255,255,255,0.5)",            // priority 0 / flags off
  shadowColor: "rgba(0,0,0,0.9)", shadowBlur: 1 / 11, // blur = fraction of cell size, 0 = off
  strokeWidth: 1 / 14,                         // fraction of cell size
});
```

## Edit a shadow

```js
const cfg = ctx.shadow.getConfig(mapId, shadowId);   // null if missing
await ctx.shadow.setConfig(mapId, shadowId, { direction: 90, height: 1.2, tintColor: "#202040" });
// config: { direction 0..360, height 0..2, tintColor "#rrggbb", shadowOpacity 0..255,
//           offsetX/offsetY -10..10 tiles, threeDShadow, secondOffsetX/secondOffsetY }
// Rebuilds the image from its source tiles, one undo step. Out-of-range clamps, wrong types throw.
```

## Fog / panorama / custom layer groups

```js
// ctx.fog (above tiles) and ctx.panorama (beneath tiles) share one surface:
const { id } = ctx.panorama.create(mapId, "Sky");        // panorama default: opacity 255, parallax 0.5
ctx.panorama.setConfig(mapId, id, { graphicName: "Clouds", sx: 1, parallax: 0.5 });
ctx.fog.setOpacity(mapId, fogId, 128);
ctx.fog.info(mapId, fogId);   // { id, name, visible, opacity, config }
// config: { graphicName, hue, blendType, zoom, sx, sy, followPlayer, parallax? }
// parallax (0..1, world-anchored only): 1 = with the map, 0.5 = RMXP panorama, 0 = screen-locked

// Custom group with your own draw priority (< 0 beneath tiles, >= 0 above):
ctx.layerGroups.register(mapId, { key: "my-mod.glow", name: "Glow", priority: 500, folder: "Pictures" });
const layer = ctx.layerGroups.addLayer(mapId, "my-mod.glow", { config: { graphicName: "halo" } });
ctx.layerGroups.updateLayer(mapId, "my-mod.glow", layer.id, { opacity: 96 });
// Groups persist inside the map file — they render in-game even without the mod.
// key must not be "fog"/"panorama"; folder = single Graphics/ subfolder.
```

## Register a custom tool

```js
ctx.tools.registerTool({
  id: "my-mod.magic-wand",
  label: "Magic Wand",
  icon: "✦",
  onActivate() { /* tool selected */ },
  onDeactivate() { /* tool deselected */ },
  onPointerDown(ev) { /* ev: { mapId, tileX, tileY, layerIndex, buttons, shiftKey, ctrlKey, altKey } */ },
  onPointerMove(ev) { /* ... */ },
  onPointerUp(ev) { /* ... */ },
});
```

## Register a dockable panel

```js
ctx.ui.registerPanel({
  id: "my-mod.my-panel",
  title: "My Panel",
  defaultPosition: "right",
  defaultSize: { width: 640, height: 460 }, // first-open floating size, default 480×360
  render(host) {
    host.innerHTML = "<p>Hello from my mod!</p>";
    return () => { /* cleanup on panel close */ };
  },
});
// showInMenu: false hides the auto Mods-menu entry — set it if you register
// your own menu item that opens the same panel, or you'll get two of them.
```

## Match the editor's theme

```js
// Panels & custom dialogs render in the editor DOM — its theme CSS vars
// cascade in. Use var(--name) so your UI flips with light/dark automatically.
host.innerHTML = `<div style="
  background: var(--bg-primary); color: var(--text-primary);
  border: 1px solid var(--border); font-family: inherit; padding: 8px;">…</div>`;
// Common: --bg-primary/secondary/tertiary --bg-hover --border --input-bg
//         --text-primary/secondary/tertiary --accent --accent-hover --accent-text
//         --danger --warning --success
// Canvas overlays can't use CSS vars — branch on ctx.editor.theme() instead.
```

## Register a context menu item

```js
ctx.ui.registerContextMenuItem({
  context: "map-tile", // or "map-event", "tile-palette", "tile-palette-extra", "layer", "map-tree", "event-editor"
  label: "My Action",
  handler: (info) => { /* info: { mapId, tileX, tileY, tileId, layerIndex, ... } */ },
  isEnabled: (info) => true, // optional
  parentMenu: "Export Map…", // optional: nest inside existing submenu
});
```

## Register an overlay

```js
ctx.ui.registerOverlay({
  id: "my-mod.overlay",
  zOrder: 10, // higher = on top
  render(ctx, info) {
    // ctx: CanvasRenderingContext2D
    // info: { mapId, tileSize, zoom, viewportX, viewportY, canvasWidth, canvasHeight }
    const px = (tileX * info.tileSize - info.viewportX) * info.zoom;
    const py = (tileY * info.tileSize - info.viewportY) * info.zoom;
    ctx.fillStyle = "rgba(255,0,0,0.3)";
    ctx.fillRect(px, py, info.tileSize * info.zoom, info.tileSize * info.zoom);
  },
});
```

## Register a keyboard shortcut

```js
ctx.ui.registerShortcut("Ctrl+Shift+F", () => {
  // global shortcut (the previous behavior)
});

ctx.ui.showCustomDialog({
  title: "Dialog",
  render(body) {
    const shortcut = ctx.ui.registerShortcut("Ctrl+Shift+F", () => {
      // fires when the dialog body is in the event's composed path
    }, { scope: body, label: "Find assets" });
    return () => shortcut.dispose();
  },
});
```

The custom dialog focuses `body` on open unless `render` focuses a child first. The closest matching
scoped shortcut wins over broader or unscoped matches. Editable fields keep their own typing and
keyboard behavior. Without `{ scope }`, registration remains global as before.

## Popup in the window the user is using

```js
// Panels can be popped out into their own window; window/document are the main one.
const doc = ctx.ui.popupDocument?.(true) ?? document;
doc.body.appendChild(popover);
// Panel code: use el.ownerDocument.defaultView instead of window for global listeners.
```

## Translate your mod / add a language

```js
// Tier 1 — translate your own strings (keys = your English source strings)
ctx.i18n.addTranslations("es", { "Export finished": "Exportación completada" });
ctx.ui.showToast({ message: ctx.i18n.t("Export finished") });
// t() lookup: your mod dict → app dict → the source string. {name} vars substituted after.

// Tier 2 — register a whole app locale (appears in View → Language)
ctx.i18n.registerLocale({ code: "fr", name: "Français", dict: frenchDict });
// Reusing a built-in code (e.g. "es") patches that locale's app strings.

ctx.i18n.getLocale();                 // active locale code
ctx.i18n.locales();                   // [{ code, name }]
ctx.i18n.setLocale("fr");
ctx.i18n.onChanged((locale) => { /* re-render */ });   // = bus "locale.changed"
// Everything auto-disposes on unload; a mod-provided active locale is restored
// automatically when the mod re-registers (hot reload safe).
```

Translating the **whole editor**: [app-strings.json](./app-strings.json) lists every English
source string with empty values — fill it in and pass it as the `dict` above. Entries left `""`
stay English.

## View options

```js
const opts = ctx.editor.viewOptions();
// { showGrid, showCollision, showEvents, showEventCells, showDim, darkMode }
ctx.editor.setViewOptions({ showGrid: false }); // partial update
```

## Undo grouping

```js
ctx.map.beginUndoGroup("My Operation");
ctx.map.writeTile(mapId, layer, x1, y1, tileId);
ctx.map.writeTile(mapId, layer, x2, y2, tileId);
ctx.map.endUndoGroup(); // all writes become one undo step
```

## File operations

```js
// Read/write within your mod folder
const data = await ctx.fs.readModFile("config.json");
await ctx.fs.writeModFile("output.txt", "hello");

// Read/write within the game project
const rxdata = await ctx.fs.readProjectFile("Data/Map001.rxdata");
await ctx.fs.writeProjectFile("exports/map.txt", content);

// Bytes and deletes in the project (1.0.5+)
await ctx.fs.writeProjectFileBytes("Graphics/Custom/a.png", bytes); // projectMkdir first
await ctx.fs.removeProjectFile("Graphics/Custom/a.png");
await ctx.fs.removeProjectDir("Graphics/Custom", { recursive: true }); // not top-level folders
```

## Persistent storage

```js
await ctx.storage.set("myKey", { count: 42 });
const val = await ctx.storage.get("myKey", { count: 0 });
```

## OS text clipboard

```js
await ctx.clipboard.writeText("hello");
const text = await ctx.clipboard.readText();   // string | null
```

Not the tile clipboard — that's `ctx.map.getClipboard()` / `setClipboard()`.

## Cross-mod commands

```js
// Register a command other mods can call
ctx.commands.register("my-mod.do-thing", async (arg) => {
  return result;
});

// Call another mod's command
const result = await ctx.commands.execute("other-mod.do-thing", arg);
```

## Read / write an event's commands

```js
const ev = ctx.events.getFull(mapId, eventId);   // pages[].list is always present

// Replace page 1's commands (Show Text "Hello")
ev.pages[0].list = [ctx.events.createCommand(101, ["Hello"])];

// ...or append to what's there (drop the trailing code-0 terminator first)
const list = (ev.pages[0].list ?? []).filter((c) => c.code !== 0);
list.push(ctx.events.createCommand(101, ["One more line"]));
ev.pages[0].list = list;

const check = ctx.events.validateEvent(ev);      // { valid, errors: ["Unknown command code …"] }
if (check.valid) ctx.events.update(mapId, ev);   // undoable
// update() re-adds the code-0 terminator if missing — you don't have to.
// Omit a page's `list` entirely to leave that page's commands untouched.
// createCommand() returns indent: 0 — set `indent` yourself inside branches/loops.

// Maker Studio's Options flag: draw this page below every character.
ev.pages[0].always_on_bottom = true;             // always_on_top wins if both are set
```

## Register a custom event command

```js
ctx.events.registerCommand({
  id: "cameraScrollTo",
  name: "Camera Scroll To",
  page: "Camera",                 // your own picker tab (falls back to the mod id)
  pageDescription: "Camera moves.",
  fields: [
    { type: "coordinate", key: "target", label: "Target tile", showMapSelector: true },
    { type: "checkbox", key: "useSpeed", label: "Set speed" },
    { type: "number", key: "speed", label: "Speed", min: 1, default: 4, hidden: (p) => !p.useSpeed },
  ],
  // The form builds a plain Script command; this literal Ruby runs in-game.
  script: (p) => `pbCameraScrollTo(${p.target.x | 0}, ${p.target.y | 0}${p.useSpeed ? `, ${p.speed | 0}` : ""})`,
  // parse() recovers params so the command stays named + re-editable.
  parse: (t) => { const m = /^pbCameraScrollTo\((-?\d+), (-?\d+)(?:, (\d+))?\)$/.exec(t);
    return m ? { target: { mode: "direct", mapId: 0, x: +m[1], y: +m[2], varMapId: 1, varX: 1, varY: 1 }, useSpeed: m[3] != null, speed: +m[3] || 4 } : null; },
  // 2nd arg = where the command sits: {mapId, eventId, pageIndex, index, count, indent}.
  // index === 0 is first, index === count - 1 is last, indent > 0 means nested.
  summary: (p, ctx) => `(${p.target.x}, ${p.target.y}) #${ctx.index + 1}/${ctx.count}`,
});
// Omit `fields` for a freeform script command (params.script).
// Field types: number, text, select, checkbox, switch, variable,
//   coordinate (Transfer-Player Direct/Variables source), record (recordKind),
//   event, graphic (subfolder), audio (category). Any field: disabled/hidden(params, ctx).
// Appears on your own named puzzle-icon tab (from `page`) in the picker; stored
// as a code-355 Script command running the literal text — no runtime dispatcher.
```

## Call Tauri commands directly

```js
const invoke = window.__TAURI__.core.invoke;

// File I/O
const bytes = await invoke("read_binary_file", { path: "/path/to/file" });
await invoke("write_binary_file", { path: "/path/to/file", data: bytes });

// File management
const entries = await invoke("list_directory", { path: "/some/dir" });
const exists = await invoke("file_exists", { path: "/some/file" });
await invoke("copy_file", { src: "/a", dst: "/b" });

// Image
const [w, h] = await invoke("get_image_dimensions", { path: "/img.png" });

// Native file picker
const filePath = await invoke("plugin:dialog|open", {
  options: { title: "Pick a file", filters: [{ name: "Images", extensions: ["png", "jpg"] }] }
});

// Tileset management
const newId = await invoke("create_tileset", { gameRoot, name: "My Tileset", tilesetName: "my_tile" });
```

## Lifecycle hooks

```js
ctx.lifecycle.onMapLoad((mapId) => { /* map opened */ });
ctx.lifecycle.onSave((mapId) => { /* map saved */ });
ctx.lifecycle.onActivate(() => { /* after activate() returns */ });
ctx.lifecycle.onDeactivate(() => { /* mod unloading */ });
```

## Editor state

```js
const mapId = ctx.editor.activeMapId();
const layer = ctx.editor.activeLayerIndex();
const tool = ctx.editor.activeTool();
const root = ctx.editor.gameRoot();
const isLbds = (await ctx.editor.isLbdsProject?.()) ?? false; // Maker Studio v1.10.0+
const maps = ctx.editor.listOpenMaps();

ctx.editor.setTool("brush");
ctx.editor.setActiveLayer(0);
```

## Logging

```js
ctx.log.info("Something happened", { detail: "value" });
ctx.log.warn("Unexpected state");
ctx.log.error(err);
```

## Add UI to built-in editor screens

```js
// Anywhere: matches now AND every element mounted later
ctx.ui.decorate(".fc-popup .fc-actions", (el) => {
  const row = document.createElement("label");
  row.innerHTML = "<input type='checkbox'> Snow on this fog";
  el.before(row);
  return () => row.remove();
});

// Replace a read-only readout with an input
ctx.ui.decorate(".properties-panel .prop-value", (el) => {
  const input = document.createElement("input");
  input.value = el.textContent ?? "";
  el.replaceWith(input);
});

// Named slot — same idea, but with ids + setters in the payload
ctx.ui.registerSlot("event.command.form.101", (host, slot) => {
  const btn = document.createElement("button");
  btn.textContent = "Insert greeting";
  btn.onclick = () => slot.data().setParameter(0, "Hello there!");
  host.appendChild(btn);
});
```

Slots: `fog.config`, `tileset.editor.tile`, `event.command.form[.<code>]`,
`properties.panel`. `{ replace: true }` hides the built-in content.

## Teach the simulator a Script command

```js
ctx.simulator.registerScriptHandler("pbSetSwitch", (script, sim) => {
  const m = script.match(/pbSetSwitch\((\d+),\s*(\w+)\)/);
  if (!m) return null;                 // decline
  sim.setSwitch(Number(m[1]), m[2] === "true");
});

// Also handles move-route Scripts and Script conditional branches
// (return true/false there). Or claim a whole command code:
ctx.simulator.registerCommandHandler(201, (params, sim) => {
  sim.log(`transfer to map ${params[1]}`);
});
```

## Query installed mods / plugins (runtime)

```js
// Other mods (soft/optional deps, feature detection):
ctx.mods.list();                         // [{ id, name, version, enabled, status, source }]
ctx.mods.isInstalled("com.author.x");    // present in any status
ctx.mods.isActive("com.author.x");       // present AND running
ctx.mods.get("com.author.x");            // InstalledModInfo | null

// Essentials plugins (from <gameRoot>/Plugins/), full meta.txt:
ctx.plugins.available();                 // false on v16/BES (no Plugins/ dir)
ctx.plugins.list();                      // [{ name, version, essentials, link, credits,
                                         //    requires, exact, optional, conflicts }]
ctx.plugins.isInstalled("Following Pokemon EX");
ctx.plugins.get("Following Pokemon EX"); // InstalledPluginInfo | null
await ctx.plugins.refresh();             // 1.0.5+: after installing/removing a plugin
```

For *hard* dependencies that should block your mod from loading, use the
manifest `requires` array below instead.

## Dependencies (manifest `requires`)

```jsonc
// In manifest.json — one unified array for mod + plugin dependencies.
// Each entry is discriminated by "type". Plugins load from <gameRoot>/Plugins/.
{
  "requires": [
    // -- other mods (topo-sorted; missing id blocks this mod) --
    { "type": "mod", "id": "com.author.coremod" },          // must be installed
    { "type": "mod", "id": "com.author.utils",
      "version": "^1.2.0" },                                 // range recorded, not enforced in v1

    // -- Essentials plugins --
    { "type": "plugin", "name": "My Plugin" },               // block if missing, ignore version
    { "type": "plugin", "name": "Other Plugin",
      "url": "https://example.com/plugin" },                 // link shown in warnings
    { "type": "plugin", "name": "Strict Plugin",
      "enforcement": "pluginAndVersion",
      "version": "1.2.0" },                                  // block if missing OR < 1.2.0
    { "type": "plugin", "name": "Exact Plugin",
      "enforcement": "pluginAndVersion",
      "versionCheck": "exact",
      "version": "2.0.0" },                                  // block unless exactly 2.0.0
    { "type": "plugin", "name": "Optional Plugin",
      "enforcement": "none",
      "url": "https://example.com/opt" }                     // never block, only warn
  ]
}
// plugin enforcement: "plugin" (default) | "pluginAndVersion" | "none"
// plugin versionCheck: "greaterOrEqual" (default) | "exact" | "compatible"
// "compatible" = same major, installed minor.patch >= required
// "pluginAndVersion" without version → ManifestError
// v21+ projects: enforcement controls blocking (see above).
// v16 projects (no Plugins/ folder): console warning, mod loads anyway.
```

## Themes

```js
const url = await ctx.theme.assetUrl("bg.png");        // mod file → data: URI
ctx.theme.register({ id, name, base: "dark", vars, css, canvas: { image: url } });
ctx.theme.apply(id);                                   // null = built-in dark/light
ctx.theme.current();                                   // active id or null

// Event command list colours: a whole family, or one command code.
ctx.theme.register({ id, name, base: "light", vars: {
  "--ec-conditional": "#0000ff",   // every branch/loop command
  "--ec-code-123": "#ff0000",      // just Control Self Switch
} });
ctx.theme.list();                                      // every registered theme
```

```js
// Both variants: one theme, two looks, follows the Dark Mode toggle.
ctx.theme.register({ id, name, base: "dark", dark: { vars: darkVars }, light: { vars: lightVars } });
// Only one: that scheme is forced and the toggle is locked.
ctx.theme.register({ id, name, base: "dark", dark: { vars: darkVars } });
```

Scoped to `:root[data-ms-theme="<id>"]` (and `[data-theme="dark|light"]` for a variant); pick it in
**View → Theme**. Style regions with
`data-ms-part="menubar|toolbar|statusbar|panel-header|dialog|canvas"`.

## Run the game

`await ctx.editor.runGame({ entrypoint: "Game2.exe" })` launches a project-relative executable. Requires Mod API 1.0.4.
