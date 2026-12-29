import { Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SetupEditor } from "@/components/composites/SetupEditor"
import { SetupRows } from "@/components/composites/SetupRows"
import type { SetupEditorView, SetupEditorWords, SetupGroup } from "@/modules/types"

/** What the tab draws. */
export interface VendorSettingsFormView {
    readonly groups: ReadonlyArray<SetupGroup>
    readonly isLoading: boolean
    readonly editor: SetupEditorView | null
    readonly words: SetupEditorWords
    readonly isPending: boolean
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

const VendorSettingsFormFace = ({ props, on }: VendorSettingsFormBaseProps): ReactElement => (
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

/** One vendor set up by itself: what customers see there, then what connects the app. */
export const VendorSettingsFormBase = (props: VendorSettingsFormBaseProps): ReactElement => (
    <VendorSettingsFormFace {...props} />
)
