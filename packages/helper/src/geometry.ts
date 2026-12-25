/**
 * Skydive floating bar geometry.
 *
 * The helper window is a transparent, always-on-top strip pinned to the top of
 * the display work area. Two shapes share one horizontal dock (`left`, `center`,
 * `right`):
 *
 * Both modes share one stable 620px horizontal stage. Expanding therefore never
 * changes the window's x/width: the mark stays exactly on its dock anchor while the
 * glass capsule blooms into the input bar with CSS clip-path/transform motion. The
 * old 400→620 window jump made the mark jump with the native window and then slide
 * back through a CSS transition; keeping the stage fixed removes that double motion.
 *
 * The mark anchor is 16 + 252/2 = 142px from a side-docked edge (or the work-area
 * center). The 580px bar is centered in the same stage: 20px from either side, so a
 * left/right dock has a consistent 20px edge inset and the mark acts as the drop
 * origin above the bar. A conversation dropdown grows below the bar and is capped at
 * 42% of the work area.
 *
 * The legacy 40/48/56 indicator-size setting is preserved as three scale tiers
 * (70 / 86 / 102 px); 48 remains the default. 0.8.1: every tier is two thirds of the
 * first Skydive-bar release (104 / 128 / 152 px), i.e. one third smaller.
 */

export const INDICATOR_SIZES = [40, 48, 56] as const
export type IndicatorSize = (typeof INDICATOR_SIZES)[number]
export const DEFAULT_INDICATOR_SIZE: IndicatorSize = 48

/** Physical edge length of the mark for each stored indicator-size tier. */
export const INDICATOR_PIXELS: Record<IndicatorSize, number> = { 40: 70, 48: 86, 56: 102 }
/** Default mark size in DIP (the 48 tier). */
export const BALL_SIZE = INDICATOR_PIXELS[DEFAULT_INDICATOR_SIZE]

export const TOP_INSET = 10
export const DOCK_MARGIN = 16
/** Width of the glass capsule and the horizontal anchor slot (mark sits centered over it). */
export const CLUSTER_WIDTH = 252
export const CAPSULE_HEIGHT = 52
/**
 * Clear air between the mark's box and the capsule / input bar / hint below it.
 * 0.8.1: the capsule no longer tucks under the lower petals — mark, status capsule
 * text and the expanded conversation input are three separate, non-overlapping rows.
 */
export const CAPSULE_GAP = 12
/** Stable horizontal stage width for both collapsed and expanded modes. */
export const STAGE_WIDTH = 620
export const COLLAPSED_WINDOW_WIDTH = STAGE_WIDTH
export const COLLAPSED_WINDOW_HEIGHT = 210
export const EXPANDED_WINDOW_WIDTH = STAGE_WIDTH
export const INPUT_GAP = 10
export const EXPANDED_BOTTOM_INSET = 14
export const DROPDOWN_MAX_WORKAREA_RATIO = 0.42
export const DROPDOWN_MAX_HEIGHT = 560
/**
 * Window x is animated by the helper over this duration with easeOutCubic. The page
 * transitions the mark/capsule's relative `left` with the matching CSS curve, so
 * window translation and stage-relative motion sum to one continuous screen-space
 * glide from the drop point to the dock anchor.
 */
export const SNAP_DURATION_MS = 340
/** Quiet time with no task and no interaction before the bar curls up into its compact ball. */
export const IDLE_BALL_AFTER_MS = 3 * 60 * 1000
/** The idle floating ball is half the normal 86px mark (43px disc), per user request 2026-12-25. */
export const COMPACT_BALL_SCALE = 0.5
/** Transparent breathing room around the compact ball (5px each side → 53×53 window). */
export const COMPACT_BALL_PADDING = 5

export const PANEL_WIDTH = EXPANDED_WINDOW_WIDTH - 2 * (DOCK_MARGIN + 4)
export const PANEL_WINDOW_WIDTH = EXPANDED_WINDOW_WIDTH
export const BALL_WINDOW_WIDTH = COLLAPSED_WINDOW_WIDTH
export const BALL_WINDOW_HEIGHT = COLLAPSED_WINDOW_HEIGHT
export const PANEL_MAX_HEIGHT = DROPDOWN_MAX_HEIGHT
/** Kept for imports that still speak in terms of the old hover capsule. Hover no longer resizes the window. */
export const PILL_EXTRA_WIDTH = CLUSTER_WIDTH - BALL_SIZE
export const CHROME_INSET = DOCK_MARGIN

