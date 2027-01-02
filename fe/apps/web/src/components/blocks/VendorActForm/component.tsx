import {
    Alert,
    Button,
    Cluster,
    Divider,
    DropdownMenu,
    Form,
    ListBox,
    RadioGroup,
    Select,
    Stack,
    Section,
    VisuallyHidden,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ActionField, type ActionFieldWords } from "@/components/composites/ActionField"
import { PersonLine } from "@/components/composites/PersonLine"
import { SlotView } from "@/components/composites/SlotView"
import type {
    ActionValue,
    DataSlot,
    SlotLabels,
    WorkbenchField,
    WorkbenchForm,
    WorkbenchOutcome,
    WorkbenchPerson,
} from "@/modules/types"
import { PAIR_CLASS_NAME } from "./classNames"

/** The words of the form that no action gives. */
export interface VendorActFormWords extends ActionFieldWords {
    readonly action: string
    readonly choosePerson: string
    /** What stands after it for a reader who hears the button and does not see the person beside it. */
    readonly choosePersonRest: string
}

/** What the form draws. */
export interface VendorActFormView {
    readonly words: VendorActFormWords
    readonly form: DataSlot<WorkbenchForm>
    readonly labels: SlotLabels
    readonly isPending: boolean
    readonly isPhone: boolean
    /** The actions as a list of lines, beside a desk. */
    readonly isList: boolean
    /** On the grey the send button is the quiet one: the accent button stands on the white only. */
    readonly isOnGrey: boolean
}

/** What the form reports. */
export interface VendorActFormActions {
    readonly choose: (actionId: string) => void
    readonly change: (name: string, value: ActionValue) => void
    readonly picture: (name: string, file: File) => void
    readonly person: (profileId: string) => void
    readonly send: () => void
    readonly retry: () => void
}

/** Props for {@link VendorActFormBase}. */
export type VendorActFormBaseProps = {
    readonly props: VendorActFormView
    readonly on: VendorActFormActions
}

type FilledProps = VendorActFormBaseProps & {
    readonly form: WorkbenchForm
    readonly isLoading: boolean
}

const boneField = (name: string, look: WorkbenchField["look"]): WorkbenchField => ({
    name,
    look,
    label: name,
    hint: "",
    placeholder: "",
    value: "",
    choices: [],
    error: "",
    minimum: undefined,
    maximum: undefined,
    maxLength: undefined,
})

/** The form drawn as bones: three fields and the send button. */
const PLACEHOLDER: WorkbenchForm = {
    actions: [],
    actionId: "",
    person: null,
    rows: [[boneField("first", "text")], [boneField("second", "text")], [boneField("third", "text")]],
    sendLabel: "send",
    outcome: null,
}

/** More actions than this fold into a list on a phone. */
const MOST_TILES_ON_PHONE = 6

type ActionsProps = VendorActFormBaseProps & { readonly form: WorkbenchForm }

/** What there is to do at this vendor; a vendor with one thing asks nothing. */
const Actions = ({ form, props, on }: ActionsProps): ReactElement | null => {
    if (form.actions.length < 2) return null
    if (props.isList) {
        return (
            <ListBox
                label={props.words.action}
                inset="panel"
                selectionMode="single"
                selectionIndicator="none"
                items={form.actions.map((each) => ({ id: each.id, label: each.label }))}
                selectedIds={[form.actionId]}
                onSelectionChange={([id]) => (id === undefined ? undefined : on.choose(id))}
            />
        )
    }
    if (props.isPhone && form.actions.length > MOST_TILES_ON_PHONE) {
        return (
            <Select
                label={props.words.action}
                options={form.actions}
                value={form.actionId}
                onValueChange={(next) => (next === null ? undefined : on.choose(next))}
            />
        )
    }
    return (
        <Stack gap="row">
            <RadioGroup
                label={props.words.action}
                // an empty detail asks the Grammar for tiles of one short name each
                options={form.actions.map((each) => ({ value: each.id, label: each.label, detail: "" }))}
                value={form.actionId}
                onValueChange={on.choose}
            />
            <Divider />
        </Stack>
    )
}

