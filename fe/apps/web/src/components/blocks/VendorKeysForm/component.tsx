import { Button, Form, Stack, SurfaceCard } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SettingField, type SecretWords } from "@/components/composites/SettingField"
import { SlotView } from "@/components/composites/SlotView"
import type { DataSlot, SimulationSettingField, SlotLabels } from "@/modules/types"
import { NARROW_CLASS_NAME } from "./classNames"

/** One of the two fields. */
export interface KeyField {
    readonly key: string
    readonly kind: SimulationSettingField["kind"]
    readonly label: string
    readonly value: string
}

/** What the form draws. */
export interface VendorKeysFormView {
    readonly title: string
    readonly save: string
    readonly secret: SecretWords
    readonly data: DataSlot<ReadonlyArray<KeyField>>
    readonly labels: SlotLabels
    readonly isPending: boolean
}

/** What the form reports. */
export interface VendorKeysFormActions {
    readonly field: (key: string, value: string) => void
    readonly submit: () => void
    readonly retry: () => void
}

/** Props for {@link VendorKeysFormBase}. */
export type VendorKeysFormBaseProps = {
    readonly props: VendorKeysFormView
    readonly on: VendorKeysFormActions
}

const boneField = (key: string): KeyField => ({ key, kind: "text", label: key, value: "" })

const PLACEHOLDER: ReadonlyArray<KeyField> = [boneField("apiKeyId"), boneField("apiKeySecret")]

type FilledProps = VendorKeysFormBaseProps & { readonly fields: ReadonlyArray<KeyField>; readonly isLoading: boolean }

const Filled = ({ fields, isLoading, props, on }: FilledProps): ReactElement => (
    <Form label={props.title} onSubmit={on.submit} validationBehavior="aria" isLoading={isLoading}>
        <SurfaceCard label={props.title}>
            <Stack gap="row">
                {fields.map((field) => (
                    <SettingField
                        key={field.key}
                        id={`setting-${field.key}`}
                        kind={field.kind}
                        label={field.label}
                        hint=""
                        value={field.value}
                        choices={[]}
                        secret={props.secret}
                        isLoading={isLoading}
                        onChange={(value) => on.field(field.key, value)}
                    />
                ))}
            </Stack>
        </SurfaceCard>
        <Stack gap="row" align="start">
            <Button variant="primary" type="submit" width="fill-narrow" isPending={props.isPending}>
                {props.save}
            </Button>
        </Stack>
    </Form>
)

const VendorKeysFormView = ({ props, on }: VendorKeysFormBaseProps): ReactElement => (
    <div className={NARROW_CLASS_NAME}>
        <SlotView
            slot={props.data}
            placeholder={PLACEHOLDER}
            labels={props.labels}
            onRetry={on.retry}
            render={(fields, isLoading) => <Filled fields={fields} isLoading={isLoading} props={props} on={on} />}
        />
    </div>
)

/** The API key pair a shop keeps for a vendor. */
export const VendorKeysFormBase = (props: VendorKeysFormBaseProps): ReactElement => <VendorKeysFormView {...props} />
