import { Button, DataTable, RelativeTime, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { McpKeyRow, McpKeysWords } from "@/modules/types"

/** What the list of keys draws. */
type McpKeysProps = {
    readonly words: McpKeysWords
    readonly locale: string
    readonly rows: ReadonlyArray<McpKeyRow>
    readonly isLoading: boolean
    readonly onRevoke: (id: string) => void
}

/** The reader's keys: what each is called, when it was made and last used, and when it ends. */
export const McpKeys = (props: McpKeysProps): ReactElement => {
    const { words } = props
    const lastUse = (row: McpKeyRow): ReactElement =>
        row.lastUsedAt === null ? (
            <Text>{words.never}</Text>
        ) : (
            <RelativeTime dateTime={row.lastUsedAt} locale={props.locale} size="sm" />
        )
    const cell = (row: McpKeyRow, column: string): ReactElement => {
        if (column === "name") return <Text isStrong>{row.name}</Text>
        if (column === "created") return <Text>{row.created}</Text>
        if (column === "lastUsed") return lastUse(row)
        if (column === "expires") return <Text>{row.expires}</Text>
        return (
            <Button variant="link" onPress={() => props.onRevoke(row.id)}>
                {words.revoke}
            </Button>
        )
    }
    return (
        <DataTable
            label={words.title}
            phone="list"
            isLoading={props.isLoading}
            columns={[
                { id: "name", label: words.name, isRowHeader: true, isMultiline: true },
                { id: "created", label: words.created },
                { id: "lastUsed", label: words.lastUsed },
                { id: "expires", label: words.expires },
                { id: "actions", label: words.actions, isLabelHidden: true, align: "end" },
            ]}
            rows={props.rows}
            renderCell={cell}
            emptyContent={null}
        />
    )
}