export type DockSide = 'left' | 'center' | 'right'
export type EdgeDockSide = 'left' | 'right'
export type LayoutMode = 'collapsed' | 'expanded'

/** Releasing the mark this close to the left/right work-area edge stores the widget as a side tab. */
export const EDGE_DOCK_TRIGGER = 28
/** Physical size of the flushed side tab (50% of the previous 46×86 tab, per user request). */
export const EDGE_DOCK_WIDTH = 23
export const EDGE_DOCK_HEIGHT = 43

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface DisplayPair {
  readonly bounds: Rect
  readonly workArea: Rect
}

/** A point in the same DIP space as window bounds (screen coordinates). */
export interface Point {
  readonly x: number
  readonly y: number
}

/** Ease-out cubic, identical to CSS cubic-bezier(0.215, 0.61, 0.355, 1). */
export function easeOutCubic(progress: number): number {
  const t = clamp(progress, 0, 1)
  return 1 - (1 - t) ** 3
}

export interface IndicatorLayout {
  readonly mode: LayoutMode
  readonly expanded: boolean
  /** True only while the bar is curled up as the tiny floating ball. */
  readonly compact?: boolean
  /** Present only while the widget is tucked into a vertical screen edge as a side tab. */
  readonly edgeDock?: EdgeDockSide
  /** Legacy flag from the hover-capsule layout; always false now (the capsule is always part of the bar). */
  readonly pill: boolean
  readonly dock: DockSide
  /** Mark left offset inside the window (px). */
  readonly indicatorLeft: number
  /** Window-relative x of the mark/cluster center (where the glass capsule sits). */
  readonly anchorX: number
  /** Mark top offset inside the window (px). */
  readonly indicatorTop: number
  /** Physical mark size (px). */
  readonly indicatorSize: number
  /** Top of the capsule / input bar inside the window (px). */
  readonly barTop: number
  /** Top of the conversation dropdown inside the window (px). */
  readonly panelTop: number
  /** Actual dropdown height inside the window (0 when the dropdown is closed). */
  readonly panelHeight: number
  /** Largest dropdown height that still fits inside 42% of the work area. */
  readonly panelMaxHeight: number
  readonly bounds: Rect
  /** Horizontal center of the work area. */
  readonly snapCenterX: number
  /** Screen-space x of the mark center. */
  readonly anchorCenterX: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

export function normalizeIndicatorSize(value: unknown): IndicatorSize {
  return value === 40 || value === 48 || value === 56 ? value : DEFAULT_INDICATOR_SIZE
}

export function indicatorPixelsFor(value: unknown): number {
  return INDICATOR_PIXELS[normalizeIndicatorSize(value)]
}

export function normalizeDock(value: unknown): DockSide {
  return value === 'left' || value === 'right' ? value : 'center'
}

/** Setting rule shared with the host: round and clamp to 1000–30000 ms, fallback 5000. */
export function normalizeAnnotationDurationMs(value: unknown, fallback = 5000): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(30000, Math.max(1000, Math.round(value)))
}

export function barTopFor(size: number = BALL_SIZE): number {
  return TOP_INSET + size + CAPSULE_GAP
}

/** Top of the conversation dropdown (bar top + bar height + gap). */
export function panelTopFor(size: number = BALL_SIZE): number {
  return barTopFor(size) + CAPSULE_HEIGHT + INPUT_GAP
}

/** Height of the expanded window when no dropdown is open. */
export function expandedBaseHeightFor(size: number = BALL_SIZE): number {
  return barTopFor(size) + CAPSULE_HEIGHT + EXPANDED_BOTTOM_INSET
}

