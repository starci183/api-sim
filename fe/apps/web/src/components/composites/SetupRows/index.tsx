import { Avatar, Button, Cluster, Section, Select, Switch, type SectionRow } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { SetupGroup, SetupRow } from "@/modules/types"

/** One group of a tab. */
type SetupRowsProps = {
    readonly group: SetupGroup
    readonly isLoading: boolean
    /** A press of the row's command. */
    readonly onPress: (id: string) => void
    readonly onToggle: (id: string, isOn: boolean) => void
    readonly onPick: (id: string, choice: string) => void
}

const controlOf = (row: SetupRow, props: SetupRowsProps): ReactElement | null => {
    if (row.isOn !== undefined) {
        return (
            <Switch
                label={row.title}
                isLabelHidden
                kind="compact"
                isSelected={row.isOn}
                onSelectedChange={(isOn) => props.onToggle(row.id, isOn)}
            />
        )
    }
    if (row.options !== undefined) {
        return (
            <Select
                label={row.title}
                isLabelHidden
                options={row.options}
                value={row.value}
                onValueChange={(next) => props.onPick(row.id, next ?? "")}
            />
        )
    }
    if (row.picture === undefined) return null
    return (
        <Cluster gap="inline" align="center" wrap={false}>
            <Avatar name={row.title} isDecorative {...(row.picture === "" ? {} : { src: row.picture })} />
            <Button onPress={() => props.onPress(row.id)}>{row.command ?? ""}</Button>
        </Cluster>
    )
}

const itemOf = (row: SetupRow, props: SetupRowsProps): SectionRow => {
    const control = controlOf(row, props)
    const base = { id: row.id, title: row.title, description: row.options === undefined ? row.value : "" }
    if (control !== null) return { ...base, control }
    return row.command === undefined
        ? base
        : { ...base, action: { label: row.command, press: () => props.onPress(row.id) } }
}

/** A settings list: each row says the value and has one command at its end. */
export const SetupRows = (props: SetupRowsProps): ReactElement => (
    <Section
        kind="list"
        layout="settings"
        title={props.group.title}
        isLoading={props.isLoading}
        items={props.group.rows.map((row) => itemOf(row, props))}
        empty={null}
    />
)
