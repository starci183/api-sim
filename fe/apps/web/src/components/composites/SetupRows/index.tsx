import { Avatar, Button, Cluster, FileButton, Section, Select, Switch, type ListRowData } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { SetupGroup, SetupPictureFault, SetupRow } from "@/modules/types"

/** The words of the commands a row keeps beside its main one. */
interface SetupRowsWords {
    readonly more: string
    readonly removePicture: string
    readonly removeAccount: string
}

/** What the rows report, each by the id of its row. */
export interface SetupRowsActions {
    /** A press of the row's command. */
    readonly press: (id: string) => void
    readonly toggle: (id: string, isOn: boolean) => void
    readonly pick: (id: string, choice: string) => void
    readonly file: (id: string, file: File) => void
    readonly remove: (id: string) => void
}

/** One group of a tab. */
type SetupRowsProps = {
    readonly group: SetupGroup
    readonly words: SetupRowsWords
    readonly fault: SetupPictureFault | null
    readonly isPending: boolean
    readonly on: SetupRowsActions
    /** Set where the heading already stands over the list. */
    readonly isHeadless?: boolean
    readonly isLoading: boolean
}

const controlOf = (row: SetupRow, props: SetupRowsProps): ReactElement | null => {
    if (row.isOn !== undefined) {
        return (
            <Switch
                label={row.title}
                isLabelHidden
                kind="compact"
                isSelected={row.isOn}
                onSelectedChange={(isOn) => props.on.toggle(row.id, isOn)}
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
                onValueChange={(next) => props.on.pick(row.id, next ?? "")}
            />
        )
    }
    if (row.picture === undefined) return null
    return (
        <Cluster gap="inline" align="center" wrap={false}>
            {row.picture === "" ? null : <Avatar name={row.title} isDecorative src={row.picture} />}
            {row.isRemovable === true ? (
                <Button variant="link" isDisabled={props.isPending} onPress={() => props.on.remove(row.id)}>
                    {props.words.removePicture}
                </Button>
            ) : null}
            <FileButton
                label={`${row.command ?? ""}: ${row.title}`}
                text={row.command ?? ""}
                accept="image/png,image/jpeg,image/webp"
                isDisabled={props.isPending}
                {...(props.fault?.id === row.id ? { errorMessage: props.fault.message } : {})}
                onFilesChange={([file]) => (file === undefined ? undefined : props.on.file(row.id, file))}
            />
        </Cluster>
    )
}

const itemOf = (row: SetupRow, props: SetupRowsProps): ListRowData => {
    const control = controlOf(row, props)
    const base = { id: row.id, title: row.title, description: row.options === undefined ? row.value : "" }
    if (control !== null) return { ...base, control }
    if (row.command === undefined) return base
    const { words, on } = props
    return {
        ...base,
        action: { label: row.command, press: () => on.press(row.id) },
        actionPlacement: "end",
        ...(row.isRemovable === true
            ? {
                  menu: {
                      label: `${words.more}: ${row.title}`,
                      entries: [
                          {
                              id: "remove",
                              label: words.removeAccount,
                              tone: "danger" as const,
                              onAction: () => on.remove(row.id),
                          },
                      ],
                  },
              }
            : {}),
    }
}

/** A settings list: each row says the value and has one command at its end. */
export const SetupRows = (props: SetupRowsProps): ReactElement => (
    <Section
        kind="list"
        layout="settings"
        {...(props.isHeadless === true ? { ariaLabel: props.group.title } : { title: props.group.title })}
        isLoading={props.isLoading}
        items={props.group.rows.map((row) => itemOf(row, props))}
        empty={null}
    />
)
