"use client"

import { useGetSimViewerSwr } from "@/hooks/swr"

/** What the reader may do; nothing that changes everybody's simulator until the server has said so. */
export interface ViewerRights {
    readonly isOperator: boolean
    readonly isShared: boolean
}

/** What the reader may do in this simulator. */
export const useViewerRights = (): ViewerRights => {
    const { data } = useGetSimViewerSwr()
    return { isOperator: data?.isOperator === true, isShared: data?.isShared === true }
}
