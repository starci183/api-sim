import { Input, RadioGroup, Select, Switch } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { SimulationSettingField, WorkbenchChoice } from "@/modules/types"

/** The words of a key that stays hidden until it is asked for and can be copied. */
export interface SecretWords {
    readonly show: string
    readonly hide: string
    readonly copy: string
    readonly copied: string
}

/** One field of a vendor's settings form. */
type SettingFieldProps = {
    readonly id: string
    readonly kind: SimulationSettingField["kind"]
    readonly label: string
    /** What the value is for, or an empty string. */
    readonly hint: string
    readonly value: string
    readonly choices: ReadonlyArray<WorkbenchChoice>
    readonly secret: SecretWords
    readonly isLoading: boolean
    readonly onChange: (value: string) => void
}

/** The most choices that stand side by side. */
const MOST_BESIDE = 3

/** A text, a choice, a switch, or a test key behind dots. */
export const SettingField = (props: SettingFieldProps): ReactElement => {
    const { id, kind, label, value, isLoading, onChange } = props
    const hint = props.hint === "" ? {} : { description: props.hint }
    if (kind === "choice" && props.choices.length <= MOST_BESIDE) {
        return (
            <RadioGroup
                {...hint}
                label={label}
                options={props.choices.map((each) => ({ value: each.id, label: each.label }))}
                value={value}
                onValueChange={onChange}
                isLoading={isLoading}
            />
        )
    }
    if (kind === "choice") {
        return (
            <Select
                {...hint}
                label={label}
                options={props.choices}
                value={value}
                onValueChange={(next) => onChange(next ?? "")}
                isLoading={isLoading}
            />
        )
    }
    if (kind === "toggle") {
        return (
            <Switch
                label={label}
                description={props.hint}
                isSelected={value === "true"}
                onSelectedChange={(isSelected) => onChange(String(isSelected))}
                isLoading={isLoading}
            />
        )
    }
    const text = { ...hint, id, name: id, label, autoComplete: "off", value, onValueChange: onChange, isLoading }
    return kind === "secret" ? (
        <Input
            {...text}
            kind="password"
            revealLabel={props.secret.show}
            hideLabel={props.secret.hide}
            isCopyable
            copyLabel={props.secret.copy}
            copiedLabel={props.secret.copied}
        />
    ) : (
        <Input {...text} />
    )
}