/** Dropdown cap: 560px, 42% of the work area, and never past the bottom edge. */
export function panelMaxHeightFor(workArea: Rect, size: number = BALL_SIZE): number {
  const wanted = Math.min(DROPDOWN_MAX_HEIGHT, Math.floor(workArea.height * DROPDOWN_MAX_WORKAREA_RATIO))
  const available = workArea.height - panelTopFor(size) - EXPANDED_BOTTOM_INSET - 6
  return Math.max(1, Math.min(wanted, available))
}

/** Dropdown height for a requested content height, clamped to the layout cap. */
export function panelHeightFor(workArea: Rect, size: number = BALL_SIZE, requested = 0): number {
  const max = panelMaxHeightFor(workArea, size)
  if (typeof requested !== 'number' || !Number.isFinite(requested) || requested <= 0) return 0
  return Math.round(clamp(requested, 0, max))
}

/**
 * Snap to the nearest real dock anchor. Using the anchors themselves (rather than
 * fixed quarter-screen cutoffs) keeps each release close to where the mark was
 * dropped: on a 1920px display the boundaries are 551px and 1369px, so the mark
 * never crosses more than half the gap to an anchor. Side-dock anchors include the
 * same 16px chrome inset and 252px capsule slot as the settled layout.
 */
export function dockFromCenter(centerX: number, workArea: Rect): DockSide {
  const docks: readonly DockSide[] = ['left', 'center', 'right']
  let nearest: DockSide = 'center'
  let distance = Number.POSITIVE_INFINITY
  for (const dock of docks) {
    const next = Math.abs(centerX - anchorCenterForDock(dock, workArea))
    if (next < distance) {
      nearest = dock
      distance = next
    }
  }
  return nearest
}

/** Left edge of the 252px cluster slot inside a window of `windowWidth`. */
export function clusterLeftFor(dock: DockSide, windowWidth: number): number {
  if (dock === 'left') return DOCK_MARGIN
  if (dock === 'right') return windowWidth - DOCK_MARGIN - CLUSTER_WIDTH
  return Math.round((windowWidth - CLUSTER_WIDTH) / 2)
}

/** Mark left offset inside the window: centered over the cluster slot. */
export function indicatorLeftFor(dock: DockSide, windowWidth: number, logoSize: number = BALL_SIZE): number {
  return Math.round(clusterLeftFor(dock, windowWidth) + (CLUSTER_WIDTH - logoSize) / 2)
}

/** Screen-space x the mark center occupies for a dock on a work area. */
export function anchorCenterForDock(dock: DockSide, workArea: Rect): number {
  if (dock === 'left') return workArea.x + DOCK_MARGIN + CLUSTER_WIDTH / 2
  if (dock === 'right') return workArea.x + workArea.width - DOCK_MARGIN - CLUSTER_WIDTH / 2
  return workArea.x + workArea.width / 2
}

/** Default mark origin: top center of the given work area. */
export function defaultIndicatorOrigin(workArea: Rect, setting: unknown = DEFAULT_INDICATOR_SIZE): { x: number; y: number } {
  const px = indicatorPixelsFor(setting)
  return {
    x: Math.round(workArea.x + (workArea.width - px) / 2),
    y: workArea.y + TOP_INSET,
  }
}

function windowLeftFor(dock: DockSide, windowWidth: number, workArea: Rect): number {
  if (dock === 'left') return workArea.x
  if (dock === 'right') return Math.round(workArea.x + workArea.width - windowWidth)
  return Math.round(workArea.x + (workArea.width - windowWidth) / 2)
}

/**
 * Lay out the bar for a dock, mode and optional dropdown request. Everything is
 * relative to the display work area under the current window; the whole window
 * stays inside the work area and the mark anchor is a pure function of the dock.
 */
