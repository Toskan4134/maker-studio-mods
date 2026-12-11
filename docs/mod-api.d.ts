/**
 * Mod API — Stable Contract (v1).
 *
 * This is a published mirror of the editor's internal `src/mod-api/types.ts`
 * file, distributed here so mod authors can:
 *   - Browse the full API surface without owning the editor source.
 *   - Drop this `.d.ts` into their own TypeScript project for autocomplete
 *     and type-checking against `ctx` in their `activate(ctx)` function.
 *
 * Stability rules (paraphrased — see api-changelog.md for version history):
 *   - Adding a new method, event, field, or optional property = PATCH or MINOR
 *     (additive, safe) — but it still gets its own version number.
 *   - Adding a new required field, removing a field, changing a type = MAJOR.
 *
 * `manifest.json#apiVersion` declares the MINIMUM API your mod needs: the
 * version that introduced the newest thing it uses. An editor that provides an
 * older version refuses the mod outright (blocked in the Marketplace, `error` in
 * the Mod Manager) rather than loading it into a missing-method crash.
 *
 * Sister documents:
 *   - api-reference.md        — narrative reference with examples.
 *   - events-reference.md     — every event the editor emits.
 *   - quick-reference.md      — one-page cheat sheet.
 *   - api-changelog.md        — what changed in each API version.
 */

// ============================================================================
// Manifest
// ============================================================================

export interface ModAuthor {
  /** Author display name. */
  name: string;
  /** URL for the author — shown as clickable link. */
  url?: string;
}

export interface ModManifest {
  /** Reverse-DNS unique id, e.g. "com.author.mod". */
  id: string;
  /** The mod's display name, shown in the Mod Manager and Marketplace. */
  name: string;
  /** Mod version (semver). */
  version: string;
  /** Author(s) of the mod. Array of {name, url?}. */
  authors?: ModAuthor[];
  description?: string;
  homepage?: string;
  /**
   * Marketplace search/filter tags, e.g. `["tilesets", "ui"]`. Registry metadata:
   * the editor records them, the publishing workflow copies them into the mod's
   * `index.json` entry. Lowercase `a-z0-9-`, up to 8.
   */
  tags?: string[];
  /** Minimum Mod API this mod needs (semver) — the version that introduced the
   *  newest API it uses. Older editors refuse to load it. */
  apiVersion: string;
  /** Path to the JS entry file, relative to the mod folder. */
  main: string;
  /**
   * Unified dependency list — other installed mods and/or Essentials plugins
   * this mod needs. Each entry is a discriminated union on `type`:
   *   - `{ type: "mod", id, version? }`    — another mod; topo-sorted on load.
   *   - `{ type: "plugin", name, ... }`    — an Essentials plugin; validated
   *     against the plugins under `<gameRoot>/Plugins/`.
   */
  requires?: ModRequirement[];
  /** Forward-compat. Recorded but not enforced in v1. */
  permissions?: ModPermission[];
}

/** An entry in `manifest.requires`. Discriminated on `type`. */
export type ModRequirement = ModDependency | PluginDependency;

/**
 * A dependency on another installed mod. Topo-sorted so the dependency loads
 * first; a missing mod dependency blocks this mod from loading.
 */
export interface ModDependency {
  type: "mod";
  /** Reverse-DNS id of the required mod (matches that mod's manifest `id`). */
  id: string;
  /**
   * Optional semver range. Recorded for tooling; the loader enforces presence
   * (the mod is installed), not the version range, in v1.
   */
  version?: string;
}

export type ModPermission =
  | "fs.mod"        // Read/write inside the mod's own folder.
  | "fs.project"       // Read project assets (game folder).
  | "fs.write.project" // Write inside the project (export, save).
  | "events.cancel.save"
  | "ui.dialogs"
  | "ui.toasts";

/** A dependency on an Essentials plugin (from Plugins folder meta.txt). */
export interface PluginDependency {
  type: "plugin";
  /** Plugin name as it appears in meta.txt's Name field. */
  name: string;
  /** URL where the plugin can be found/downloaded (shown in warnings). */
  url?: string;
  /**
   * How strictly to enforce this dependency.
   * - "plugin" (default) — block if the plugin is missing; ignore version.
   * - "pluginAndVersion" — block if missing OR version doesn't satisfy `versionCheck`.
   * - "none" — never block, only warn.
   */
  enforcement?: "plugin" | "pluginAndVersion" | "none";
  /**
   * Required plugin version (semver). Only checked when enforcement is
   * "pluginAndVersion".
   */
  version?: string;
  /**
   * How to compare installed version against `version`. Default: "greaterOrEqual".
   * - "greaterOrEqual" — installed >= required
   * - "exact"          — installed == required
   * - "compatible"     — same major, installed minor.patch >= required
   */
  versionCheck?: "greaterOrEqual" | "exact" | "compatible";
}

// ============================================================================
// Disposable
// ============================================================================

export interface Disposable {
  dispose(): void;
}

// ============================================================================
// Public POJO data shapes — stable. Internal types never surface here.
// ============================================================================

export interface PublicTile {
  /** Tile id (0 = empty). */
  id: number;
  /** 0..360 rotation. */
  rotation?: number;
  flipH?: boolean;
  flipV?: boolean;
  opacity?: number;
}

export interface PublicMapInfo {
  id: number;
  name: string;
  width: number;
  height: number;
  tilesetId: number;
  layerCount: number;
}

export interface PublicLayerInfo {
  index: number;
  name: string;
  visible: boolean;
  opacity: number;
  /** "native" (0-2 baked in mapData), "extended", or "shadow". */
  kind: "native" | "extended" | "shadow";
}

export interface PublicEvent {
  id: number;
  name: string;
  x: number;
  y: number;
  /** Number of event pages. */
  pages?: number;
  /** Trigger type of the first page (0=action, 1=player_touch, 2=event_touch, 3=autorun, 4=parallel). */
  trigger?: number;
}

export type ConditionNode =
  | { kind: "switch"; id: number; negate?: boolean }
  | { kind: "variable"; id: number; value: number; negate?: boolean }
  | { kind: "self_switch"; ch: string; negate?: boolean }
  | { kind: "group"; op: "and" | "or"; children: ConditionNode[] };

export interface PublicEventPage {
  trigger: number;
  graphic: { character_name: string; character_hue: number; direction: number; pattern: number; opacity: number };
  move_type: number;
  move_speed: number;
  move_frequency: number;
  walk_anime: boolean;
  step_anime: boolean;
  direction_fix: boolean;
  through: boolean;
  /** Maker Studio extension: always impassable, ignoring tile passage bits and Through. */
  block?: boolean;
  always_on_top: boolean;
  /** Maker Studio extension: draw the event below every character. */
  always_on_bottom: boolean;
  condition: {
    switch1_valid: boolean; switch1_id: number; switch1_negate?: boolean;
    switch2_valid: boolean; switch2_id: number; switch2_negate?: boolean;
    variable_valid: boolean; variable_id: number; variable_value: number;
    self_switch_valid: boolean; self_switch_ch: string; self_switch_negate?: boolean;
    /** Advanced conditions, combined with the basic conditions by AND. */
    tree?: ConditionNode;
  };
  /** The page's event commands. Always present on pages returned by
   *  `events.getFull()`; optional when passing pages to `events.update()`
   *  (omit to leave the page's existing commands untouched). Build entries
   *  with `events.createCommand()`. The trailing code-0 terminator is added
   *  on write if missing. */
  list?: PublicEventCommand[];
}

export interface PublicEventFull {
  id: number;
  name: string;
  x: number;
  y: number;
  pages: PublicEventPage[];
}

export interface PublicSelection {
  bounds: { x: number; y: number; w: number; h: number } | null;
  count: number;
}

// ============================================================================
// Tool / Menu / Panel / Command definitions
// ============================================================================

export interface ToolDef {
  id: string;
  label: string;
  /** Optional icon SVG string or unicode glyph. */
  icon?: string;
  /** Mouse handlers — all optional. */
  onPointerDown?(ctx: ToolPointerEvent): void;
  onPointerMove?(ctx: ToolPointerEvent): void;
  onPointerUp?(ctx: ToolPointerEvent): void;
  /** Called when user activates the tool. */
  onActivate?(): void;
  /** Called when user switches to a different tool. */
  onDeactivate?(): void;
}

export interface ToolPointerEvent {
  mapId: number;
  tileX: number;
  tileY: number;
  layerIndex: number;
  buttons: number;
  shiftKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
}

export interface MenuItemDef {
  /** Top-level menu to insert into: "File" | "Edit" | "View" | "Map" | "Tools" | "Help" | custom. */
  menu: string;
  label: string;
  /**
   * Optional keyboard shortcut, e.g. "Ctrl+Shift+P". Setting this registers a
   * real, functional binding that fires `handler` — it is NOT just a display
   * hint. The binding shows in (and is rebindable from) the editor's Keyboard
   * Shortcuts dialog under a "Mods" section, and user overrides persist.
   * Do NOT also call `ctx.ui.registerShortcut` for the same key.
   */
  shortcut?: string;
  handler: () => void | Promise<void>;
  /** Optional state evaluator — invoked when menu opens. */
  isEnabled?: () => boolean;
  isChecked?: () => boolean;
  /**
   * Optional icon, rendered in the same style as built-in menu items.
   * Accepts a built-in icon name (e.g. "database", "code", "save", "grid",
   * "plus", "settings", "edit", "trash", "switch", "versions"),
   * raw inline SVG markup, or a single unicode glyph.
   */
  icon?: string;
}

export interface PanelDef {
  /** Component id used as Dockview registration key. Must be unique. */
  id: string;
  /** Title shown in tab. */
  title: string;
  /** Render into the panel host. The loader passes it through as a Dockview
   *  component factory. `host` lives in the editor DOM, so the editor's theme
   *  CSS variables (`--bg-primary`, `--text-primary`, `--accent`, `--border`, …)
   *  cascade in — style with `var(--…)` to match the app and auto-flip on
   *  light/dark. Return an optional cleanup function. */
  render: (host: HTMLElement) => void | (() => void);
  /** Where to dock by default when first opened. */
  defaultPosition?: "right" | "left" | "below" | "above";
  /** If false, the panel will NOT be auto-listed in the Mods menu. Default: true. */
  showInMenu?: boolean;
  /** Optional icon string (SVG markup or unicode glyph). */
  icon?: string;
  /** Initial size (px) the very first time the panel opens as a floating
   *  window. Default: `{ width: 480, height: 360 }`. Has no effect once the
   *  panel has a saved dock position or the user has resized it. */
  defaultSize?: { width: number; height: number };
}

export interface DialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

