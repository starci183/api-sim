import { CodeBlock, DescriptionList, Grid, Stack, SurfaceCard, Tabs, Text, type TabItem } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The words of the card and what the chosen vendor shows. */
export interface VendorSamplesView {
    readonly label: string
    readonly tabsLabel: string
    readonly previousLabel: string
    readonly nextLabel: string
    readonly tabs: ReadonlyArray<TabItem>
    readonly selected: string
    readonly canTerm: string
    readonly can: string
    readonly addressTerm: string
    readonly address: string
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
    <SurfaceCard ariaLabel={props.label}>
        <Stack gap="section">
            <Tabs
                label={props.tabsLabel}
                items={props.tabs}
                selectedKey={props.selected}
                onSelect={on.select}
                panelId={PANEL_ID}
                labelVisibility="always"
                scrollPreviousLabel={props.previousLabel}
                scrollNextLabel={props.nextLabel}
            />
            <div id={PANEL_ID} role="tabpanel" aria-label={props.tabs.find((tab) => tab.id === props.selected)?.label}>
                <Grid
                    kind="pair"
                    relation="equal"
                    leading={
                        <DescriptionList
                            layout="stacked"
                            items={[
                                { id: "can", term: props.canTerm, description: props.can },
                                { id: "address", term: props.addressTerm, description: props.address },
                            ]}
                        />
                    }
                    trailing={
                        <Stack gap="row">
                            <Text role="caption" tone="muted">
                                {props.received}
                            </Text>
                            <CodeBlock code={props.code} label={props.received} copyable={false} lineNumbers={false} />
                        </Stack>
                    }
                />
            </div>
        </Stack>
    </SurfaceCard>
)

/** The five vendors as tabs: what can be tested, the address to call and one webhook the app would receive. */
export const VendorSamplesBase = (props: VendorSamplesBaseProps): ReactElement => <VendorSamplesView {...props} />
