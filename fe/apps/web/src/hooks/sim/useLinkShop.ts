"use client"

import { useSearchParams } from "next/navigation"

/** The shop a sign-in or permission link names (`&shop=`), whatever the switch shows; absent for the first one. */
export const useLinkShop = (): string | undefined => useSearchParams().get("shop") ?? undefined
