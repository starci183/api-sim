import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ZALO_MAP } from "./classNames"

/** The picture over a sent place: some streets and the foot of a pin, the same for every place. It is no map of anywhere. */
export const ZaloMap = (): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg viewBox="0 0 246 137" width="246" height="137" aria-hidden="true" focusable="false">
            <rect className={ZALO_MAP.ground} width="246" height="137" />
            <path className={ZALO_MAP.street} d="M0 34h246M0 100h246M54 0v137M190 0v137" />
            <path className={ZALO_MAP.road} d="M0 131L246 12" />
            <rect className={ZALO_MAP.park} x="66" y="46" width="24" height="42" rx="3" />
            <path className={ZALO_MAP.pin} d="M123 78l-7-16h14z" />
        </svg>
    </Fragment>
)
