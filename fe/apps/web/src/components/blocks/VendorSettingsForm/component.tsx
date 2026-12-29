import { Alert, Button, Form, Input, Section, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SettingField, type SecretWords } from "@/components/composites/SettingField"
import { SlotView } from "@/components/composites/SlotView"
import type { DataSlot, SimulationSettingField, SlotLabels } from "@/modules/types"

/** One choice of a field. */
export interface SettingsChoice {
    readonly id: string
    readonly label: string
}

/** One field as the form draws it. */
export interface SettingsFormField {
    readonly key: string
    readonly kind: SimulationSettingField["kind"]
    readonly label: string
    readonly value: string
    readonly choices: ReadonlyArray<SettingsChoice>
}

/** The words of the settings form. */
export interface VendorSettingsWords {
    readonly title: string
    readonly webhookLabel: string
    readonly webhookHint: string
    readonly webhookError: string
    readonly save: string
    readonly saved: string
    readonly toggleHint: string
    readonly secret: SecretWords
}

/** What the form holds once the vendor's view is read. */
export interface SettingsFormData {
    readonly webhookUrl: string
    readonly fields: ReadonlyArray<SettingsFormField>
}

/** What the settings form draws. */
export interface VendorSettingsFormView {
    readonly words: VendorSettingsWords
    readonly data: DataSlot<SettingsFormData>
    readonly labels: SlotLabels
    readonly isPending: boolean
    readonly isSaved: boolean
    readonly problem: string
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

const PLACEHOLDER: SettingsFormData = { webhookUrl: "", fields: [] }

/** What the fields draw. */
interface FieldsProps extends VendorSettingsFormBaseProps {
    readonly data: SettingsFormData
}

const Fields = ({ data, props, on }: FieldsProps): ReactElement => (
    <Form label={props.words.title} onSubmit={on.submit}>
        <Stack gap="row" measure="form">
            <Input
                id="webhook-url"
                name="webhookUrl"
                label={props.words.webhookLabel}
                description={props.words.webhookHint}
                autoComplete="off"
                value={data.webhookUrl}
                onValueChange={on.webhook}
                {...(props.words.webhookError === ""
                    ? {}
                    : { errorMessage: props.words.webhookError, isInvalid: true })}
            />
            {data.fields.map((field) => (
                <SettingField
                    key={field.key}
                    id={`setting-${field.key}`}
                    kind={field.kind}
                    label={field.label}
                    value={field.value}
                    choices={field.choices}
                    secret={props.words.secret}
                    toggleHint={props.words.toggleHint}
                    onChange={(value) => on.field(field.key, value)}
                />
            ))}
            {props.problem === "" ? null : <Alert tone="negative" title={props.problem} />}
            <Stack gap="inline" align="start">
                <Button variant="primary" type="submit" isPending={props.isPending}>
                    {props.words.save}
                </Button>
                {props.isSaved ? <Text tone="success">{props.words.saved}</Text> : null}
            </Stack>
        </Stack>
    </Form>
)

const VendorSettingsFormView = ({ props, on }: VendorSettingsFormBaseProps): ReactElement => (
    <Section title={props.words.title}>
        <SlotView
            slot={props.data}
            placeholder={PLACEHOLDER}
            labels={props.labels}
            onRetry={on.retry}
            render={(data) => <Fields data={data} props={props} on={on} />}
        />
    </Section>
)

/** The webhook address and the test values of one vendor. */
export const VendorSettingsFormBase = (props: VendorSettingsFormBaseProps): ReactElement => (
    <VendorSettingsFormView {...props} />
)