export function indicatorLayout(
  mode: LayoutMode,
  dock: DockSide,
  workArea: Rect,
  setting: unknown = DEFAULT_INDICATOR_SIZE,
  options: { dropdownHeight?: number } = {},
): IndicatorLayout {
  const size = indicatorPixelsFor(setting)
  const expanded = mode === 'expanded'
  const width = expanded ? EXPANDED_WINDOW_WIDTH : COLLAPSED_WINDOW_WIDTH
  const barTop = barTopFor(size)
  const panelTop = panelTopFor(size)
  const panelMaxHeight = panelMaxHeightFor(workArea, size)
  const panelHeight = expanded ? panelHeightFor(workArea, size, options.dropdownHeight ?? 0) : 0
  const height = expanded
    ? Math.max(expandedBaseHeightFor(size), panelHeight > 0 ? panelTop + panelHeight + EXPANDED_BOTTOM_INSET : 0)
    : Math.max(COLLAPSED_WINDOW_HEIGHT, barTop + CAPSULE_HEIGHT + 4)
  const x = windowLeftFor(dock, width, workArea)
  const indicatorLeft = indicatorLeftFor(dock, width, size)
  return {
    mode,
    expanded,
    pill: false,
    dock,
    indicatorLeft,
    anchorX: indicatorLeft + size / 2,
    indicatorTop: TOP_INSET,
    indicatorSize: size,
    barTop,
    panelTop,
    panelHeight,
    panelMaxHeight,
    bounds: { x, y: workArea.y, width, height },
    snapCenterX: workArea.x + workArea.width / 2,
    anchorCenterX: x + indicatorLeft + size / 2,
  }
}

/** Initial collapsed window on the top center of a work area. */
export function initialWindowBounds(workArea: Rect, setting: unknown = DEFAULT_INDICATOR_SIZE): Rect {
  return indicatorLayout('collapsed', 'center', workArea, setting).bounds
}

/** A collapsed layout safe to hand to the page before the real placement exists. */
export function collapsedLayout(workArea: Rect, setting: unknown = DEFAULT_INDICATOR_SIZE): IndicatorLayout {
  return indicatorLayout('collapsed', 'center', workArea, setting)
}

function center(bounds: Rect): Point {
  return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
}

type FloatingWindow = {
  getBounds(): Rect
  setBounds(bounds: Rect): void
  /** Optional native-window glide used for release snapping. */
  snapBounds?(bounds: Rect): void
}

/**
 * Owns the dock, layout mode, dropdown height and the horizontal drag gesture for
 * the single top bar window. The OS cursor stays authoritative (press/drag/end
 * receive DIP points from the main process); the renderer only sends signals.
 */
export class FloatingPlacement {
  private mode: LayoutMode = 'collapsed'
  private dock: DockSide = 'center'
  private size: IndicatorSize = DEFAULT_INDICATOR_SIZE
  private dropdownHeight = 0
  /** Screen position of the mark's top-left after a free drag. Undefined = dock default. */
  private freeOrigin: Point | undefined
  private compact = false
  private edgeDock: EdgeDockSide | undefined
  /** Cursor offset inside the mark, recorded at press and kept for the whole gesture. */
  private grab: Point | undefined
  private dragging = false
  private dragLayoutCache: IndicatorLayout | undefined

  constructor(
    private readonly window: FloatingWindow,
    private readonly displayAt: (point: Point) => DisplayPair,
    private readonly onDockChange?: (dock: DockSide) => void,
  ) {}

  private displayNow(point?: Point): DisplayPair {
    return this.displayAt(point ?? center(this.window.getBounds()))
  }

