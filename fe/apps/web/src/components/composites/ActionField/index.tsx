import {
    CheckboxGroup,
    FileButton,
    Input,
    NumberField,
    RadioGroup,
    Select,
    Switch,
    Textarea,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { ActionValue, WorkbenchField } from "@/modules/types"

/** The words of a field that no action gives. */
export interface ActionFieldWords {
    readonly placeholder: string
    readonly pictureButton: string
    readonly pictureChosen: string
    /** The hint of a switch that has none of its own. */
    readonly toggle: string
}

/** One field of an action. */
type ActionFieldProps = {
    readonly field: WorkbenchField
    readonly words: ActionFieldWords
    readonly isLoading: boolean
    readonly onChange: (value: ActionValue) => void
    readonly onPicture: (file: File) => void
}

const textIn = (value: ActionValue): string => (typeof value === "string" ? value : "")

/** What every look of a field is made from. */
interface FieldLook {
    readonly field: WorkbenchField
    readonly isLoading: boolean
}

/** What every look of a field takes. */
const sharedOf = ({ field, isLoading }: FieldLook) => ({
    name: field.name,
    label: field.label,
    isLoading,
    ...(field.hint === "" ? {} : { description: field.hint }),
    ...(field.error === "" ? {} : { errorMessage: field.error, isInvalid: true }),
})

const optionsIn = (field: WorkbenchField) => field.choices.map((choice) => ({ value: choice.id, label: choice.label }))

/** A field whose value changes as text or as a list. */
type TypedProps = FieldLook & { readonly onChange: (value: ActionValue) => void }

/** A field that is typed. */
const Typed = (props: TypedProps): ReactElement => {
    const { field, onChange } = props
    const value = textIn(field.value)
    if (field.look === "prose") {
        return <Textarea {...sharedOf(props)} rows={3} value={value} onValueChange={onChange} />
    }
    if (field.look === "number") {
        return (
            <NumberField
                {...sharedOf(props)}
                hideSteppers
                value={value === "" ? Number.NaN : Number(value)}
                onValueChange={(next) => onChange(Number.isNaN(next) ? "" : String(next))}
            />
        )
    }
    return (
        <Input
            {...sharedOf(props)}
            id={`act-${field.name}`}
            autoComplete="off"
            placeholder={field.placeholder}
            value={value}
            onValueChange={onChange}
        />
    )
}

type ListedProps = TypedProps & { readonly placeholder: string }

/** A field that is chosen from a list too long to stand open. */
const Listed = (props: ListedProps): ReactElement => {
    const { field, onChange } = props
    const value = textIn(field.value)
    return (
        <Select
            {...sharedOf(props)}
            placeholder={props.placeholder}
            options={field.choices}
            value={value === "" ? null : value}
            isDisabled={field.choices.length === 0}
            onValueChange={(next) => onChange(next ?? "")}
        />
    )
}

type ToggleProps = TypedProps & { readonly hint: string }

const Toggle = ({ field, hint, isLoading, onChange }: ToggleProps): ReactElement => (
    <Switch
        name={field.name}
        label={field.label}
        description={field.hint === "" ? hint : field.hint}
        isSelected={field.value === "true"}
        onSelectedChange={(isSelected) => onChange(String(isSelected))}
        isLoading={isLoading}
    />
)

type PictureProps = FieldLook & { readonly text: string; readonly onPicture: (file: File) => void }

const Picture = ({ field, text, isLoading, onPicture }: PictureProps): ReactElement => (
    <FileButton
        label={field.label}
        text={text}
        accept="image/jpeg,image/png"
        isLoading={isLoading}
        {...(field.hint === "" ? {} : { description: field.hint })}
        {...(field.error === "" ? {} : { errorMessage: field.error })}
        onFilesChange={([file]) => (file === undefined ? undefined : onPicture(file))}
    />
)

/** One field in the look its kind and its choices ask for. */
export const ActionField = (props: ActionFieldProps): ReactElement => {
    const { field, words, isLoading } = props
    switch (field.look) {
        case "text":
        case "prose":
        case "number":
            return <Typed field={field} isLoading={isLoading} onChange={props.onChange} />
        case "select":
            return (
                <Listed field={field} isLoading={isLoading} placeholder={words.placeholder} onChange={props.onChange} />
            )
        case "switch":
            return <Toggle field={field} isLoading={isLoading} hint={words.toggle} onChange={props.onChange} />
        case "picture":
            return (
                <Picture
                    field={field}
                    isLoading={isLoading}
                    text={field.value === "" ? words.pictureButton : words.pictureChosen}
                    onPicture={props.onPicture}
                />
            )
        case "segments":
        case "radios":
            return (
                <RadioGroup
                    {...sharedOf(props)}
                    orientation="horizontal"
                    options={optionsIn(field)}
                    value={textIn(field.value)}
                    onValueChange={props.onChange}
                />
            )
        case "ticks":
            return (
                <CheckboxGroup
                    {...sharedOf(props)}
                    options={optionsIn(field)}
                    value={typeof field.value === "string" ? [] : field.value}
                    onValueChange={props.onChange}
                />
            )
    }
}