export interface InputDialogOptions {
  title: string;
  message: string;
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export interface UnsavedChangesDialogOptions {
  title?: string;
  message?: string;
  saveLabel?: string;
  discardLabel?: string;
}

export interface CustomDialogOptions {
  title: string;
  width?: string;
  height?: string;
  zIndex?: number;
  /** Render content into the dialog body. `body` is in the editor DOM, so the
   *  editor's theme CSS variables (`var(--bg-primary)`, `var(--accent)`, …)
   *  cascade in — use them to match the app. Return a cleanup function or void. */
  render(body: HTMLElement): (() => void) | void;
  /** Handles a close request from Escape, the close button, or the backdrop.
   *  Call the returned close handle when the dialog is ready to close. */
  onCloseRequest?: () => void;
}

/** A clickable button rendered on a toast. Clicking any action button
 *  dismisses the toast (before `onClick` fires). */
export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  message: string;
  level?: "info" | "warn" | "error";
  /** Milliseconds before dismissal. Defaults to 8000, or 0 for errors.
   *  Zero keeps the toast visible. Positive durations range from 500 to 2147483647 ms. */
  durationMs?: number;
  /** Show the copy button. Defaults to true. */
  showCopyButton?: boolean;
  /** Primary action button, rendered rightmost (before the close button). */
  action?: ToastAction;
  /** Secondary action button, rendered left of the primary action. Use for
   *  two-choice prompts (e.g. "Assign shortcut" / "Don't show again"). */
  secondaryAction?: ToastAction;
}

// ============================================================================
// Stats snapshots (read-only views exposed to mods)
// ============================================================================

export interface GlobalStatsSnapshot {
  totalActiveMinutes: number;
  totalTilesPlaced: number;
  totalUndoCount: number;
  totalRedoCount: number;
  totalMapsCreated: number;
  totalMapsSaved: number;
  totalSessions: number;
  firstLaunchDate: string;
  custom: Record<string, number>;
}

export interface ProjectStatsSnapshot {
  activeMinutes: number;
  tilesPlaced: number;
  undoCount: number;
  redoCount: number;
  mapsCreated: number;
  mapsSaved: number;
  mapEdits: Record<number, number>;
  sessionCount: number;
  firstOpened: string;
  custom: Record<string, number>;
}

/** Combined stats (global + project) returned by stats.all(). */
export interface CombinedStatsSnapshot {
  global: GlobalStatsSnapshot;
  project: ProjectStatsSnapshot | null;
}

/** Key names for built-in global stats. */
export type GlobalStatKey = "totalActiveMinutes" | "totalTilesPlaced" | "totalUndoCount" | "totalRedoCount" | "totalMapsCreated" | "totalMapsSaved" | "totalSessions" | "firstLaunchDate";

/** Key names for built-in project stats. */
export type ProjectStatKey = "activeMinutes" | "tilesPlaced" | "undoCount" | "redoCount" | "mapsCreated" | "mapsSaved" | "sessionCount" | "firstOpened";

// ============================================================================
// Event bus
// ============================================================================

/**
 * Stable event names. Adding a new event is MINOR. Removing one or
 * changing its payload shape is MAJOR.
 */
export interface EventMap {
  "map.loaded":         { mapId: number; width: number; height: number };
  "map.unloaded":       { mapId: number };
  "map.tile.changed":   { mapId: number; layer: number; x: number; y: number; oldId: number; newId: number };
  "map.batch.changed":  { mapId: number; layer: number; count: number; label: string };
  "tool.activated":     { toolId: string };
  "selection.changed":  { mapId: number; bounds: { x: number; y: number; w: number; h: number } | null; count: number };
  "save.before":        { mapId: number };
  "save.after":         { mapId: number };
  "mod.loaded":      { id: string };
  "mod.unloaded":    { id: string };
  "panel.opened":       { panelId: string };
  "panel.closed":       { panelId: string };
  "layer.changed":      { mapId: number; layerIndex: number; change: "visibility" | "opacity" | "added" | "removed" | "active" };
  "viewport.changed":   { mapId: number; x: number; y: number; zoom: number };

  /** Fired when the mouse enters or leaves a tile. x/y are null when cursor leaves the map. */
  "hover.changed":      { mapId: number; x: number | null; y: number | null };
  /** Fired when the tile clipboard changes (copy, cut, or clear). */
  "clipboard.changed":  { hasData: boolean; tiles?: number };
  "map.neighbors.changed": { mapId: number };
  "map.references.changed": { mapId: number };
  /** Fired when any brush property changes (size, rotation, flip, color effects). */
  "brush.changed":      { size: number; rotation: number; flipH: boolean; flipV: boolean; opacity: number; hue: number; saturation: number; lighting: number };
  /** Fired when the active tileset in the palette changes or is reloaded. */
  "tileset.changed":    { tilesetId: number; reason: "selected" | "edited" | "reloaded" };
  /** Fired after an undo operation completes. */
  "undo":               { mapId: number; label: string };
  /** Fired after a redo operation completes. */
  "redo":               { mapId: number; label: string };
  /** Fired if a save fails. */
  "save.failed":        { mapId: number; error: string };
  /** Fired when an RMXP event is created, deleted, moved, or updated. */
  "event.changed":      { mapId: number; eventId: number; change: "created" | "deleted" | "moved" | "updated" };
  /** Fired before a paste operation. Cancellable — return `{cancel:true}` to abort. */
  "paste.before":       { mapId: number; x: number; y: number; tileCount: number };
  /** Fired periodically (~60s) with updated editor statistics. */
  "stats.changed":      { global: GlobalStatsSnapshot; project: ProjectStatsSnapshot | null };
  /** Fired when a keybind is changed via the settings dialog or mod API. */
  "keybind.changed":    { actionId: string; oldKey: string; newKey: string };
  /** Fired when the active editor locale changes (built-in or mod-provided). */
  "locale.changed":     { locale: string };
  /** Fired when Run Game is invoked (toolbar button, menu item, or shortcut) —
   *  right after the game-root check passes, before saving dirty maps and
   *  launching. Fires once per invocation regardless of outcome (launched,
   *  already running, cancelled from a Proton prompt, or failed). */
  "game.launch":        { gameRoot: string };
  /** Fired when a built-in keybind fires its action via the keyboard —
   *  i.e. the global shortcut dispatcher resolved a keydown to `actionId` and
   *  is about to run its handler. This is the *only* reliable "the user just
   *  used this shortcut" signal for mods: the dispatcher calls
   *  `e.stopImmediatePropagation()` right after, so a mod's own `keydown`
   *  listener (on `window` or `document`) never sees the event for a
   *  successfully-resolved shortcut. Not fired for mod-registered shortcuts
   *  (`ctx.menu.registerMenuItem`'s `shortcut`, `ctx.ui.registerShortcut`) —
   *  those are handled on a separate path before this point. */
  "keybind.triggered":  { actionId: string };
}

export type EventName = keyof EventMap;

export interface CancellableResult {
  cancel?: boolean;
  reason?: string;
}

// ============================================================================
// Sub-context interfaces
// ============================================================================

export interface GameLaunchOptions {
  /** Project-relative executable path. Defaults to the project's Run setting. */
  entrypoint?: string;
}

export type GameLaunchStatus = "launched" | "cancelled" | "already_running";

export interface EditorCtx {
  /** Launch the active project in debug mode using the editor's Run flow. */
  runGame(options?: GameLaunchOptions): Promise<GameLaunchStatus>;
  /** The running editor's version (e.g. "1.0.0") — same value the updater checks. */
  version(): string;
  activeMapId(): number | null;
  activeLayerIndex(): number;
  activeTool(): string;
  setTool(toolId: string): void;
  setActiveLayer(index: number): void;
  listOpenMaps(): number[];
  gameRoot(): string | null;
  /** Reload tilesets from Tilesets.rxdata and refresh all UI. */
  reloadTilesets(): Promise<void>;
  /** Current brush size (1-5). */
  brushSize(): number;
  /** Set brush size (1-5). */
  setBrushSize(size: number): void;
  /** Current brush tile properties. */
  brushTileProperties(): {
    rotation: number;
    flipH: boolean;
    flipV: boolean;
    opacity: number;
    hue: number;
    saturation: number;
    lighting: number;
  };
  /** Set brush tile properties (partial merge). */
  setBrushTileProperties(props: Partial<{
    rotation: number;
    flipH: boolean;
    flipV: boolean;
    opacity: number;
    hue: number;
    saturation: number;
    lighting: number;
  }>): void;
  /** Tile coordinate under the mouse cursor, or null. */
  hoverTile(): { x: number; y: number } | null;
  /** Viewport position and zoom for the active map. */
  viewport(): { x: number; y: number; zoom: number };
  /** Set viewport for the active map. */
  setViewport(viewport: { x?: number; y?: number; zoom?: number }): void;
  /** Read current view toggles. */
  viewOptions(): { showGrid: boolean; showCollision: boolean; showEvents: boolean; showEventCells: boolean; showDim: boolean; darkMode: boolean };
  /** Set view toggles (partial update). */
  setViewOptions(opts: Partial<{ showGrid: boolean; showCollision: boolean; showEvents: boolean; showEventCells: boolean; showDim: boolean; darkMode: boolean }>): void;

  /** Current theme. Shorthand for `viewOptions().darkMode ? "dark" : "light"`. */
  theme?(): "dark" | "light";
  /** Coarse animation frame counter (increments ~10fps). Useful for overlay animations. */
  animationFrame?(): number;
  /** Signal the canvas to repaint on the next frame. */
  requestRedraw?(): void;
  /** Set a transient status bar message for this mod. Pass null to clear. Auto-cleared on mod unload. */
  setStatusBarText?(text: string | null): void;
  /** IDs of open maps in tab order. */
  recentMaps?(): number[];
  /** Name of the project folder, or null when no project is open. */
  projectName?(): string | null;
  /** Whether the project's detected game integration is a La Base de Sky build. */
  isLbdsProject?(): Promise<boolean>;
}

export interface NeighborConnection {
  neighborMapId: number;
  side: "north" | "east" | "south" | "west";
  /** Offset along the edge in tiles. */
  offset: number;
  /** Preview depth in tiles. Use -1 for the full neighbor. */
  depth?: number;
}

export interface ReferenceTransform {
  name: string;
  visible: boolean;
  x: number;
  y: number;
  scale: number;
  scaleY?: number;
  rotation?: number;
  flipH?: boolean;
  flipV?: boolean;
  opacity: number;
}

export interface PublicReferenceLayer extends ReferenceTransform {
  id: string;
  placement: "below" | "above" | `native:${number}` | `extended:${number}`;
}

export type ReferencePatch = Partial<ReferenceTransform & Pick<PublicReferenceLayer, "placement">>;