  private layoutFor(dock: DockSide, mode: LayoutMode, at?: Point): IndicatorLayout {
    const display = this.displayNow(at)
    const workArea = display.workArea
    let layout = indicatorLayout(mode, dock, workArea, this.size, {
      dropdownHeight: mode === 'expanded' ? this.dropdownHeight : 0,
    })
    if (this.compact) {
      // One small square window around the mark. The invisible margins stay transparent and
      // click-through, exactly like the collapsed stage; only the 43px disc is interactive.
      // Shrink about the mark's centre so the curled-up ball stays where the mark was.
      const markSize = layout.indicatorSize
      const size = Math.max(1, Math.round(markSize * COMPACT_BALL_SCALE))
      const side = size + 2 * COMPACT_BALL_PADDING
      // When the user free-dragged the mark, that anchor (not the dock default) is the
      // centre to shrink around. The freeOrigin block is skipped for compact state below.
      const anchorX = this.freeOrigin?.x ?? (layout.bounds.x + layout.indicatorLeft)
      const anchorY = this.freeOrigin?.y ?? (layout.bounds.y + layout.indicatorTop)
      const centerX = anchorX + markSize / 2
      const centerY = anchorY + markSize / 2
      const x = clamp(Math.round(centerX - side / 2), workArea.x, workArea.x + workArea.width - side)
      const y = clamp(Math.round(centerY - side / 2), workArea.y, workArea.y + workArea.height - side)
      layout = {
        ...layout,
        compact: true,
        indicatorLeft: COMPACT_BALL_PADDING,
        indicatorTop: COMPACT_BALL_PADDING,
        anchorX: COMPACT_BALL_PADDING + size / 2,
        barTop: 0,
        panelTop: 0,
        panelHeight: 0,
        panelMaxHeight: 0,
        bounds: { x, y, width: side, height: side },
        anchorCenterX: x + COMPACT_BALL_PADDING + size / 2,
      }
    }
    if (!this.compact && this.freeOrigin !== undefined) {
      // Free placement: keep the mark under the pointer anywhere in the work area. The
      // wide 620px stage may extend past a screen edge; the mark itself is always clamped
      // on-screen and stays fully visible and draggable.
      const size = layout.indicatorSize
      const maxX = workArea.x + workArea.width - layout.bounds.width
      const maxY = workArea.y + workArea.height - layout.bounds.height
      const x = clamp(this.freeOrigin.x - layout.indicatorLeft, workArea.x, maxX)
      const y = clamp(this.freeOrigin.y - layout.indicatorTop, workArea.y, maxY)
      const indicatorLeft = clamp(this.freeOrigin.x - x, 0, layout.bounds.width - size)
      const indicatorTop = clamp(this.freeOrigin.y - y, 0, layout.bounds.height - size)
      layout = {
        ...layout,
        indicatorLeft,
        indicatorTop,
        anchorX: indicatorLeft + size / 2,
        anchorCenterX: x + indicatorLeft + size / 2,
        bounds: { ...layout.bounds, x, y },
      }
    }
    if (this.edgeDock !== undefined) {
      // Side-dock: one small tab flush with the left or right screen edge. Keep its
      // vertical position near the dropped mark, clamped inside the work area.
      const anchor = this.freeOrigin ?? {
        x: layout.bounds.x + layout.indicatorLeft,
        y: layout.bounds.y + layout.indicatorTop,
      }
      const width = EDGE_DOCK_WIDTH
      const height = EDGE_DOCK_HEIGHT
      const desiredCenterY = anchor.y + layout.indicatorSize / 2
      const minY = workArea.y + COMPACT_BALL_PADDING
      const maxY = workArea.y + workArea.height - height - COMPACT_BALL_PADDING
      const y = clamp(Math.round(desiredCenterY - height / 2), minY, maxY)
      const x = this.edgeDock === 'left' ? workArea.x : workArea.x + workArea.width - width
      layout = {
        ...layout,
        edgeDock: this.edgeDock,
        compact: false,
        indicatorLeft: 0,
        indicatorTop: 0,
        anchorX: width / 2,
        anchorCenterX: x + width / 2,
        barTop: 0,
        panelTop: 0,
        panelHeight: 0,
        panelMaxHeight: 0,
        bounds: { x, y, width, height },
      }
    }
    return layout
  }

  private placeDock(dock: DockSide, mode: LayoutMode, snap = false): IndicatorLayout {
    const layout = this.layoutFor(dock, mode)
    this.mode = mode
    this.dock = dock
    this.dragLayoutCache = undefined
    if (snap && this.window.snapBounds) this.window.snapBounds(layout.bounds)
    else this.window.setBounds(layout.bounds)
    return layout
  }

  /** The layout as it stands now, without moving the window. */
  current(): IndicatorLayout {
    if (this.dragLayoutCache) return this.dragLayoutCache
    return this.layoutFor(this.dock, this.mode)
  }

  /** Indicator size setting (40/48/56): maps to 70/86/102 px around the same dock anchor. */
  setIndicatorSize(size: unknown): IndicatorLayout {
    const next = normalizeIndicatorSize(size)
    if (next === this.size) return this.current()
    this.size = next
    return this.placeDock(this.dock, this.mode)
  }

