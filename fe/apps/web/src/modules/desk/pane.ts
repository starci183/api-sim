import type { PreviewPane } from "@/modules/types"

/**
 * What still stands over the phone once a job of the column was pressed: a drawer goes, for the form or the record it
 * changed is behind it; the phone opened over the whole window is the phone itself and stays.
 */
export const paneAfterJob = (pane: PreviewPane | null): PreviewPane | null => (pane === "zoom" ? pane : null)