export interface MapCtx {
  /** List saved connections oriented from this map. */
  getNeighbors?(mapId: number): Promise<NeighborConnection[]>;
  /** Add or replace the connection to neighborMapId. */
  setNeighbor?(mapId: number, connection: NeighborConnection): Promise<void>;
  removeNeighbor?(mapId: number, neighborMapId: number): Promise<void>;
  getReferences?(mapId: number): Promise<PublicReferenceLayer[]>;
  /** Import a project-relative PNG, JPEG or WebP. */
  addReference?(mapId: number, source: string): Promise<PublicReferenceLayer>;
  /** Update a reference transform. Positions are pixels, scale and opacity are percentages. */
  updateReference?(mapId: number, referenceId: string, patch: ReferencePatch): Promise<void>;
  removeReference?(mapId: number, referenceId: string): Promise<void>;
  info(mapId: number): PublicMapInfo | null;
  layers(mapId: number): PublicLayerInfo[];
  readTile(mapId: number, layer: number, x: number, y: number): number;
  /** Single tile write — auto-grouped into a 1-tile undo entry. */
  writeTile(mapId: number, layer: number, x: number, y: number, tileId: number, label?: string): void;
  /** Multi-tile write — single undo entry. tiles is `"x,y" -> tileId`. */
  batchWrite(mapId: number, layer: number, tiles: Map<string, number>, label: string): void;
  selection(mapId: number): PublicSelection;
  /** Read full tile data including per-tile properties (rotation, flip, opacity, etc.). */
  readTileData(mapId: number, layer: number, x: number, y: number): PublicTileData | null;
  /** Write full tile data with per-tile properties on an extended layer from layers(). */
  writeTileData(mapId: number, layer: number, x: number, y: number, data: PublicTileData, label?: string): void;
  /** Get actual tiles within the current selection. Returns null if no selection. */
  selectionTiles(mapId: number): Array<{ x: number; y: number; tileId: number; layerIndex: number }> | null;
  /** Set selection for a map. Pass null to clear. */
  setSelection(mapId: number, tiles: Array<{ x: number; y: number }> | null): void;
  /** Create a new extended layer. Returns the new layer index. */
  addLayer(mapId: number, name?: string): number;
  /** Remove an extended layer by index. */
  removeLayer(mapId: number, layerIndex: number): void;
  /** Rename a layer (works on native and extended). */
  renameLayer(mapId: number, layerIndex: number, name: string): void;
  /** Set layer visibility. */
  setLayerVisible(mapId: number, layerIndex: number, visible: boolean): void;
  /** Set layer opacity (0-255). */
  setLayerOpacity(mapId: number, layerIndex: number, opacity: number): void;
  /** Create a new map. Returns the new map ID. */
  createMap(opts: { width?: number; height?: number; tilesetId?: number; name?: string; parentId?: number }): Promise<number>;
  /** Delete a map by ID. */
  deleteMap(mapId: number): Promise<void>;
  /** Resize a map. Clears undo history for that map. */
  resize(mapId: number, newWidth: number, newHeight: number, shiftX?: number, shiftY?: number): void;
  /** Rename a map in the tree. */
  renameMap(mapId: number, name: string): void;
  /** Move a map to a new parent in the tree. */
  reparentMap(mapId: number, parentId: number): Promise<void>;
  /** Start an undo group. Tile writes between begin/end create a single undo entry. */
  beginUndoGroup(label: string): void;
  /** End the current undo group and commit it as a single undo entry. */
  endUndoGroup(): void;

  /** Rotate/flip/recolor the current selection in-place. Wraps selection-transform.ts. */
  transformSelection?(mapId: number, opts: SelectionTransformOpts): void;
  /**
   * Recalculate autotile patterns for tiles adjacent to the given positions.
   * Call after any batch write that places autotiles to fix neighbor seams.
   */
  recalculateAutotiles?(mapId: number, layerIndex: number, tiles: Array<{ x: number; y: number }>): void;
  /** Read per-tile properties stored on native layers (0-2). Returns null if no properties set. */
  getNativeTileProperties?(mapId: number, layer: number, x: number, y: number): NativeTileProps | null;
  /** Write per-tile properties on a native layer (0-2). Triggers a repaint. */
  setNativeTileProperties?(mapId: number, layer: number, x: number, y: number, props: Partial<NativeTileProps>): void;
  /** Read the current tile clipboard (last copy/cut). Returns null if clipboard is empty. */
  getClipboard?(): PublicClipboardData | null;
  /** Replace the tile clipboard. Fires `clipboard.changed`. */
  setClipboard?(data: PublicClipboardData | null): void;
  /**
   * Create a write scope that batches all writes into a single undo entry on commit.
   * More ergonomic than beginUndoGroup/endUndoGroup for programmatic multi-layer edits.
   */
  createUndoScope?(mapId: number, label: string): UndoScope;
}

export interface PublicTileData {
  tileId: number;
  rotation?: number;
  flipH?: boolean;
  flipV?: boolean;
  opacity?: number;
  hue?: number;
  saturation?: number;
  lighting?: number;
  /** Cross-tileset: tileset ID for the source tileset. Extended layers only. */
  tilesetId?: number;
  /** Extra autotile name. Extended layers only. */
  autotileName?: string;
}

/** Per-tile properties for native layers (layers 0-2). */
export interface NativeTileProps {
  rotation?: number;
  flipH?: boolean;
  flipV?: boolean;
  opacity?: number;
  hue?: number;
  saturation?: number;
  lighting?: number;
  /** Extra autotile name painted on native layer. */
  autotileName?: string;
  /** Autotile pattern index for extra autotiles on native layers. */
  autotilePattern?: number;
}

/** Tile clipboard snapshot (copy/paste). */
export interface PublicClipboardData {
  tiles: Array<{ x: number; y: number; tileId: number; layerIndex: number; tileData?: PublicTileData }>;
  bounds: { x: number; y: number; w: number; h: number } | null;
}

/** Options for transformSelection. */
export interface SelectionTransformOpts {
  rotation?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
  /** When true, adds rotation/flip on top of existing tile transforms (default false = replace). */
  incremental?: boolean;
  colorOverride?: { hue?: number; saturation?: number; lighting?: number; opacity?: number };
}

/** Scoped write scope for fine-grained undo grouping. */
export interface UndoScope {
  write(layer: number, x: number, y: number, tileId: number): void;
  writeData(layer: number, x: number, y: number, data: PublicTileData): void;
  /** Commit all writes as a single undo entry. No-op if already committed. */
  commit(): void;
  /** Discard all writes without creating an undo entry. */
  abort(): void;
}

/**
 * Which `--ec-<category>` token colours a command in the event command list.
 * Finer than `PublicCommandSchema.category` (the picker's three RMXP tabs) —
 * this one is about reading the list at a glance. See api-reference.md
 * (`theme` → Event command colours).
 */
export type EventCommandColorCategory =
  | "comment" | "conditional" | "flow" | "text" | "vars" | "party" | "system"
  | "map" | "move" | "move-sub" | "picture" | "audio" | "actor" | "enemy" | "script";

/** Event command schema (matches RPG Maker XP command structure). */
export interface PublicCommandSchema {
  code: number;
  name: string;
  /** 1 = flow/vars/party, 2 = map/screen/audio, 3 = battle/actor/system */
  category: 1 | 2 | 3;
  defaultParams: unknown[];
  blockOpener?: boolean;
  blockCloser?: boolean;
  continuation?: boolean;
  /** The `--ec-<category>` token this command falls back to, or null when it
   *  has none and lands on `--ec-default`. */
  colorCategory: EventCommandColorCategory | null;
  /** The code whose `--ec-code-<n>` token actually colours this row. Its own,
   *  except for rows that belong to another command: `Else` (411) reports 111,
   *  a move sub-command reports 209. Setting the token of a code that is not
   *  its own owner does nothing. */
  colorOwner: number;
}

/** Single RMXP event command. */
export interface PublicEventCommand {
  code: number;
  indent: number;
  parameters: unknown[];
}

/** Result of validateEvent. */
export interface EventCommandValidationResult {
  valid: boolean;
  errors: string[];
}

/** A tile coordinate captured by a `coordinate` field. Mirrors RPG Maker's
 *  Transfer Player destination: `mode` is either `"direct"` (a value picked on a
 *  map or typed in) or `"variable"` (read from game variables at runtime). */
export interface CoordinateValue {
  mode: "direct" | "variable";
  /** Used by `direct` mode (mapId only when the field shows the map selector). */
  mapId: number;
  x: number;
  y: number;
  /** Variable ids used by `variable` mode. */
  varMapId: number;
  varX: number;
  varY: number;
}

/** Where a mod command sits in the editor while its script / summary / field
 *  callbacks run. Handed to every one of them as a second argument.
 *
 *  `index` is the command's flat position in the page's command list — the same
 *  list `events.getFull().pages[pageIndex].list` returns, so continuation rows
 *  (401 text lines, 509 move sub-commands…) count as entries. `indent` tells how
 *  deep it is nested inside conditional branches / loops. */
export interface ModCommandContext {
  mapId: number;
  /** Null in the Database → Common Events editor (no map event). */
  eventId: number | null;
  /** Null in the Database → Common Events editor (a common event has no pages). */
  pageIndex: number | null;
  /** Flat position in the command list, 0-based. */
  index: number;
  /** Entries in the list, trailing code-0 terminator excluded — so `index === 0`
   *  is first and `index === count - 1` is last. While the command is being
   *  inserted this describes where it will land, itself included. */
  count: number;
  /** Nesting depth (0 at the top level of the page). */
  indent: number;
}

/** A declarative field in a mod-defined event command's editor UI. Each type
 *  maps to a native editor control (number box, dropdown, switch/variable
 *  picker, map picker, entity picker, graphic/audio browser…) so the dialog
 *  matches the built-in command dialogs. `disabled` greys the control out, and
 *  `hidden` removes it entirely, based on the current params (e.g. hide "speed"
 *  until a "set speed" box is on) or on where the command sits (`ctx`). */
export type ModCommandField = {
  disabled?: (params: Record<string, unknown>, ctx: ModCommandContext) => boolean;
  hidden?: (params: Record<string, unknown>, ctx: ModCommandContext) => boolean;
} & (
  | { type: "number"; key: string; label: string; min?: number; max?: number; step?: number; default?: number }
  | { type: "text"; key: string; label: string; default?: string }
  | { type: "select"; key: string; label: string; options: { value: number; label: string }[]; default?: number }
  | { type: "checkbox"; key: string; label: string; default?: boolean }
  | { type: "switch"; key: string; label: string; default?: number }
  | { type: "variable"; key: string; label: string; default?: number }
  | { type: "coordinate"; key: string; label: string; showMapSelector?: boolean; default?: Partial<CoordinateValue> }
  | { type: "record"; key: string; label: string; recordKind: "actor" | "class" | "skill" | "item" | "weapon" | "armor" | "enemy" | "troop" | "state" | "animation" | "common_event"; default?: number }
  | { type: "event"; key: string; label: string; includePlayer?: boolean; includeThisEvent?: boolean; default?: number }
  | { type: "graphic"; key: string; label: string; subfolder: string; showHue?: boolean; default?: string }
  | { type: "audio"; key: string; label: string; category: "BGM" | "BGS" | "ME" | "SE"; default?: { name: string; volume: number; pitch: number } }
);

/** A mod command's parameter values, keyed by each field's `key`. */
export type ModCommandParams = Record<string, unknown>;

/** Definition of a mod-provided event command, registered via
 *  `ctx.events.registerCommand(def)`. The command appears on a dedicated page in
 *  the event-command picker. Filling its form generates a normal RMXP Script
 *  command (code 355) whose text is `script(params)` — that literal Ruby runs
 *  in-game as-is (no runtime dispatcher). Omit `fields` for a freeform script
 *  command (the editor shows a script textarea bound to `params.script`). */
