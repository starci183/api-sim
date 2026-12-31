import { Accordion, AlertDialog, Section, Stack, type ActOutcome } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import { SetupEditor } from "@/components/composites/SetupEditor"
import { SetupFields, type SetupFieldsActions } from "@/components/frames/SetupFields"
import { SetupRows } from "@/components/composites/SetupRows"
import { SetupWebhook, type SetupWebhookWords } from "@/components/composites/SetupWebhook"
import type { VendorId } from "@/modules/config"
import type {
    SetupDrafts,
    SetupEditorView,
    SetupEditorWords,
    SetupGroup,
    SetupPictureFault,
    SetupTab,
} from "@/modules/types"

/** The words of the tab. */
export interface VendorSettingsFormWords extends SetupEditorWords, SetupWebhookWords {
    /** The heading over the address the vendor calls. */
    readonly hooks: string
    /** The heading over what the app is given to call the vendor, or over the keys that are only kept. */
    readonly keys: string
    readonly keysHint: string
    readonly options: string
    /** Names the closed parts as a group. */
    readonly parts: string
    /** How the way from the vendor to the app stands, and that the app may call the vendor, for a reader who sees no line. */
    readonly hooked: string
    readonly reaches: string
}

/** The two ends of the ways between a vendor and the app. */
export interface VendorSettingsEnds {
    readonly vendorName: string
    readonly shopName: string
    /** True while the vendor reaches the app. */
    readonly isHooked: boolean
    /** Null for a vendor the app is given nothing to call. */
    readonly isCalled: boolean
}

/** What the tab draws. */
export interface VendorSettingsFormView {
    readonly vendor: VendorId
    /** `connect`: the way to the app and its keys. `more`: what customers see and what is seldom changed, closed. */
    readonly part: "connect" | "more"
    readonly tab: SetupTab
    readonly drafts: SetupDrafts
    readonly isLoading: boolean
    /** False for a vendor that gives the app no key, once that is known. */
    readonly hasKeys: boolean
    readonly editor: SetupEditorView | null
    readonly fault: SetupPictureFault | null
    /** True while the question about a bank account to delete is open. */
    readonly isAsking: boolean
    readonly words: VendorSettingsFormWords
    readonly ends: VendorSettingsEnds
    readonly isPending: boolean
}

/** What the tab reports. */
export interface VendorSettingsFormActions extends SetupFieldsActions {
    readonly change: (key: "value" | "number" | "holder", value: string) => void
    readonly confirmRemove: () => Promise<ActOutcome>
    readonly cancelRemove: () => void
    readonly saveDialog: () => void
    readonly close: () => void
}

/** Props for {@link VendorSettingsFormBase}. */
export type VendorSettingsFormBaseProps = {
    readonly props: VendorSettingsFormView
    readonly on: VendorSettingsFormActions
}

type FieldsProps = VendorSettingsFormBaseProps & { readonly group: SetupGroup; readonly isBeside?: boolean }

const Fields = ({ props, on, group, isBeside }: FieldsProps): ReactElement => (
    <SetupFields
        group={group}
        drafts={props.drafts}
        words={props.words}
        fault={props.fault}
        isPending={props.isPending}
        on={on}
        {...(isBeside === true ? { isBeside } : {})}
    />
)

/** The vendor and the app as the two ends of a way. */
const endsOf = (vendor: VendorId, ends: VendorSettingsEnds) => ({
    vendor: { name: ends.vendorName, logo: <VendorLogo vendor={vendor} size={20} /> },
    app: { name: ends.shopName },
})

/** The address the vendor calls the app at, then what the app is given to call the vendor. */
const Connect = ({ props, on }: VendorSettingsFormBaseProps): ReactElement => {
    const { words, tab, ends } = props
    const { vendor, app } = endsOf(props.vendor, ends)
    // the app may call a vendor that has an address for it; keys that are only kept join nothing
    const called = ends.isCalled ? { connection: { from: app, to: vendor, isOpen: true, label: words.reaches } } : {}
    const keys = (
        <Section
            title={words.keys}
            // read before the fields it is about, so it stands under the title
            description={words.keysHint}
            isLoading={props.isLoading}
            {...called}
        >
            <Fields props={props} on={on} group={{ id: "keys", title: words.keys, rows: tab.keys }} isBeside />
        </Section>
    )
    return (
        <Stack gap="section">
            {tab.webhook === undefined ? null : (
                <Section
                    title={words.hooks}
                    connection={{ from: vendor, to: app, isOpen: ends.isHooked, label: words.hooked }}
                >
                    <SetupWebhook
                        row={tab.webhook}
                        draft={props.drafts[tab.webhook.id]}
                        words={words}
                        isPending={props.isPending}
                        onEdit={on.edit}
                        onSave={on.save}
                    />
                </Section>
            )}
            {props.hasKeys ? keys : null}
        </Stack>
    )
}

/** What a closed part holds, by the names of its first values. */
const summaryOf = (group: SetupGroup): string =>
    group.rows
        .slice(0, 2)
        .map((row) => row.title)
        .join(", ")

/** What customers see of the shop and the rest, each closed under what it holds; the bank accounts stand open. */
const More = ({ props, on }: VendorSettingsFormBaseProps): ReactElement => {
    const { words, tab } = props
    const options = { id: "options", title: words.options, rows: tab.options }
    const folded = [...tab.groups.filter((group) => group.id !== "bank"), options]
    return (
        <Stack gap="row">
            {tab.groups
                .filter((group) => group.id === "bank")
                .map((group) => (
                    <SetupRows
                        key={group.id}
                        group={group}
                        isLoading={props.isLoading}
                        words={words}
                        fault={props.fault}
                        isPending={props.isPending}
                        on={on}
                    />
                ))}
            {folded.some((group) => group.rows.length > 0) ? (
                <Accordion
                    label={words.parts}
                    headingLevel={2}
                    allowsMultipleExpanded
                    items={folded
                        .filter((group) => group.rows.length > 0)
                        .map((group) => ({
                            id: group.id,
                            title: group.title,
                            summary: summaryOf(group),
                            content: <Fields props={props} on={on} group={group} />,
                        }))}
                />
            ) : null}
            <SetupEditor
                editor={props.editor}
                words={words}
                isPending={props.isPending}
                on={{ change: on.change, save: on.saveDialog, close: on.close }}
            />
            <AlertDialog
                title={words.removeAccountAsk}
                description={words.removeAccountHint}
                tone="negative"
                confirmLabel={words.removeAccount}
                cancelLabel={words.cancel}
                isOpen={props.isAsking}
                onOpenChange={(isOpen) => (isOpen ? undefined : on.cancelRemove())}
                onConfirm={on.confirmRemove}
            />
        </Stack>
    )
}

const VendorSettingsFormFace = (props: VendorSettingsFormBaseProps): ReactElement =>
    props.props.part === "connect" ? <Connect {...props} /> : <More {...props} />

/** One vendor set up by itself: what connects the app, then what customers see there. */
export const VendorSettingsFormBase = (props: VendorSettingsFormBaseProps): ReactElement => (
    <VendorSettingsFormFace {...props} />
)