  /** Curl into (or wake from) the compact floating-ball presentation. */
  setCompact(compact: boolean): IndicatorLayout {
    if (this.compact === compact) return this.current()
    this.compact = compact
    this.dragLayoutCache = undefined
    const layout = this.layoutFor(this.dock, this.mode)
    if (this.window.snapBounds) this.window.snapBounds(layout.bounds)
    else this.window.setBounds(layout.bounds)
    return layout
  }

  isCompact(): boolean {
    return this.compact
  }

  isEdgeDocked(): boolean {
    return this.edgeDock !== undefined
  }

  /** Quick tuck from the open dialog: collapse and shrink straight into the idle ball. */
  tuck(): IndicatorLayout {
    this.dropdownHeight = 0
    this.mode = 'collapsed'
    this.compact = true
    this.dragLayoutCache = undefined
    const layout = this.layoutFor(this.dock, 'collapsed')
    if (this.window.snapBounds) this.window.snapBounds(layout.bounds)
    else this.window.setBounds(layout.bounds)
    return layout
  }

  /** Which side the side tab is attached to, if any (for persistence). */
  edgeSide(): EdgeDockSide | undefined {
    return this.edgeDock
  }

  /** Wake from idle-ball or side-tab rest; returns to the ordinary bar/dialog at the stored origin. */
  wakeFromCompact(): IndicatorLayout {
    const wasCompact = this.compact
    const wasEdge = this.edgeDock !== undefined
    if (!wasCompact && !wasEdge) return this.current()
    this.compact = false
    this.edgeDock = undefined
    this.dragLayoutCache = undefined
    const layout = this.layoutFor(this.dock, this.mode)
    if (this.window.snapBounds) this.window.snapBounds(layout.bounds)
    else this.window.setBounds(layout.bounds)
    if (wasEdge) this.onDockChange?.(this.dock)
    return layout
  }

  /** The persisted free anchor (mark top-left), if the user has dragged the bar. */
  origin(): Point | undefined {
    return this.freeOrigin === undefined ? undefined : { ...this.freeOrigin }
  }

  /** Restore a saved free anchor. Stale coordinates are clamped by layoutFor on use. */
  restoreOrigin(origin: Point | undefined): IndicatorLayout {
    this.freeOrigin = origin === undefined ? undefined : { x: origin.x, y: origin.y }
    if (this.freeOrigin === undefined) return this.current()
    const display = this.displayNow(this.freeOrigin)
    const work = display.workArea
    this.freeOrigin = {
      x: clamp(this.freeOrigin.x, work.x, work.x + work.width - indicatorPixelsFor(this.size)),
      y: clamp(this.freeOrigin.y, work.y, work.y + work.height - indicatorPixelsFor(this.size)),
    }
    const layout = this.layoutFor(this.dock, this.mode, this.freeOrigin)
    this.window.setBounds(layout.bounds)
    return layout
  }

  /** Restore a persisted side-tab dock after restoreOrigin supplied its vertical anchor. */
  restoreEdgeDock(side: unknown): IndicatorLayout {
    if (side !== 'left' && side !== 'right') return this.current()
    this.edgeDock = side
    this.dragLayoutCache = undefined
    const layout = this.layoutFor(this.dock, this.mode)
    this.window.setBounds(layout.bounds)
    return layout
  }

  /**
   * Enter/leave input mode. `height` (expanded only) is the measured dropdown height;
   * omitted keeps the current height while already expanded and resets to 0 on open.
   */
  setExpanded(expanded: boolean, height?: number): IndicatorLayout {
    let leftEdge = false
    if (this.edgeDock !== undefined) {
      this.edgeDock = undefined
      leftEdge = true
      this.dragLayoutCache = undefined
    }
    const wasExpanded = this.mode === 'expanded'
    if (expanded) {
      if (this.compact) this.compact = false
      if (!wasExpanded) this.dropdownHeight = 0
      if (typeof height === 'number' && Number.isFinite(height)) {
        const display = this.displayNow()
        this.dropdownHeight = panelHeightFor(display.workArea, indicatorPixelsFor(this.size), height)
      }
      // A compact-ball expansion is choreographed entirely in the renderer now:
      // the window snaps to its final (transparent) stage at once and the whale grows
      // with a single WAAPI scale around its centre. Cross-engine native-window +
      // CSS width/left transitions caused a visible wobble during the grow phase.
      const layout = this.placeDock(this.dock, 'expanded', leftEdge)
      if (leftEdge) this.onDockChange?.(this.dock)
      return layout
    }
    this.dropdownHeight = 0
    const layout = this.placeDock(this.dock, 'collapsed', wasExpanded)
    if (leftEdge) this.onDockChange?.(this.dock)
    return layout
  }