export interface ModCommandDef {
  /** Unique within the mod (e.g. "cameraScrollTo"). Combined with the mod id. */
  id: string;
  /** Display name in the picker and the command list. */
  name: string;
  /** Tab title in the command picker. Commands sharing the same `page` group
   *  under one named tab; omit it and the commands group under the mod id. */
  page?: string;
  /** One-line description shown beneath the tab when it is active. Among
   *  commands sharing a page, the first one that sets this wins. */
  pageDescription?: string;
  /** Declarative parameter fields. Omit for a freeform script command. */
  fields?: ModCommandField[];
  /** Build the Script command text from the params. Stored verbatim and run
   *  in-game directly. Required when `fields` are given; for a fields-less
   *  command the editor stores `params.script` as-is. `ctx` says which event /
   *  page / position the command is being written at. */
  script?: (params: ModCommandParams, ctx: ModCommandContext) => string;
  /** Recognize a previously generated script back into params so the command
   *  keeps its name and reopens its custom form. Return null if not this
   *  command. Without it, an inserted command becomes an ordinary Script. */
  parse?: (scriptText: string) => ModCommandParams | null;
  /** Optional one-line summary shown after the name in the command list. */
  summary?: (params: ModCommandParams, ctx: ModCommandContext) => string;
}

/** Info passed to advanced overlay render callbacks. */
export interface AdvancedOverlayInfo {
  mapId: number;
  tileSize: number;
  zoom: number;
  viewportX: number;
  viewportY: number;
  canvasWidth: number;
  canvasHeight: number;
  /** Coarse animation frame counter (increments ~10fps). Use for autotile frame cycling. */
  animFrame: number;
}

/** Overlay definition with access to animFrame. */
export interface AdvancedOverlayDef {
  id: string;
  render(ctx: CanvasRenderingContext2D, info: AdvancedOverlayInfo): void;
  zOrder?: number;
}

/** Status bar item contributed by a mod. */
export interface StatusBarItemDef {
  id: string;
  render(host: HTMLElement): void | (() => void);
  align?: "left" | "right";
}

/** Toolbar button contributed by a mod. */
export interface ToolbarButtonDef {
  id: string;
  icon: string;
  tooltip: string;
  handler(): void;
  isActive?(): boolean;
}

export interface PublicTilesetListEntry {
  id: number;
  name: string;
  tilesetName: string;
}

export interface PublicTilesetInfo {
  id: number;
  name: string;
  tilesetName: string;
  autotileNames: string[];
  panoramaName: string;
  fogName: string;
  battlebackName: string;
}

export interface TilesetCtx {
  /** Returns image as a blob URL. Cached per (gameRoot, tilesetName). */
  getImageBlobUrl(tilesetId: number): Promise<string | null>;
  getTileProperties(tilesetId: number, tileId: number): {
    passage: number;
    priority: number;
    terrainTag: number;
  } | null;
  /** List all loaded tilesets with basic metadata. */
  list(): PublicTilesetListEntry[];
  /** Get tileset metadata including autotile names, panorama, fog, battleback. */
  info(tilesetId: number): PublicTilesetInfo | null;
  /** Write passage/priority/terrain for a single tile. Persists to disk. */
  setTileProperties(tilesetId: number, tileId: number, props: {
    passage?: number; priority?: number; terrainTag?: number;
  }): Promise<void>;
  /** Currently selected tileset in the tile palette (browseTilesetId). Null if no map open. */
  currentId(): number | null;
  /** Full info of the currently selected tileset. Null if none. */
  current(): PublicTilesetInfo | null;
  /** Tileset ID assigned to a specific map. Null if map not loaded. */
  mapTilesetId(mapId: number): number | null;

  /**
   * Return passage/priority/terrain for a tile adjusted for the given rotation/flip.
   * Passage direction bits are rotated to match the visual transform.
   */
  transformTileProperties?(tilesetId: number, tileId: number, t: { rotation?: number; flipH?: boolean; flipV?: boolean }): { passage: number; priority: number; terrainTag: number } | null;
  /**
   * Resolve tile properties for any tile, optionally from a specific tileset.
   * Falls back to the map's default tileset when tilesetId is omitted.
   */
  resolveTileProperties?(tileId: number, tilesetId?: number): { passage: number; priority: number; terrainTag: number } | null;

  /**
   * Register a custom terrain tag so it appears (named) in the Tileset Editor's
   * **Terrain Tag** dropdown. `id` is the integer written verbatim to
   * `@terrain_tags`; built-in ids 0–17 are the Pokemon Essentials defaults, so
   * use 18+ for custom tags. Selecting it paints that value like any built-in
   * tag — the game reads it back via the engine's terrain_tag (no runtime
   * dispatcher; behavior is up to your game scripts). Duplicate ids are ignored
   * (first registration wins). Auto-removed when the mod unloads.
   */
  registerTerrainTag?(def: { id: number; name: string }): Disposable;
  /**
   * Register a custom tile priority so it appears (named) in the Tileset
   * Editor's **Priority** dropdown. `id` is the integer written to
   * `@priorities`; built-in ids are 0–5 (0 = ground, 1–5 = tiles overhead), so
   * use 6+ for custom priorities. Duplicate ids ignored. Auto-removed on unload.
   *
   * `color` (any CSS colour) paints that level's marker on the tile and its
   * chip in the picker. Without one the built-in five-colour cycle continues,
   * so id 6 reuses id 1's colour.
   */
  registerPriority?(def: { id: number; name: string; color?: string }): Disposable;

  /**
   * Restyle the markers the Tileset Editor draws over each tile — the passage
   * dot/cross, the priority star, the bush "B", the terrain number.
   *
   * Every field is optional and merged over the defaults, so a mod that only
   * wants different priority colours passes only `priority`. When several mods
   * set a style, later registrations win per field. Auto-removed on unload.
   *
   * ```js
   * ctx.tileset.setGlyphStyle({
   *   priority: ["#ffcc00", "#ff8a3d", "#ff5c8a"], // cycles past the end
   *   passageBlocked: "#ff0000",
   *   shadowBlur: 0,                               // no drop shadow
   * });
   * ```
   */
  setGlyphStyle?(style: Partial<TilesetGlyphStyle>): Disposable;
}

/** Colours and stroke/shadow weights of the Tileset Editor's tile markers. */
export interface TilesetGlyphStyle {
  /** Passage: fully open / fully blocked / some directions blocked. */
  passageOpen: string;
  passageBlocked: string;
  passagePartial: string;
  bush: string;
  counter: string;
  terrain: string;
  /** Priority levels 1..n. Cycles when a level runs past the end of the list. */
  priority: string[];
  /** "Nothing set here": priority 0, bush/counter off, terrain 0. */
  neutral: string;
  /** Drop shadow hugging the marker's own outline. */
  shadowColor: string;
  /** Shadow blur as a fraction of the tile cell size. 0 disables it. */
  shadowBlur: number;
  /** Marker stroke width as a fraction of the tile cell size. */
  strokeWidth: number;
}

/** How a shadow is cast — the settings of the editor's shadow popup. */
export interface PublicShadowConfig {
  /** Compass angle the shadow points to, 0..360: 0 = up, 90 = right, 180 = down, 270 = left. */
  direction: number;
  /** Length as a multiple of the source's height, 0..2. 0 = flat slab under the source. */
  height: number;
  /** Silhouette tint, `"#rrggbb"`. */
  tintColor: string;
  /** Darkness baked into the shadow image, 0..255. The layer opacity (`setOpacity`) applies on top. */
  shadowOpacity: number;
  /** Position nudge in tiles, -10..10. */
  offsetX: number;
  offsetY: number;
  /** Also cast a second shadow from the source's top edge, merged with the first. */
  threeDShadow: boolean;
  /** Position nudge of the second shadow in tiles, -10..10. */
  secondOffsetX: number;
  secondOffsetY: number;
}

export interface ShadowCtx {
  list(mapId: number): { id: number; name: string; visible: boolean }[];
  setVisible(mapId: number, shadowId: number, visible: boolean): void;
  /** Get shadow details including opacity. */
  info(mapId: number, shadowId: number): { id: number; name: string; visible: boolean; opacity: number } | null;
  /** Create an empty shadow layer (no source tiles). Returns the new shadow's id and name. */
  create(mapId: number, name?: string, config?: Partial<PublicShadowConfig>): { id: number; name: string };
  /** Delete a shadow layer by id. */
  delete(mapId: number, shadowId: number): void;

  /** Set opacity (0-255) for a shadow layer. */
  setOpacity?(mapId: number, shadowId: number, opacity: number): void;
  /** A copy of the shadow's config, or null when the map or shadow does not exist. */
  getConfig?(mapId: number, shadowId: number): PublicShadowConfig | null;
  /**
   * Merge `patch` into the shadow's config and rebuild its image from its source
   * tiles. Id, name, visibility and order are kept; one Ctrl+Z reverts it.
   * Numbers are clamped to their documented range; a wrong type throws.
   * Resolves false when the map or shadow does not exist.
   */
  setConfig?(mapId: number, shadowId: number, patch: Partial<PublicShadowConfig>): Promise<boolean>;
  /**
   * Generate a shadow from an explicit tile list, taken as lying on the
   * map's active layer. `config` fills in
   * `PublicShadowConfig` defaults (direction 180, height 0.6, black, 89).
   * Returns the new shadow layer id, or null if generation failed.
   */
  generateFromTiles?(
    mapId: number,
    tiles: Array<{ x: number; y: number; tileId: number; tileData?: PublicTileData }>,
    config?: Partial<PublicShadowConfig> & {
      /** @deprecated Ignored; kept so mods written for 1.0.3 still compile. */
      blurRadius?: number;
      /** @deprecated Ignored; use `tintColor`. */
      color?: string;
    },
  ): Promise<{ shadowId: number } | null>;
}

export interface PublicFogConfig {
  graphicName: string;
  hue: number;
  blendType: number;
  zoom: number;
  sx: number;
  sy: number;
  followPlayer: boolean;
  /** Camera-follow factor when world-anchored: 1 = with the map (default),
   *  0.5 = RMXP native panorama half-speed, 0 = screen-locked. */
  parallax?: number;
}

/** Shared CRUD surface for one graphic layer group. `ctx.fog` operates on the
 *  fog group (above tiles, priority 3000); `ctx.panorama` on the panorama
 *  group (beneath tiles, priority -1000). Custom groups use ctx.layerGroups. */
