import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ZALO_MAP } from "./classNames"

/** The picture over a sent place: some streets and a pin, the same for every place. It is no map of anywhere. */
export const ZaloMap = (): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <svg viewBox="0 0 250 104" width="250" height="104" aria-hidden="true" focusable="false">
            <rect className={ZALO_MAP.ground} width="250" height="104" />
            <path className={ZALO_MAP.street} d="M0 30h250M0 78h250M58 0v104M186 0v104" />
            <path className={ZALO_MAP.road} d="M0 100L250 8" />
            <rect className={ZALO_MAP.park} x="72" y="42" width="34" height="22" rx="3" />
            <path className={ZALO_MAP.pin} d="M125 74c-14-15-19-22-19-31a19 19 0 0 1 38 0c0 9-5 16-19 31z" />
            <circle className={ZALO_MAP.eye} cx="125" cy="43" r="7" />
        </svg>
    </Fragment>
)
