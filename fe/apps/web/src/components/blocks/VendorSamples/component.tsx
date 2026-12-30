import {
    CodeBlock,
    CopyField,
    DescriptionList,
    Grid,
    Section,
    Stack,
    SurfaceCard,
    Tabs,
    Text,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { VendorId } from "@/modules/config"

/** One vendor to choose. */
export interface VendorTab {
    readonly id: VendorId
    readonly label: string
}

/** The words of the card and what the chosen vendor shows. */
export interface VendorSamplesView {
    readonly label: string
    readonly tabsLabel: string
    readonly moreLabel: string
    readonly remainingLabels: ReadonlyArray<string>
    readonly previousLabel: string
    readonly nextLabel: string
    readonly tabs: ReadonlyArray<VendorTab>
    readonly selected: string
    readonly canTerm: string
    readonly can: string
    readonly addressTerm: string
    readonly address: string
    readonly copyLabel: string
    readonly copiedLabel: string
    readonly copyErrorLabel: string
    readonly received: string
    readonly code: string
}

/** What the card reports. */
export interface VendorSamplesActions {
    readonly select: (id: string) => void
}

/** Props for {@link VendorSamplesBase}. */
export type VendorSamplesBaseProps = {
    readonly props: VendorSamplesView
    readonly on: VendorSamplesActions
}

const PANEL_ID = "vendor-sample"

const VendorSamplesView = ({ props, on }: VendorSamplesBaseProps): ReactElement => (
    <div id="webhook-samples">
        <Section title={props.label}>
            <Tabs
                label={props.tabsLabel}
                items={props.tabs.map((tab) => ({ ...tab, leading: <VendorLogo vendor={tab.id} /> }))}
                selectedKey={props.selected}
                onSelect={on.select}
                panelId={PANEL_ID}
                kind="views"
                overflowLabel={props.moreLabel}
                moreLabel={(count) => props.remainingLabels[count] ?? props.moreLabel}
                labelVisibility="always"
                scrollPreviousLabel={props.previousLabel}
                scrollNextLabel={props.nextLabel}
            />
            <div id={PANEL_ID} role="tabpanel" aria-label={props.tabs.find((tab) => tab.id === props.selected)?.label}>
                <SurfaceCard ariaLabel={props.label}>
                    <Grid
                        kind="pair"
                        relation="equal"
                        leading={
                            <Stack gap="section">
                                <DescriptionList
                                    layout="stacked"
                                    items={[{ id: "can", term: props.canTerm, description: props.can }]}
                                />
                                <CopyField
                                    label={props.addressTerm}
                                    value={props.address}
                                    copyLabel={props.copyLabel}
                                    copiedLabel={props.copiedLabel}
                                    copyErrorLabel={props.copyErrorLabel}
                                />
                            </Stack>
                        }
                        trailing={
                            <Stack gap="row">
                                <Text role="caption" tone="muted">
                                    {props.received}
                                </Text>
                                <CodeBlock
                                    code={props.code}
                                    label={props.received}
                                    copyable={false}
                                    lineNumbers={false}
                                />
                            </Stack>
                        }
                    />
                </SurfaceCard>
            </div>
        </Section>
    </div>
)

/** The vendors as tabs: what can be tested, the address to call and one webhook the app would receive. */
export const VendorSamplesBase = (props: VendorSamplesBaseProps): ReactElement => <VendorSamplesView {...props} />
