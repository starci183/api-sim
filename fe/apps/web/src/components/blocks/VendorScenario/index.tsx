"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useIsBenchNarrow, useIsVendorDown, useVendorControls, useVendorView } from "@/hooks/sim"
import { mapSlot, useSlotLabels } from "@/hooks/slot"
import { VENDORS, type VendorId } from "@/modules/config"
import type { SimulationMode } from "@/modules/types"
import { VendorScenarioBase, type ScenarioNotice } from "./component"

const MODES: ReadonlyArray<SimulationMode> = ["normal", "duplicate", "slow", "error", "expired"]

/** The vendor whose behaviour is chosen. */
type VendorScenarioProps = {
    readonly vendor: VendorId
    /** Beside a phone the scenarios stand in one closed field, whatever the width of the page. */
    readonly isCompact?: boolean
    /** A preview keeps the field in its head and the warning with what the app received; both together where left out. */
    readonly part?: "field" | "warning"
}

/** The words a change that was refused or that spoiled a key is said with. */
interface NoticeWords {
    readonly t: ReturnType<typeof useTranslations<"workbench.scenario">>
    readonly general: ReturnType<typeof useTranslations<"app.toast">>
}

/** What is said under the field once: the change was refused, or what the chosen scenario has done already. */
const noticeOf = (
    id: VendorId,
    controls: ReturnType<typeof useVendorControls>,
    { t, general }: NoticeWords,
): ScenarioNotice | null => {
    if (controls.problem !== null) {
        return { tone: "negative", title: t("failed"), description: controls.problem.message || general("defaultHint") }
    }
    if (!controls.isSpoiled) return null
    // Meta alone keeps a ready token in its settings, and that one has no refresh
    const description = t(id === "meta" ? "spoiledMeta" : "spoiled", { vendor: VENDORS[id].company })
    return { tone: "informative", title: t("spoiledTitle"), description }
}

/** The scenario one simulated vendor plays. */
export const VendorScenario = (props: VendorScenarioProps): ReactElement | null => {
    const t = useTranslations("workbench.scenario")
    const modes = useTranslations("app.modes")
    const general = useTranslations("app.toast")
    const labelsOf = useSlotLabels()
    const isDown = useIsVendorDown(props.vendor)
    const { view } = useVendorView(props.vendor)
    const isPageNarrow = useIsBenchNarrow()
    const isNarrow = props.isCompact === true || isPageNarrow
    const controls = useVendorControls(props.vendor)
    const vendor = VENDORS[props.vendor].company
    // a vendor with no API has nothing to behave or keep time with
    if (isDown || view?.hasApi === false) return null
    return (
        <VendorScenarioBase
            props={{
                words: {
                    label: t("label", { vendor }),
                    previous: t("previous"),
                    next: t("next"),
                    scope: t("scope"),
                    errorKind: t("errorKind"),
                    restore: t("restore"),
                },
                current: mapSlot(controls.slot, ({ mode, scope, errorKind }) => ({
                    mode,
                    warning:
                        mode === "normal"
                            ? null
                            : {
                                  title: t(`modes.${mode}.title`),
                                  description: t(`modes.${mode}.description`, { vendor }),
                                  scope,
                                  errorKind: mode === "error" ? errorKind : "",
                              },
                })),
                labels: labelsOf(""),
                modes: MODES.map((id) => ({ id, label: modes(id) })),
                scopes: [
                    { id: "once", label: t("once") },
                    { id: "keep", label: t("keep") },
                ],
                errorKinds: [
                    { id: "before", label: t("before") },
                    { id: "after", label: t("after") },
                ],
                notice: noticeOf(props.vendor, controls, { t, general }),
                isFolded: isNarrow || controls.slot.isLoading === true,
                isNarrow,
                part: props.part,
            }}
            on={{
                mode: (value) => {
                    const next = MODES.find((each) => each === value)
                    if (next !== undefined) controls.setMode(next)
                },
                scope: (value) => controls.setScope(value === "keep" ? "keep" : "once"),
                errorKind: (value) => controls.setErrorKind(value === "after" ? "after" : "before"),
                restore: () => controls.setMode("normal"),
                retry: controls.reload,
            }}
        />
    )
}
