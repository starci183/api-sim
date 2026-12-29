import { Button, Form, Input, Stack, SurfaceCard } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SettingField, type SecretWords } from "@/components/composites/SettingField"
import { SlotView } from "@/components/composites/SlotView"
import type { DataSlot, SimulationSettingField, SlotLabels, WorkbenchChoice } from "@/modules/types"
import { NARROW_CLASS_NAME } from "./classNames"

/** One field as the form draws it. */
export interface SettingsFormField {
    readonly key: string
    readonly kind: SimulationSettingField["kind"]
    readonly label: string
    readonly hint: string
    readonly value: string
    readonly choices: ReadonlyArray<WorkbenchChoice>
}

/** The words of the settings form. */
export interface VendorSettingsWords {
    readonly form: string
    readonly webhook: string
    readonly api: string
    readonly address: string
    readonly addressHint: string
    readonly addressError: string
    readonly save: string
    readonly secret: SecretWords
}

/** What the form holds once the vendor's view is read. */
export interface SettingsFormData {
    /** Null when the vendor has no address field: the app registers its addresses by call. */
    readonly webhookUrl: string | null
    /** What goes with the webhooks the vendor sends. */
    readonly webhook: ReadonlyArray<SettingsFormField>
    /** What the app under test calls the vendor with. */
    readonly api: ReadonlyArray<SettingsFormField>
}

/** What the settings form draws. */
export interface VendorSettingsFormView {
    readonly words: VendorSettingsWords
    readonly data: DataSlot<SettingsFormData>
    readonly labels: SlotLabels
    readonly isPending: boolean
}

/** What the settings form reports. */
export interface VendorSettingsFormActions {
    readonly webhook: (value: string) => void
    readonly field: (key: string, value: string) => void
    readonly submit: () => void
    readonly retry: () => void
}

/** Props for {@link VendorSettingsFormBase}. */
export type VendorSettingsFormBaseProps = {
    readonly props: VendorSettingsFormView
    readonly on: VendorSettingsFormActions
}

const boneField = (key: string): SettingsFormField => ({
    key,
    kind: "text",
    label: key,
    hint: "",
    value: "",
    choices: [],
})

const PLACEHOLDER: SettingsFormData = {
    webhookUrl: "",
    webhook: [boneField("address"), boneField("secret")],
    api: [boneField("token")],
}

type FieldsProps = VendorSettingsFormBaseProps & {
    readonly fields: ReadonlyArray<SettingsFormField>
    readonly isLoading: boolean
}

const Fields = ({ fields, props, on, isLoading }: FieldsProps): ReactElement => (
    <Stack gap="row">
        {fields.map((field) => (
            <SettingField
                key={field.key}
                id={`setting-${field.key}`}
                kind={field.kind}
                label={field.label}
                hint={field.hint}
                value={field.value}
                choices={field.choices}
                secret={props.words.secret}
                isLoading={isLoading}
                onChange={(value) => on.field(field.key, value)}
            />
        ))}
    </Stack>
)

type AddressProps = VendorSettingsFormBaseProps & { readonly url: string; readonly isLoading: boolean }

/** Where the webhooks of a vendor with one address go. */
const Address = ({ url, isLoading, props, on }: AddressProps): ReactElement => (
    <Input
        id="webhook-url"
        name="webhookUrl"
        label={props.words.address}
        description={props.words.addressHint}
        autoComplete="off"
        value={url}
        onValueChange={on.webhook}
        isLoading={isLoading}
        {...(props.words.addressError === "" ? {} : { errorMessage: props.words.addressError, isInvalid: true })}
    />
)

type FilledProps = VendorSettingsFormBaseProps & { readonly data: SettingsFormData; readonly isLoading: boolean }

const Filled = ({ data, isLoading, props, on }: FilledProps): ReactElement => (
    <Form label={props.words.form} onSubmit={on.submit} validationBehavior="aria" isLoading={isLoading}>
        <SurfaceCard label={props.words.webhook}>
            <Stack gap="row">
                {data.webhookUrl === null ? null : (
                    <Address url={data.webhookUrl} isLoading={isLoading} props={props} on={on} />
                )}
                <Fields fields={data.webhook} props={props} on={on} isLoading={isLoading} />
            </Stack>
        </SurfaceCard>
        {data.api.length === 0 ? null : (
            <SurfaceCard label={props.words.api}>
                <Fields fields={data.api} props={props} on={on} isLoading={isLoading} />
            </SurfaceCard>
        )}
        <Stack gap="row" align="start">
            <Button variant="primary" type="submit" width="fill-narrow" isPending={props.isPending}>
                {props.words.save}
            </Button>
        </Stack>
    </Form>
)

const VendorSettingsFormView = ({ props, on }: VendorSettingsFormBaseProps): ReactElement => (
    <div className={NARROW_CLASS_NAME}>
        <SlotView
            slot={props.data}
            placeholder={PLACEHOLDER}
            labels={props.labels}
            onRetry={on.retry}
            render={(data, isLoading) => <Filled data={data} isLoading={isLoading} props={props} on={on} />}
        />
    </div>
)

/** Where the webhooks of one vendor go and how they are signed, and the test keys the app calls it with. */
export const VendorSettingsFormBase = (props: VendorSettingsFormBaseProps): ReactElement => (
    <VendorSettingsFormView {...props} />
)