type PersonProps = {
    readonly person: WorkbenchPerson
    readonly label: string
    readonly labelRest: string
    readonly onChoose: (profileId: string) => void
}

/** Who does it, and changing to another person. */
const Person = (props: PersonProps): ReactElement => (
    <Cluster gap="row" justify="between" align="center" wrap={false}>
        <PersonLine name={props.person.name} caption={props.person.role} tone={props.person.tone} />
        <DropdownMenu
            trigger={
                <Button variant="link" endContent={<VisuallyHidden>{` ${props.labelRest}`}</VisuallyHidden>}>
                    {props.label}
                </Button>
            }
            placement="bottom end"
            entries={[
                {
                    kind: "section",
                    id: "people",
                    items: props.person.people.map((each) => ({ id: each.id, label: each.label })),
                    selection: {
                        mode: "single",
                        selectedIds: [props.person.id],
                        onChange: ([next]) => (next === undefined ? undefined : props.onChoose(next)),
                    },
                },
            ]}
        />
    </Cluster>
)

type RowProps = VendorActFormBaseProps & {
    readonly row: ReadonlyArray<WorkbenchField>
    readonly isLoading: boolean
}

/** One field, or two short ones side by side. */
const Row = ({ row, props, on, isLoading }: RowProps): ReactElement => {
    const fields = row.map((field) => (
        <ActionField
            key={field.name}
            field={field}
            words={props.words}
            isLoading={isLoading}
            onChange={(value) => on.change(field.name, value)}
            onPicture={(file) => on.picture(field.name, file)}
        />
    ))
    return row.length === 1 ? <Stack gap="row">{fields}</Stack> : <div className={PAIR_CLASS_NAME}>{fields}</div>
}

type OutcomeProps = { readonly outcome: WorkbenchOutcome }

/** What came of it when there is no webhook to look at. */
const Outcome = ({ outcome }: OutcomeProps): ReactElement => (
    <Alert
        tone={outcome.isLacking ? "cautionary" : "informative"}
        urgency="polite"
        title={outcome.title}
        description={outcome.description}
        {...(outcome.href === "" ? {} : { action: { label: outcome.hrefLabel, href: outcome.href } })}
    />
)

const Filled = ({ form, props, on, isLoading }: FilledProps): ReactElement => {
    return (
        <Form label={props.words.action} onSubmit={on.send} validationBehavior="aria" isLoading={isLoading}>
            <Stack gap="row">
                <Actions form={form} props={props} on={on} />
                {form.person === null ? null : (
                    <Person
                        person={form.person}
                        label={props.words.choosePerson}
                        labelRest={props.words.choosePersonRest}
                        onChoose={on.person}
                    />
                )}
                {form.rows.map((row) => (
                    <Row key={row[0]?.name} row={row} props={props} on={on} isLoading={isLoading} />
                ))}
                <Button
                    variant={props.isOnGrey ? "border" : "primary"}
                    type="submit"
                    width="fill"
                    isPending={props.isPending}
                    isLoading={isLoading}
                >
                    {form.sendLabel}
                </Button>
                {form.outcome === null ? null : <Outcome outcome={form.outcome} />}
            </Stack>
        </Form>
    )
}

const VendorActFormView = ({ props, on }: VendorActFormBaseProps): ReactElement => (
    <Section ariaLabel={props.words.action}>
        <SlotView
            slot={props.form}
            placeholder={PLACEHOLDER}
            labels={props.labels}
            onRetry={on.retry}
            render={(form, isLoading) => <Filled form={form} isLoading={isLoading} props={props} on={on} />}
        />
    </Section>
)

/** One thing an invented person does at the vendor: which, who, its fields and the button that carries its name. */
export const VendorActFormBase = (props: VendorActFormBaseProps): ReactElement => <VendorActFormView {...props} />