export interface FogCtx {
  list(mapId: number): { id: number; name: string; visible: boolean }[];
  setVisible(mapId: number, fogId: number, visible: boolean): void;
  /** Get layer details including opacity and full config. */
  info(mapId: number, fogId: number): { id: number; name: string; visible: boolean; opacity: number; config: PublicFogConfig } | null;
  /** Create a new layer. Returns the new layer's id and name. */
  create(mapId: number, name?: string): { id: number; name: string };
  /** Delete a layer by id. */
  delete(mapId: number, fogId: number): void;
  /** Set opacity (0-255) for a layer. */
  setOpacity(mapId: number, fogId: number, opacity: number): void;
  /** Update layer config (graphicName, hue, blendType, zoom, sx, sy, followPlayer, parallax). */
  setConfig(mapId: number, fogId: number, config: Partial<PublicFogConfig>): void;
}

/** Descriptor for a mod-registered custom graphic layer group. `priority` is
 *  the in-game Plane z: < 0 renders beneath the map tiles (panorama = -1000),
 *  >= 0 above them (fog = 3000). `folder` is the Graphics/ subfolder its
 *  graphics load from (single path component, e.g. "Pictures"). */
export interface LayerGroupDef {
  key: string;
  name: string;
  priority: number;
  folder: string;
}

/** Mod-registered custom graphic layer groups. A group is persisted per map
 *  inside `@extended_layers` (descriptor + layers), so the game-side plugin
 *  renders it even when the mod is not installed. Layers share the fog shape
 *  (graphic, hue, blend, zoom, scroll, camera-follow/parallax, opacity). */
export interface LayerGroupsCtx {
  /** Register (or update the descriptor of) a custom group on a map. Existing
   *  layers are preserved when the key already exists. */
  register(mapId: number, def: LayerGroupDef): void;
  /** Remove a custom group (and its layers) from a map. */
  remove(mapId: number, key: string): void;
  /** List the custom groups present on a map. */
  list(mapId: number): (LayerGroupDef & { layerCount: number })[];
  /** Change a group's render priority (in-game Plane z). */
  setPriority(mapId: number, key: string, priority: number): void;
  /** List a group's layers. */
  layers(mapId: number, key: string): { id: number; name: string; visible: boolean; opacity: number; config: PublicFogConfig }[];
  /** Add a layer to a group. Returns the new layer's id and name. */
  addLayer(mapId: number, key: string, opts?: { name?: string; opacity?: number; config?: Partial<PublicFogConfig> }): { id: number; name: string };
  /** Delete a layer from a group. */
  deleteLayer(mapId: number, key: string, layerId: number): void;
  /** Patch a layer (name / visible / opacity / config). */
  updateLayer(mapId: number, key: string, layerId: number, patch: { name?: string; visible?: boolean; opacity?: number; config?: Partial<PublicFogConfig> }): void;
}

export interface EventsCtx {
  list(mapId: number): PublicEvent[];
  get(mapId: number, eventId: number): PublicEvent | null;
  /** Create a new event at the given position. Returns the new event ID. */
  create(mapId: number, x: number, y: number, name?: string): number | null;
  /** Delete an event by ID. */
  delete(mapId: number, eventId: number): void;
  /** Move an event to a new position. */
  move(mapId: number, eventId: number, x: number, y: number): void;
  /** Rename an event. */
  rename(mapId: number, eventId: number, name: string): void;
  /** Get full event data including all pages. */
  getFull(mapId: number, eventId: number): PublicEventFull | null;
  /** Update full event data (pages, graphics, triggers, etc.). */
  update(mapId: number, event: PublicEventFull): void;

  /** All known RMXP event command schemas. */
  commandSchemas?(): PublicCommandSchema[];
  /** Get schema for a single command code. Returns null for unknown codes. */
  getCommandSchema?(code: number): PublicCommandSchema | null;
  /** Create a valid event command struct with default parameters. */
  createCommand?(code: number, params?: unknown[]): PublicEventCommand;
  /** Validate all commands in an event. Returns {valid, errors}. */
  validateEvent?(event: PublicEventFull): EventCommandValidationResult;

  /** Register a new event command contributed by this mod. It appears on a
   *  dedicated page in the event-command picker, edits through a native
   *  declarative form, and is stored as a plain Script command (`def.script`)
   *  that runs in-game directly. Returns a Disposable that removes it. */
  registerCommand?(def: ModCommandDef): Disposable;
}

export interface ToolsCtx {
  registerTool(def: ToolDef): Disposable;
}

export interface MenuCtx {
  registerMenuItem(def: MenuItemDef): Disposable;
}

export interface CommandsCtx {
  register(commandId: string, handler: (...args: unknown[]) => unknown): Disposable;
  execute(commandId: string, ...args: unknown[]): Promise<unknown>;
  list(): string[];
}

export interface UiCtx {
  registerPanel(def: PanelDef): Disposable;
  /** Open a previously registered panel by id. */
  openPanel(panelId: string): void;
  /** Close a previously opened panel. No-op if not open. */
  closePanel(panelId: string): void;
  /** Check whether a panel is currently open in the dock. */
  isPanelOpen(panelId: string): boolean;
  showConfirmDialog(opts: DialogOptions): Promise<boolean>;
  /** Show an input dialog with a text field. Returns the entered string or null if cancelled. */
  showInputDialog(opts: InputDialogOptions): Promise<string | null>;
  /** Returns the user's decision. The mod handles saving or discarding its changes. */
  showUnsavedChangesDialog(opts?: UnsavedChangesDialogOptions): Promise<"save" | "discard" | "cancel">;
  /** Show a custom dialog with the editor's standard shell (overlay, draggable header, close button).
   *  The mod provides a render callback that receives the body element. Returns a close function. */
  showCustomDialog(opts: CustomDialogOptions): { close: () => void };
  /** `opts.action` / `opts.secondaryAction` add up to two clickable buttons. */
  showToast(opts: ToastOptions): void;
  /** Convenience — equivalent to showToast({message, level:"info"}). */
  log(message: string): void;
  /** Show a native context menu at screen coordinates. */
  showContextMenu(x: number, y: number, items: Array<ContextMenuItemDef>): void;
  /** The document a popup (dropdown, tooltip, popover) should mount into. Panels can be popped
   *  out into their own windows: with `sameWindow` true this is the window the user is
   *  interacting with, otherwise always the main window. Portal into `.body` of the result. */
  popupDocument?(sameWindow?: boolean): Document;
  /** Register a context menu item that appears in editor context menus. */
  registerContextMenuItem(def: ContextMenuRegistration): Disposable;
  /** Register an overlay that renders on top of the map canvas. */
  registerOverlay(def: OverlayDef): Disposable;
  /** Register a keyboard shortcut. Key format: "Ctrl+Shift+F". An optional scope
   *  limits it to events whose composed path includes the element; the nearest
   *  matching scope wins. Omitting scope keeps the global behavior. */
  registerShortcut(key: string, handler: () => void, opts?: { scope?: HTMLElement; label?: string }): Disposable;

  /** Open a native color picker. Returns hex string (e.g. "#ff0000") or null if cancelled. */
  showColorPicker?(opts?: { title?: string; initial?: string }): Promise<string | null>;
  /** Open a native file picker. Returns array of selected paths, or null if cancelled. */
  showFilePicker?(opts?: { directory?: boolean; multiple?: boolean; filters?: Array<{ name: string; extensions: string[] }> }): Promise<string[] | null>;
  /** Open a native save-file picker. Returns the chosen path, or null if cancelled. */
  showSavePicker?(opts?: { defaultPath?: string; filters?: Array<{ name: string; extensions: string[] }> }): Promise<string | null>;
  /** Variant of showConfirmDialog styled for destructive actions (red confirm button). */
  confirmDestructive?(opts: { title: string; message: string; confirmLabel?: string }): Promise<boolean>;
  /** Register an overlay with access to animFrame and the full render context. */
  registerAdvancedOverlay?(def: AdvancedOverlayDef): Disposable;
  /** Register a persistent item in the status bar. Auto-removed on mod unload. */
  registerStatusBarItem?(def: StatusBarItemDef): Disposable;
  /** Register a button in the mod toolbar strip. Auto-removed on mod unload. */
  registerToolbarButton?(def: ToolbarButtonDef): Disposable;
  /** Open a URL in the user's default browser. */
  openUrl(url: string): Promise<void>;
  /** Open the editor's native Keyboard Shortcuts dialog (Help → Keyboard Shortcuts…).
   *  Pass an `actionId` (see `KeybindsCtx`) to open already scrolled to that row and
   *  listening for a keypress, as if the user had clicked it — e.g. from a toast's
   *  "Assign shortcut" button. Omit it to just open the plain list. */
  openKeyboardShortcuts?(actionId?: string): void;
  /** Inject UI into a **named extension point inside built-in editor UI** — a
   *  checkbox in the fog dialog, a field in the Tileset Editor, a button in an
   *  event command form. See `ModSlotId` for the slots and their payloads.
   *
   *  ```js
   *  ctx.ui.registerSlot("fog.config", (host, slot) => {
   *    const label = document.createElement("label");
   *    label.textContent = "My option";
   *    host.appendChild(label);
   *    return () => label.remove();          // optional cleanup
   *  });
   *  ```
   *
   *  Pass `{ replace: true }` to hide the slot's built-in content and render
   *  only yours — that is how a read-only readout becomes an editable input. */
  registerSlot?(slot: ModSlotId | string, render: ModSlotRenderer, opts?: ModSlotOptions): Disposable;
  /** Take over any element of built-in editor UI that matches a CSS selector —
   *  now **and every one mounted later**, so a dialog opened later is decorated
   *  the same as one already open. Unlike `registerSlot` this needs no
   *  extension point in the editor, so it reaches anywhere.
   *
   *  ```js
   *  // A checkbox in every fog dialog
   *  ctx.ui.decorate(".fc-popup .fc-actions", (el) => {
   *    const row = document.createElement("label");
   *    row.innerHTML = "<input type='checkbox'> My option";
   *    el.before(row);
   *    return () => row.remove();          // optional cleanup
   *  });
   *
   *  // Turn a read-only readout into an input
   *  ctx.ui.decorate(".properties-panel .prop-value", (el) => {
   *    const input = document.createElement("input");
   *    input.value = el.textContent ?? "";
   *    el.replaceWith(input);
   *  });
   *  ```
   *
   *  `[data-ms-part]` (`dialog`, `menubar`, `toolbar`, `statusbar`,
   *  `panel-header`, `canvas`) is a **stable** contract shared with the theme
   *  system. Component class names work too, but they are internal and can
   *  change between releases. */
  decorate?(selector: string, apply: ModDecorator): Disposable;
}

/** Runs once per element matching a `ui.decorate` selector. Return a cleanup to
 *  run when the element is removed or the mod unloads. */
export type ModDecorator = (el: HTMLElement, info: { selector: string }) => void | (() => void);

// ============================================================================
// UI extension points (slots)
// ============================================================================

/** Built-in slot ids. `event.command.form.<code>` also exists, one per RMXP
 *  command code — `"event.command.form.101"` is the Show Text form. */
