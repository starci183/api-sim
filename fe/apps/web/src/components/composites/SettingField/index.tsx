import { Button, CopyField, Input, Select, Stack, Switch } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"

/** The words a secret's two looks need. */
export interface SecretWords {
    readonly show: string
    readonly hide: string
    readonly copy: string
    readonly copied: string
    readonly copyError: string
}

/** One choice of a choice field. */
interface SettingFieldChoice {
    readonly id: string
    readonly label: string
}

/** One field of a vendor's settings form. */
type SettingFieldProps = {
    readonly id: string
    readonly kind: "text" | "secret" | "choice" | "toggle"
    readonly label: string
    readonly value: string
    readonly choices: ReadonlyArray<SettingFieldChoice>
    readonly secret: SecretWords
    /** A toggle's sentence, which a switch always carries. */
    readonly toggleHint: string
    readonly onChange: (value: string) => void
}

/** A text, a choice, a switch, or a test key that stays masked until it is asked for and can be copied. */
export const SettingField = (props: SettingFieldProps): ReactElement => {
    const [isShown, setIsShown] = useState(false)
    if (props.kind === "choice") {
        return (
            <Select
                label={props.label}
                options={[...props.choices]}
                value={props.value}
                onValueChange={(next) => props.onChange(next ?? "")}
            />
        )
    }
    if (props.kind === "toggle") {
        return (
            <Switch
                label={props.label}
                description={props.toggleHint}
                isSelected={props.value === "true"}
                onSelectedChange={(isSelected) => props.onChange(String(isSelected))}
            />
        )
    }
    const input = (
        <Input
            id={props.id}
            name={props.id}
            label={props.label}
            autoComplete="off"
            value={props.value}
            onValueChange={props.onChange}
        />
    )
    if (props.kind === "text") return input
    return (
        <Stack gap="inline" align="start">
            {isShown ? (
                input
            ) : (
                <CopyField
                    label={props.label}
                    masked
                    lastFour={props.value.slice(-4)}
                    onCopy={() => props.value}
                    copyLabel={props.secret.copy}
                    copiedLabel={props.secret.copied}
                    copyErrorLabel={props.secret.copyError}
                />
            )}
            <Button variant="link" onPress={() => setIsShown(!isShown)}>
                {isShown ? props.secret.hide : props.secret.show}
            </Button>
        </Stack>
    )
}
