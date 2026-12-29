"use client"

import type { ReactNode } from "react"
import { useStoryRun } from "@/hooks/sim"

/** What stands on a page of no vendor for as long as a story is on screen. */
type StoryBoardProps = { readonly board: ReactNode }

/** Shows the board of a playing story, and nothing while none is on screen. */
export const StoryBoard = (props: StoryBoardProps): ReactNode => (useStoryRun() === undefined ? null : props.board)