export type ModSlotId =
  /** Edit Fog / Panorama / layer-group popup, above the footer.
   *  data: `{ groupKey, mapId, layerId }` */
  | "fog.config"
  /** Tileset Editor, under the selected tile's properties.
   *  data: `{ tilesetId, tileId }` */
  | "tileset.editor.tile"
  /** Every event command parameter form, above the footer.
   *  data: `{ code, parameters, setParameter(index, value) }` */
  | "event.command.form"
  /** Properties panel body — wraps the built-in rows, so `replace` swaps them.
   *  data: `{ mapId, x, y, tileId }` */
  | "properties.panel";

export interface ModSlotHost {
  /** The slot this render call is for. */
  slot: string;
  /** The slot's live payload. **Call it every time** — one host element is
   *  reused across re-renders, so a cached value goes stale. */
  data(): Record<string, unknown>;
  /** Runs whenever the payload changes. Returns an unsubscribe. */
  onUpdate(fn: () => void): () => void;
}

/** Renders into `host`. Return a cleanup to run when the slot goes away. */
export type ModSlotRenderer = (host: HTMLElement, slot: ModSlotHost) => void | (() => void);

export interface ModSlotOptions {
  /** Hide the slot's built-in content and show only this mod's. */
  replace?: boolean;
  /** Sort order among a slot's registrations (default 0). */
  order?: number;
}

export interface ContextMenuItemDef {
  label: string;
  action?: () => void;
  disabled?: boolean;
  separator?: boolean;
  submenu?: ContextMenuItemDef[];
}

// ============================================================================
// Context menu registration
// ============================================================================

export type ContextMenuContext =
  | "map-tile"           // right-click on map canvas (tile mode)
  | "map-event"          // right-click on map canvas (event mode)
  | "tile-palette"       // right-click on tile palette (main tiles)
  | "tile-palette-extra" // right-click on extra autotiles
  | "layer"              // right-click on layer panel
  | "map-tree"           // right-click on map tree
  | "event-editor";      // right-click on event command list

export interface ContextMenuInfo {
  mapId?: number;
  tileX?: number;
  tileY?: number;
  tileId?: number;
  layerIndex?: number;
  eventId?: number;
  mapName?: string;
  layerName?: string;
  autotileName?: string;
}

export interface ContextMenuRegistration {
  context: ContextMenuContext;
  label: string;
  handler: (info: ContextMenuInfo) => void;
  isEnabled?: (info: ContextMenuInfo) => boolean;
  /** When set, the item is placed inside an existing submenu with this label. */
  parentMenu?: string;
}

export interface OverlayDef {
  id: string;
  render(ctx: CanvasRenderingContext2D, info: {
    mapId: number;
    tileSize: number;
    zoom: number;
    viewportX: number;
    viewportY: number;
    canvasWidth: number;
    canvasHeight: number;
  }): void;
  /** z-order. Higher = drawn later (on top). Default 0. */
  zOrder?: number;
}

export interface BusCtx {
  on<E extends EventName>(event: E, fn: (payload: EventMap[E]) => void | Promise<CancellableResult | void>): Disposable;
  off<E extends EventName>(event: E, fn: (payload: EventMap[E]) => void | Promise<CancellableResult | void>): void;
  emit<E extends EventName>(event: E, payload: EventMap[E]): void;
}

export interface FsCtx {
  /** Read a file inside the mod's own folder. */
  readModFile(relPath: string): Promise<string>;
  /** Read a file inside the mod's own folder as raw bytes (images, fonts). */
  readModFileBytes(relPath: string): Promise<Uint8Array>;
  /** Write a file inside the mod's own folder. Permission: fs.mod. */
  writeModFile(relPath: string, content: string): Promise<void>;
  /** Read a project asset by path relative to gameRoot. Permission: fs.project. */
  readProjectFile(relPath: string): Promise<string>;
  /** Write a project file. Permission: fs.write.project. */
  writeProjectFile(relPath: string, content: string): Promise<void>;
  /** Read a project file as raw bytes (images, audio). Permission: fs.project. Added in API 1.0.5. */
  readProjectFileBytes(relPath: string): Promise<Uint8Array>;
  /**
   * Write raw bytes to a project file (images, audio), replacing it atomically.
   * The parent directory must exist: create it with `projectMkdir` first.
   * Permission: fs.write.project. Added in API 1.0.5.
   */
  writeProjectFileBytes(relPath: string, data: Uint8Array): Promise<void>;
  /**
   * Delete a project file. Rejects directories and missing files.
   * Permission: fs.write.project. Added in API 1.0.5.
   */
  removeProjectFile(relPath: string): Promise<void>;
  /**
   * Delete a project directory. Without `recursive: true` it only deletes an
   * empty directory. Refuses the project root and its top-level folders
   * (`Data`, `Graphics`, `Plugins`…); delete what is inside them instead.
   * Permission: fs.write.project. Added in API 1.0.5.
   */
  removeProjectDir(relPath: string, opts?: { recursive?: boolean }): Promise<void>;
  /** Check if a file or directory exists in mod folder. */
  exists(relPath: string): Promise<boolean>;
  /** List directory contents in mod folder. Returns entry names. */
  listDir(relPath: string): Promise<string[]>;
  /** Create a directory (and parents) in mod folder. Permission: fs.mod. */
  mkdir(relPath: string): Promise<void>;
  /** Check if a file or directory exists in project folder. Permission: fs.project. */
  projectExists(relPath: string): Promise<boolean>;
  /** List directory contents in project folder. Returns entry names. Permission: fs.project. */
  listProjectDir(relPath: string): Promise<string[]>;
  /** Create a directory (and parents) in project folder. Permission: fs.write.project. */
  projectMkdir(relPath: string): Promise<void>;
}

export interface StorageCtx {
  get<T = unknown>(key: string, fallback?: T): Promise<T | undefined>;
  set<T = unknown>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
  keys(): Promise<string[]>;
}

/**
 * OS text clipboard. This is the system clipboard shared with every other
 * application — distinct from the tile clipboard on `ctx.map.getClipboard()`,
 * which only holds copied map tiles. Reads return whatever raw text the OS
 * clipboard currently holds (which may be a copy made by another app).
 */
export interface ClipboardCtx {
  /** Read the OS text clipboard. Resolves to null when empty or unavailable. */
  readText(): Promise<string | null>;
  /** Write plain text to the OS text clipboard. */
  writeText(text: string): Promise<void>;
}

export interface LogCtx {
  info(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
  debug(...args: unknown[]): void;
}

export interface LifecycleCtx {
  onActivate(fn: () => void | Promise<void>): Disposable;
  onDeactivate(fn: () => void | Promise<void>): Disposable;
  onMapLoad(fn: (mapId: number) => void | Promise<void>): Disposable;
  onSave(fn: (mapId: number) => void | Promise<void>): Disposable;
  /** React to tool switches. */
  onToolChange(fn: (toolId: string) => void): Disposable;
  /** React to layer switches on any open map. */
  onLayerChange(fn: (mapId: number, layerIndex: number) => void): Disposable;

  /** React to undo operations. */
  onUndo?(fn: (mapId: number, label: string) => void): Disposable;
  /** React to redo operations. */
  onRedo?(fn: (mapId: number, label: string) => void): Disposable;
  /** React to brush property changes (size, rotation, flip, color). */
  onBrushChange?(fn: (props: { size: number; rotation: number; flipH: boolean; flipV: boolean; opacity: number; hue: number; saturation: number; lighting: number }) => void): Disposable;
  /** React to tileset palette changes or reloads. */
  onTilesetChange?(fn: (tilesetId: number, reason: "selected" | "edited" | "reloaded") => void): Disposable;
}

export interface StatsCtx {
  /** Read-only snapshot of global (lifetime) stats. */
  global(): GlobalStatsSnapshot;
  /** Read-only snapshot of current project stats. Null if no project open. */
  project(): ProjectStatsSnapshot | null;
  /** Combined snapshot of both global and project stats. */
  all(): CombinedStatsSnapshot;
  /** Get a single built-in global stat by key name. */
  getGlobalStat(key: GlobalStatKey): number | string;
  /** Get a single built-in project stat by key name. Null if no project. */
  getProjectStat(key: ProjectStatKey): number | string | null;
  /** Get a custom stat value from global stats. Returns defaultValue (0) if not set. */
  getCustomGlobal(key: string, defaultValue?: number): number;
  /** Get a custom stat value from project stats. Returns defaultValue (0) if not set or no project. */
  getCustomProject(key: string, defaultValue?: number): number;
  /** Set a custom stat value on global stats. Overwrites existing value. */
  setCustomGlobal(key: string, value: number): void;
  /** Set a custom stat value on project stats. No-op if no project open. */
  setCustomProject(key: string, value: number): void;
  /** Increment a custom global stat by amount (default 1). Returns new value. */
  incrementCustomGlobal(key: string, amount?: number): number;
  /** Increment a custom project stat by amount (default 1). Returns new value, or 0 if no project. */
  incrementCustomProject(key: string, amount?: number): number;
  /** Register display metadata for a custom stat. Values still use setCustomGlobal/setCustomProject. */
  registerStat(def: { id: string; name: string; description?: string; category: string; scope: "global" | "project"; format?: "number" | "time" | "date" }): void;
  /** Subscribe to periodic stats updates (~60s). */
  onStatsChanged(fn: (global: GlobalStatsSnapshot, project: ProjectStatsSnapshot | null) => void): Disposable;
}

// ============================================================================
// Keybinds context
// ============================================================================

export interface KeybindInfo {
  actionId: string;
  label: string;
  category: string;
  key: string;
  defaultKey: string;
  isCustom: boolean;
}

export interface KeybindsCtx {
  list(): KeybindInfo[];
  get(actionId: string): KeybindInfo | null;
  set(actionId: string, key: string): string | null;
  reset(actionId: string): void;
  onChanged(cb: (actionId: string, oldKey: string, newKey: string) => void): Disposable;
}

// ============================================================================
// Internationalization (i18n)
// ============================================================================

/** A runtime locale entry, as shown in View → Language. */
export interface LocaleInfo {
  /** Locale code (e.g. `"en"`, `"es"`, or a mod's `"fr"`). */
  code: string;
  /** Display name shown in the language menu (e.g. `"Français"`). */
  name: string;
}

/**
 * Translation + locale control for mods. Two tiers:
 *
 * - **Tier 1 — translate your own strings.** Register per-locale dictionaries
 *   for your mod's UI with {@link addTranslations}, then resolve them with the
 *   scoped {@link t}. Keys are your English source strings (same gettext
 *   convention as the app). Lookup order: your mod's dict for the current
 *   locale → the app dictionary → the source string.
 *
 * - **Tier 2 — localize the whole app.** {@link registerLocale} adds a complete
 *   new locale (it appears in View → Language and overlays the app's `t()`), and
 *   {@link addTranslations} on an existing code (or `registerLocale` reusing a
 *   built-in code) patches/overrides that locale's app strings. Mod entries win
 *   over built-ins for app strings; among mods, the later registration wins.
 *
 * Every registration is disposed on mod unload / hot-reload — after unload the
 * mod's dictionaries are gone and, if the mod provided the active locale, the
 * editor reverts to its detected default (and switches back automatically when
 * the mod re-registers, e.g. across a hot reload).
 */
export interface I18nCtx {
  /**
   * Register/merge a dictionary for this mod (Tier 1 — the mod's own strings).
   * Keys are the English source strings; values are the translations for
   * `locale`. Calling again for the same locale merges. The returned
   * {@link Disposable} removes exactly the keys this call added.
   */
  addTranslations(locale: string, dict: Record<string, string>): Disposable;

