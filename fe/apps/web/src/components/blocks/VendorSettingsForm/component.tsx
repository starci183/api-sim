import { Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AccountCard } from "@/components/composites/AccountCard"
import { SetupEditor } from "@/components/composites/SetupEditor"
import { SetupRows } from "@/components/composites/SetupRows"
import { SideNote } from "@/components/frames/SideNote"
import type { AccountCardView, SetupEditorView, SetupEditorWords, SetupGroup } from "@/modules/types"

/** What the tab draws. */
export interface VendorSettingsFormView {
    readonly groups: ReadonlyArray<SetupGroup>
    readonly isLoading: boolean
    readonly editor: SetupEditorView | null
    readonly words: SetupEditorWords
    readonly isPending: boolean
    /** The small card of a vendor that declares an account, beside the lists. */
    readonly aside: AccountCardView | null
}

/** What the tab reports. */
export interface VendorSettingsFormActions {
    readonly press: (id: string) => void
    readonly toggle: (id: string, isOn: boolean) => void
    readonly pick: (id: string, choice: string) => void
    readonly change: (key: "value" | "number" | "holder", value: string) => void
    readonly file: (file: File) => void
    readonly remove: () => void
    readonly save: () => void
    readonly close: () => void
}

/** Props for {@link VendorSettingsFormBase}. */
export type VendorSettingsFormBaseProps = {
    readonly props: VendorSettingsFormView
    readonly on: VendorSettingsFormActions
}

const Lists = ({ props, on }: VendorSettingsFormBaseProps): ReactElement => (
    <Stack gap="section">
        {props.groups.map((group) => (
            <SetupRows
                key={group.id}
                group={group}
                isLoading={props.isLoading}
                onPress={on.press}
                onToggle={on.toggle}
                onPick={on.pick}
            />
        ))}
        <SetupEditor editor={props.editor} words={props.words} isPending={props.isPending} on={on} />
    </Stack>
)

const VendorSettingsFormFace = ({ props, on }: VendorSettingsFormBaseProps): ReactElement =>
    props.aside === null ? (
        <Lists props={props} on={on} />
    ) : (
        <SideNote main={<Lists props={props} on={on} />} side={<AccountCard card={props.aside} />} />
    )

/** One vendor set up by itself: what customers see there, then what connects the app. */
export const VendorSettingsFormBase = (props: VendorSettingsFormBaseProps): ReactElement => (
    <VendorSettingsFormFace {...props} />
)
