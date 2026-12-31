import { Cluster, IconTile, PaneHeader, Stack, Tabs, type TabItem } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { VendorId } from "@/modules/config"

/** The two screens of a vendor. */
interface VendorHeadTabs {
    readonly label: string
    readonly items: ReadonlyArray<TabItem>
    readonly selectedKey: string | null
}

/** The vendor that is open. */
type VendorHeadProps = {
    readonly vendor: VendorId
    readonly title: string
    /** One line under the name; left out or empty, none is drawn. */
    readonly state?: string
    readonly tabs?: VendorHeadTabs
    /** A choice that changes everything below: before the tabs, and under them on a phone. */
    readonly control?: ReactNode
    /** A phone gives the tabs a line of their own. */
    readonly isPhone?: boolean
}

/** The one heading of a vendor's page: its logo beside its name, how it stands, and its tabs. */
export const VendorHead = (props: VendorHeadProps): ReactElement => {
    const tabs =
        props.tabs === undefined ? undefined : (
            <Tabs
                kind="filter"
                shape="pill"
                label={props.tabs.label}
                labelVisibility="always"
                items={props.tabs.items}
                selectedKey={props.tabs.selectedKey}
            />
        )
    const isUnder = props.isPhone === true
    const atEnd =
        props.control === undefined ? (
            tabs
        ) : (
            <Cluster gap="row">
                {props.control}
                {tabs}
            </Cluster>
        )
    const head = (
        <PaneHeader
            headingLevel={1}
            title={props.title}
            mark={<IconTile artwork={<VendorLogo vendor={props.vendor} size={20} />} />}
            {...(props.state === undefined || props.state === "" ? {} : { description: props.state })}
            {...(atEnd === undefined || isUnder ? {} : { actions: atEnd })}
        />
    )
    if (!isUnder || (tabs === undefined && props.control === undefined)) return head
    return (
        <Stack gap="row">
            {head}
            {tabs}
            {props.control}
        </Stack>
    )
}