  /** Hover no longer reshapes the window; the capsule is always present inside the collapsed layout. */
  setPill(_pill: boolean): IndicatorLayout {
    return this.current()
  }

  /** Restore a persisted dock (startup) without treating it as a user drag. */
  restoreDock(dock: unknown): IndicatorLayout {
    this.freeOrigin = undefined
    return this.placeDock(normalizeDock(dock), this.mode)
  }

  /** Change dock directly (used by tests/tools); snaps the window to that edge/center. */
  setDock(dock: unknown): IndicatorLayout {
    const next = normalizeDock(dock)
    const changed = next !== this.dock
    this.freeOrigin = undefined
    const layout = this.placeDock(next, this.mode)
    if (changed) this.onDockChange?.(next)
    return layout
  }

  /** Pointer pressed on the mark or capsule: remember the grab offset from the mark origin. */
  press(cursor: Point): void {
    const layout = this.current()
    const bounds = this.window.getBounds()
    const originX = bounds.x + layout.indicatorLeft
    const originY = bounds.y + layout.indicatorTop
    this.grab = { x: cursor.x - originX, y: cursor.y - originY }
    this.dragging = false
  }

  /** The gesture passed the drag threshold; from here the bar follows the cursor. */
  beginDrag(): void {
    this.dragging = this.grab !== undefined
  }

  /** Follow the cursor anywhere in the display work area. No dock snapping on release. */
  dragTo(cursor: Point, _canDock = true): IndicatorLayout {
    if (!this.dragging || this.grab === undefined) return this.current()
    this.edgeDock = undefined
    const logoSize = indicatorPixelsFor(this.size)
    const workArea = this.displayNow(cursor).workArea
    this.freeOrigin = {
      x: clamp(Math.round(cursor.x - this.grab.x), workArea.x, workArea.x + workArea.width - logoSize),
      y: clamp(Math.round(cursor.y - this.grab.y), workArea.y, workArea.y + workArea.height - logoSize),
    }
    const layout = this.layoutFor(this.dock, this.mode, this.freeOrigin)
    this.dragLayoutCache = layout
    this.window.setBounds(layout.bounds)
    return layout
  }

  /** Release: keep the free position in both axes, then let the caller persist it. */
  async endDrag(cursor: Point, _canDock = true): Promise<IndicatorLayout> {
    const grab = this.grab
    const dragging = this.dragging
    this.grab = undefined
    this.dragging = false
    this.dragLayoutCache = undefined
    if (grab === undefined || !dragging) return this.current()
    const display = this.displayNow(cursor)
    const work = display.workArea
    const logoSize = indicatorPixelsFor(this.size)
    const released = this.freeOrigin ?? {
      x: clamp(Math.round(cursor.x - grab.x), work.x, work.x + work.width - logoSize),
      y: clamp(Math.round(cursor.y - grab.y), work.y, work.y + work.height - logoSize),
    }
    this.freeOrigin = released
    const nearLeft = released.x <= work.x + EDGE_DOCK_TRIGGER
    const nearRight = released.x + logoSize >= work.x + work.width - EDGE_DOCK_TRIGGER
    const edge: EdgeDockSide | undefined = nearLeft ? 'left' : nearRight ? 'right' : undefined
    this.edgeDock = edge
    this.dock = edge ?? dockFromCenter(released.x + logoSize / 2, work)
    this.dragLayoutCache = undefined
    const layout = this.layoutFor(this.dock, this.mode, released)
    this.window.setBounds(layout.bounds)
    this.onDockChange?.(this.dock)
    return layout
  }

  /** Re-clamp the active dock on the current display without starting a gesture. */
  async clamp(): Promise<IndicatorLayout> {
    return this.placeDock(this.dock, this.mode)
  }
}