  /**
   * Translate `source` using this mod's own dicts for the current locale,
   * falling back to the app dictionary, then to `source` itself. `{name}`
   * placeholders in the result are substituted from `vars` after lookup.
   */
  t(source: string, vars?: Record<string, string | number>): string;

  /** The active locale code. */
  getLocale(): string;

  /** The current runtime locale list (built-ins + mod-registered). */
  locales(): LocaleInfo[];

  /**
   * Switch the active editor locale. Equivalent to choosing it in
   * View → Language. No-op if already active.
   */
  setLocale(code: string): void;

  /**
   * Register a complete runtime locale (Tier 2 — whole-app translation). The
   * locale appears in View → Language under `name` and its `dict` overlays the
   * app's `t()` lookup. Reusing a built-in `code` overrides that locale's app
   * strings. The returned {@link Disposable} removes the locale; if it was the
   * active locale, the editor reverts to its detected default.
   */
  registerLocale(loc: { code: string; name: string; dict: Record<string, string> }): Disposable;

  /**
   * Re-render hook for the active locale. The callback fires after a switch
   * with the new code. Mirrors the `"locale.changed"` bus event. Disposed on
   * unload.
   */
  onChanged(cb: (locale: string) => void): Disposable;
}

// ============================================================================
// Project data (read-only RPG record lists)
// ============================================================================

/** Minimal RPG Maker XP record exposed to mods. 1-indexed (id 0 reserved as nil). */
export interface PublicRpgRecord {
  id: number;
  name: string;
  /** Skills/Items/Weapons/Armors carry an icon graphic name. Empty otherwise. */
  iconName?: string;
}

/** Discriminator for record-list selectors. Mirrors the editor's `ProjectRecordKind`. */
export type PublicRecordKind =
  | "actor" | "class" | "skill" | "item" | "weapon" | "armor"
  | "enemy" | "troop" | "state" | "animation" | "common_event";

export interface ProjectDataCtx {
  /** All actors (1-indexed). Index 0 is `{ id:0, name:"" }`. */
  actors(): readonly PublicRpgRecord[];
  classes(): readonly PublicRpgRecord[];
  skills(): readonly PublicRpgRecord[];
  items(): readonly PublicRpgRecord[];
  weapons(): readonly PublicRpgRecord[];
  armors(): readonly PublicRpgRecord[];
  enemies(): readonly PublicRpgRecord[];
  troops(): readonly PublicRpgRecord[];
  states(): readonly PublicRpgRecord[];
  animations(): readonly PublicRpgRecord[];
  commonEvents(): readonly PublicRpgRecord[];
  /** Generic by kind. Returns `[]` if no project loaded. */
  records(kind: PublicRecordKind): readonly PublicRpgRecord[];
  /** Single record lookup. Returns `null` if not found. */
  getRecord(kind: PublicRecordKind, id: number): PublicRpgRecord | null;
  /** System.rxdata switch names indexed by id (0 unused). */
  switchNames(): readonly string[];
  /** System.rxdata variable names indexed by id (0 unused). */
  variableNames(): readonly string[];
  /** All maps from MapInfos.rxdata. */
  maps(): ReadonlyArray<{ id: number; name: string; parentId: number; order: number }>;
}

// ============================================================================
// Selectors (modal pickers usable by mods)
// ============================================================================

/** Common option overrides for picker dialogs. */
export interface SelectorOpts {
  /** Initial selected id. Defaults to 0 (first real record). */
  value?: number;
  /** Override dialog title. */
  title?: string;
}

/** Synthetic above-the-list entry for entity pickers (e.g. "Entire Party"). */
export interface SelectorExtra {
  id: number;
  label: string;
}

export interface EntityPickResult {
  id: number;
  name: string;
}

export interface AudioPickResult {
  /** Filename without extension. Empty string = (none). */
  name: string;
  /** 0-100. */
  volume: number;
  /** 50-150. */
  pitch: number;
}

/** Built-in optional property controls the graphic picker can show (`pickGraphic`
 *  `fields`). Each maps to a field on {@link GraphicPickResult}. */
export type GraphicField =
  | "hue" | "opacity" | "blend" | "direction" | "pattern" | "sheetCols" | "sheetRows";

/** A custom property control a mod can add to the graphic picker (`pickGraphic`
 *  `extraFields`). Its value comes back in {@link GraphicPickResult.extra}. */
export interface GraphicPickerField {
  /** Key the value is returned under in `result.extra`. */
  key: string;
  label: string;
  control: "number" | "range" | "select" | "checkbox";
  min?: number;
  max?: number;
  step?: number;
  /** Appended after the value readout for `range` (e.g. "°", "px"). */
  suffix?: string;
  /** Options for `select` (value is numeric). */
  options?: { value: number; label: string }[];
  default?: number;
}

export interface GraphicPickResult {
  /** Filename without extension. Empty string = (none). */
  name: string;
  /** 0-359 hue rotation degrees. */
  hue: number;
  // The following are present only when their `fields` entry was enabled.
  /** 0-255. */
  opacity?: number;
  /** 0 Normal / 1 Add / 2 Subtract. */
  blend?: number;
  /** RMXP direction (sheet row): `row*2` — 2 Down, 4 Left, 6 Right, 8 Up, 10+ for rows past 4. */
  direction?: number;
  /** Horizontal frame (column), 0-based. */
  pattern?: number;
  sheetCols?: number;
  sheetRows?: number;
  /** The picked tiles as a sub-rectangle in source pixels — present only when
   *  `allowTileSelect` was passed AND the chosen graphic was a tileset.
   *  `w`/`h` of 0 means the whole image. Always a whole number of 32px tiles. */
  srcRect?: { x: number; y: number; w: number; h: number };
  /** Values of any custom `extraFields`, keyed by field `key`. */
  extra?: Record<string, number>;
}

export interface KeyboardButtonPickResult {
  /** RMXP `Input.trigger?` numeric code. */
  code: number;
  label: string;
}

/** Audio category subfolder under `<gameRoot>/Audio/`. */
export type AudioCategory = "BGM" | "BGS" | "ME" | "SE";

/** Result of picking a coordinate on a map. */
export interface CoordinatePickResult {
  mapId: number;
  mapName: string;
  x: number;
  y: number;
}

export interface SelectorsCtx {
  // -- RPG record pickers (return record id or null if cancelled) --
  /** Pick an actor (1-indexed). */
  pickActor(opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;
  pickClass(opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;
  pickSkill(opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;
  pickItem(opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;
  pickWeapon(opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;
  pickArmor(opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;
  pickEnemy(opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;
  pickTroop(opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;
  pickState(opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;
  pickAnimation(opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;
  pickCommonEvent(opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;
  /** Generic record picker. */
  pickEntity(kind: PublicRecordKind, opts?: SelectorOpts & { extras?: SelectorExtra[] }): Promise<EntityPickResult | null>;

  // -- System pickers --
  /** Pick a global switch by id. List is taken from System.rxdata. */
  pickSwitch(opts?: SelectorOpts): Promise<EntityPickResult | null>;
  /** Pick a global variable by id. */
  pickVariable(opts?: SelectorOpts): Promise<EntityPickResult | null>;

  // -- Map / event / tileset pickers --
  /** Pick an event from the given map. `mapId` must be loaded. */
  pickEvent(mapId: number, opts?: SelectorOpts & { includePlayer?: boolean; includeThisEvent?: boolean }): Promise<EntityPickResult | null>;
  /** Pick a map from MapInfos.rxdata. */
  pickMap(opts?: SelectorOpts & { includeCurrentMap?: boolean }): Promise<EntityPickResult | null>;
  /** Pick a tileset from Tilesets.rxdata. Returns the full tileset info on success. */
  pickTileset(opts?: SelectorOpts): Promise<PublicTilesetInfo | null>;

  // -- File-backed pickers --
  /** Pick an audio file from `<gameRoot>/Audio/<category>/`. Includes volume + pitch. */
  pickAudio(category: AudioCategory, opts?: { initial?: AudioPickResult; title?: string }): Promise<AudioPickResult | null>;
  /** Pick an image from `<gameRoot>/Graphics/<subfolder>/` with optional hue rotation. */
  pickGraphic(subfolder: string, opts?: {
    initial?: GraphicPickResult;
    /** Built-in property controls to show. Default `["hue"]` when `showHue`, else none. */
    fields?: GraphicField[];
    /** Custom property controls; values return in `result.extra`. */
    extraFields?: GraphicPickerField[];
    /** Show the clickable character-sheet cell grid (pairs with `direction`/`pattern`). */
    showGrid?: boolean;
    /** Offer tile picking. It only engages once the chosen graphic is a TILESET
     *  (lives in `Graphics/Tilesets`): the preview then gains a tile grid and
     *  click/drag selects whole tiles, returned as `srcRect`. Any other graphic is
     *  unaffected. Needs the MakerStudio plugin in-game to have effect. */
    allowTileSelect?: boolean;
    /** Shorthand for `fields: ["hue"]`. Ignored when `fields` is given. */
    showHue?: boolean;
    title?: string;
  }): Promise<GraphicPickResult | null>;

  // -- Input pickers --
  /** Pick an RMXP `Input.trigger?` button (directional, action, modifier, F-key). */
  pickKeyboardButton(opts?: { value?: number }): Promise<KeyboardButtonPickResult | null>;

  // -- Map coordinate picker --
  /** Pick a tile coordinate on a map. Opens the LocationPicker dialog.
   *  Set `lockMap` to hide the map tree and constrain to one map
   *  (uses `initial.mapId` or the active map as fallback). */
  pickCoordinate(opts?: { initial?: CoordinatePickResult; lockMap?: boolean; title?: string }): Promise<CoordinatePickResult | null>;
}

// ============================================================================
// Installed mods / plugins (runtime registry queries)
// ============================================================================

/** A mod the editor currently knows about (read-only snapshot). */
export interface InstalledModInfo {
  /** Reverse-DNS id from the mod's manifest. */
  id: string;
  /** Display name. */
  name: string;
  /** Mod version (semver). */
  version: string;
  /** False if the user has disabled the mod in the Mod Manager. */
  enabled: boolean;
  /**
   * Load state:
   *   - "active"   — loaded and running.
   *   - "error"    — failed to activate.
   *   - "disabled" — present but switched off by the user.
   * Mods blocked before load (missing dependency, version block) are not listed.
   */
  status: "active" | "error" | "disabled";
  /** Where the mod was loaded from. */
  source: "project" | "global";
}

export interface ModsCtx {
  /** Every mod the editor knows about (all sources), including this one. */
  list(): InstalledModInfo[];
  /** Look up a single mod by id. Null if not installed. */
  get(id: string): InstalledModInfo | null;
  /** True if a mod with this id is installed (any status). */
  isInstalled(id: string): boolean;
  /** True if a mod with this id is installed and currently active. */
  isActive(id: string): boolean;
}

/** A plugin reference with an optional version constraint, from a meta.txt
 *  `Requires` / `Exact` / `Optional` field. */
export interface PluginRequirement {
  /** Referenced plugin's meta.txt `Name`. */
  name: string;
  /** Version constraint (minimum for `requires`, exact for `exact`), or null. */
  version: string | null;
}

/**
 * An Essentials plugin discovered under `<gameRoot>/Plugins/`, parsed from its
 * `meta.txt`. Mirrors the standard Essentials plugin metadata fields.
 */
export interface InstalledPluginInfo {
  /** `Name` field — the plugin's name. */
  name: string;
  /** `Version` field, or null if the plugin declares none. */
  version: string | null;
  /** `Essentials` field — compatible Essentials versions, e.g. ["19.1", "20"]. */
  essentials: string[];
  /** `Link` field — plugin homepage / download URL, or null. */
  link: string | null;
  /** `Credits` field — credited authors. */
  credits: string[];
  /** `Requires` entries — plugins needed at any version or a minimum. */
  requires: PluginRequirement[];
  /** `Exact` entries — plugins needed at an exact version. */
  exact: PluginRequirement[];
  /** `Optional` entries — plugins loaded before this one when installed. */
  optional: PluginRequirement[];
  /** `Conflicts` entries — incompatible plugins, by name. */
  conflicts: string[];
}

export interface PluginsCtx {
  /**
   * False on projects with no `Plugins/` directory (v16 / BES v5), where plugin
   * presence cannot be verified. When false, `list()` is empty and the other
   * queries always report "not installed".
   */
  available(): boolean;
  /** Every installed Essentials plugin. Empty when `available()` is false. */
  list(): InstalledPluginInfo[];
  /** Look up a single plugin by its meta.txt name. Null if not installed. */
  get(name: string): InstalledPluginInfo | null;
  /** True if a plugin with this name is installed. */
  isInstalled(name: string): boolean;
  /**
   * Re-scan `Plugins/` and update what `available`/`list`/`get`/`isInstalled`
   * return. The list is otherwise read once when mods load, so call this after
   * installing or removing a plugin. Does not re-check mods' plugin
   * dependencies. Added in API 1.0.5.
   */
  refresh(): Promise<void>;
}

// ============================================================================
// ModContext — the root facade passed to activate(ctx).
// ============================================================================

/**
 * A theme is CSS variables layered over one of the two built-in bases, plus
 * optional free-form CSS. Rules are scoped to the theme, so registering one
 * changes nothing until it is applied, and unloading the mod removes it.
 *
 * Beyond the variables, the app tags stable regions with `data-ms-part`
 * (`toolbar`, `menubar`, `statusbar`, `panel-header`, `dialog`, `canvas`) — a
 * theme can select those directly instead of app class names.
 */
/** The half of a theme that changes with the editor's Dark Mode toggle. */
export interface ModThemeVariant {
  vars?: Record<string, string>;
  css?: string;
  canvas?: ModThemeDef["canvas"];
}

export interface ModThemeDef {
  /** Unique across all mods; namespace it with your mod id. */
  id: string;
  /** Shown in View > Theme. */
  name: string;
  /**
   * Built-in palette everything not overridden falls back to. A theme that also
   * declares `dark` / `light` follows the Dark Mode toggle; one that doesn't
   * moves the toggle to `base` when it is applied.
   */
  base: "dark" | "light";
  /** CSS custom properties, with or without the leading `--`. Beyond the
   *  palette, `--ec-<category>` / `--ec-code-<code>` colour the event command
   *  list — see api-reference.md (Event command colours). */
  vars?: Record<string, string>;
  /** Extra CSS. A block with no selector of its own is folded into the theme's
   *  own `:root` scope. */
  css?: string;
  /**
   * Wallpaper for the map canvas. The renderer paints it itself, over the
   * cleared canvas and under the map — a theme does not have to make
   * `--canvas-bg` transparent (which stops the canvas clearing and smears on
   * pan) or register a z-ordered overlay to get a background behind the map.
   */
  canvas?: {
    /** Image URL or data URI. `ctx.theme.assetUrl()` turns a mod file into one. */
    image?: string;
    /** `cover` scales to fill; `tile` repeats at natural size. Default `cover`. */
    fit?: "cover" | "tile";
    /** 0-1, applied to the image only. Default 1. */
    opacity?: number;
  };
  /**
   * Per-scheme overrides on top of `vars` / `css` / `canvas`. What you declare
   * decides how the theme answers the editor's Dark Mode toggle:
   *
   * | Declared | Result |
   * |----------|--------|
   * | `dark` **and** `light` | one entry, two looks — follows the toggle |
   * | only one of them | that scheme is forced and the toggle is locked |
   * | neither | `base` is forced, same lock |
   *
   * A theme that only works in one scheme should say so, rather than let the
   * user flip to a half-styled counterpart.
   */
  dark?: ModThemeVariant;
  light?: ModThemeVariant;
}

export interface ThemeCtx {
  /** Add a theme to View > Theme. Returns a disposer; also removed on unload. */
  register(theme: ModThemeDef): () => void;
  /** Switch to a registered theme, or null for the built-in dark/light. */
  apply(id: string | null): void;
  /** Currently applied mod theme id, or null when a built-in one is active. */
  current(): string | null;
  /** Every registered mod theme, this mod's included. */
  list(): ModThemeDef[];
  /**
   * A file inside the mod folder as a `data:` URI, usable straight from theme
   * CSS or `canvas.image`. Themes cannot reference mod files by path — the app
   * page has no access to the project folder — so this is how a wallpaper or a
   * font gets in without hand-encoding it into the source.
   */
  assetUrl(relativePath: string): Promise<string>;
}

export interface ModContext {
  /** API version this context implements. */
  readonly apiVersion: string;
  /** This mod's manifest. Read-only copy. */
  readonly manifest: Readonly<ModManifest>;

  editor: EditorCtx;
  map: MapCtx;
  tileset: TilesetCtx;
  shadow: ShadowCtx;
  fog: FogCtx;
  /** Panorama layers — same surface as `fog`, beneath the tiles. */
  panorama: FogCtx;
  /** Custom graphic layer groups with mod-defined priorities. */
  layerGroups: LayerGroupsCtx;
  events: EventsCtx;
  tools: ToolsCtx;
  menu: MenuCtx;
  commands: CommandsCtx;
  ui: UiCtx;
  /** Editor themes contributed by this mod. */
  theme: ThemeCtx;
  bus: BusCtx;
  fs: FsCtx;
  storage: StorageCtx;
  /** OS text clipboard (system-wide). Not the tile clipboard — see `map.getClipboard()`. */
  clipboard: ClipboardCtx;
  log: LogCtx;
  lifecycle: LifecycleCtx;
  stats: StatsCtx;
  keybinds: KeybindsCtx;
  /** Translations + locale control: translate the mod's own strings (Tier 1)
   *  or register whole new locales for the entire app (Tier 2). */
  i18n: I18nCtx;
  /** Modal pickers that mount the editor's stock selector dialogs. */
  selectors: SelectorsCtx;
  /** Read-only access to project-wide RPG record lists (actors, items, …). */
  projectData: ProjectDataCtx;
  /** Query other installed mods (presence, status) at runtime. */
  mods: ModsCtx;
  /** Query installed Essentials plugins (under `<gameRoot>/Plugins/`) at runtime. */
  plugins: PluginsCtx;
  /** Teach the Game Simulator behaviour it does not have — Script commands
   *  above all. */
  simulator: SimulatorCtx;
}

// ============================================================================
// Simulator extensions
// ============================================================================

/** A character in the running simulation. Positions are tile coords. */
export interface SimCharacterView {
  /** -1 for the player, else the event id. */
  id: number;
  name: string;
  x: number;
  y: number;
  direction: 2 | 4 | 6 | 8;
  moving: boolean;
  erased: boolean;
  setPosition(x: number, y: number): void;
  setDirection(dir: 2 | 4 | 6 | 8): void;
  setTransparent(on: boolean): void;
  setThrough(on: boolean): void;
}

/** The running simulation, as a handler sees it. */
export interface SimApi {
  /** Sim frame counter. */
  frame: number;
  /** Event running the command — null for the main scenario, -1 for the player. */
  eventId: number | null;
  mapId: number;
  getSwitch(id: number): boolean;
  setSwitch(id: number, value: boolean): void;
  getVariable(id: number): number;
  setVariable(id: number, value: number): void;
  /** Self switch of `eventId` (defaults to the event running the command). */
  getSelfSwitch(letter: string, eventId?: number): boolean;
  setSelfSwitch(letter: string, value: boolean, eventId?: number): void;
  /** -1 player, 0 the event running the command, else an event id. */
  character(target: number): SimCharacterView | null;
  characters(): SimCharacterView[];
  /** Hold the interpreter for `frames` sim frames before the next command. */
  wait(frames: number): void;
  /** Show a message box, exactly as Show Text does. */
  showText(lines: string[]): void;
  /** Append a row to the simulator's log panel. */
  log(message: string, level?: "info" | "warn" | "unsupported"): void;
}

/** Runs a Script. Return a boolean to answer a Script conditional branch;
 *  return `null` to decline so the next handler (or the built-in "unsupported"
 *  path) takes it. Anything else counts as handled. */
export type SimScriptHandler = (script: string, api: SimApi) => boolean | void | null;

/** Runs an event command. Return `false` to decline and fall through. */
export type SimCommandHandler = (parameters: unknown[], api: SimApi) => boolean | void;

export interface SimulatorCtx {
  /**
   * Claim Script bodies the simulator cannot run: the Script command (355), a
   * move-route Script (move code 45) and a Script conditional branch (kind 12).
   *
   * `match` narrows what reaches the handler — a string matches scripts that
   * START with it, a RegExp is tested against the whole body, a predicate does
   * whatever you want. Omit it to see every script.
   *
   * ```js
   * ctx.simulator.registerScriptHandler("pbSetSwitch", (script, sim) => {
   *   const [, id, val] = script.match(/pbSetSwitch\((\d+),\s*(\w+)\)/) ?? [];
   *   if (!id) return null;                  // decline — not ours after all
   *   sim.setSwitch(Number(id), val === "true");
   * });
   * ```
   */
  registerScriptHandler(
    match: string | RegExp | ((script: string) => boolean) | undefined,
    handler: SimScriptHandler,
  ): Disposable;
  /** Implement (or override) an event command code in the simulator. Mod
   *  handlers run BEFORE the built-in implementation. */
  registerCommandHandler(code: number, handler: SimCommandHandler): Disposable;
}


// ============================================================================
// Mod module shape
// ============================================================================

export interface ModModule {
  /** Called once after the module loads. May be async. */
  activate(ctx: ModContext): void | Promise<void>;
  /** Optional — called before unload. May be async. */
  deactivate?(): void | Promise<void>;
}
