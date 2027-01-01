import { RelativeTime, Section, Text, type ListRowData } from "@starci/grammar/common"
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

/** The reader's keys, a row each: its name, when it was last used and when it ends, and revoking it. */
export const McpKeys = (props: McpKeysProps): ReactElement => {
    const { words } = props
    const rowOf = (row: McpKeyRow): ListRowData => ({
        id: row.id,
        title: row.name,
        description: (
            <Text as="span" role="caption" tone="muted">
                {row.lastUsedAt === null ? (
                    words.never
                ) : (
                    <>
                        {words.used} <RelativeTime dateTime={row.lastUsedAt} locale={props.locale} size="xs" />
                    </>
                )}
                , {row.expires}
            </Text>
        ),
        action: { label: words.revoke, variant: "border", press: () => props.onRevoke(row.id) },
    })
    return (
        <Section
            kind="list"
            layout="settings"
            ariaLabel={words.title}
            isLoading={props.isLoading}
            items={props.rows.map((row) => rowOf(row))}
            empty={null}
        />
    )
}
