/** The classes of one app; its tabs may need none of their own. */
interface HotelBarTabClasses {
    readonly tab?: string
    readonly badge: string
}

/** The tab and its count, in the classes of each vendor's app. */
export const HOTEL_BAR_TAB: Readonly<Record<"expedia" | "trip", HotelBarTabClasses>> = {
    expedia: { badge: "site-exp-desk__badge" },
    trip: { tab: "site-trip-desk__tab", badge: "site-trip-desk__badge" },
}
