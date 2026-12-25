/**
 * Tiny, failure-tolerant persistence for the top bar's horizontal dock. The dock
 * is a presentation preference (left / center / right) kept beside the helper's
 * runtime files so a restart restores the corner the user chose.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync, unlinkSync } from 'node:fs'
import { dirname } from 'node:path'
import { normalizeDock, type DockSide, type EdgeDockSide, type Point } from './geometry.ts'

export const DOCK_STORE_NAME = 'widget-dock.json'

export function readStoredDock(file: string): DockSide {
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'))
    if (parsed !== null && typeof parsed === 'object') {
      return normalizeDock((parsed as { dock?: unknown }).dock)
    }
  } catch {
    // Missing or corrupt presentation state simply falls back to top-center.
  }
  return 'center'
}

/**
 * The optional free-drag anchor is the mark's screen top-left. A file written by an
 * older version only has `dock`; that still opens at the dock default.
 */
export function readStoredOrigin(file: string): Point | undefined {
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'))
    if (parsed !== null && typeof parsed === 'object') {
      const value = parsed as { x?: unknown; y?: unknown }
      if (typeof value.x === 'number' && Number.isFinite(value.x)
        && typeof value.y === 'number' && Number.isFinite(value.y)) {
        return { x: value.x, y: value.y }
      }
    }
  } catch {
    // Missing or corrupt presentation state falls back to the dock default.
  }
  return undefined
}

/** Optional side-tab state; absent for ordinary free placement. */
export function readStoredEdgeDock(file: string): EdgeDockSide | undefined {
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'))
    if (parsed !== null && typeof parsed === 'object') {
      const edge = (parsed as { edge?: unknown }).edge
      if (edge === 'left' || edge === 'right') return edge
    }
  } catch {
    // A missing or old file simply means "not tucked into a side edge".
  }
  return undefined
}

export function writeStoredDock(file: string, dock: DockSide, origin?: Point, edge?: EdgeDockSide): void {
  const tmp = `${file}.${process.pid}.tmp`
  try {
    mkdirSync(dirname(file), { recursive: true })
    const value: Record<string, unknown> = { dock: normalizeDock(dock) }
    if (origin !== undefined) {
      value.x = Math.round(origin.x)
      value.y = Math.round(origin.y)
    }
    if (edge === 'left' || edge === 'right') value.edge = edge
    writeFileSync(tmp, `${JSON.stringify(value)}\n`, 'utf8')
    renameSync(tmp, file)
  } catch {
    try { unlinkSync(tmp) } catch { /* nothing to clean */ }
  }
}
