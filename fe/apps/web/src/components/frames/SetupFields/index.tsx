import { Grid, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SetupField, type SetupFieldActions } from "@/components/composites/SetupField"
import { SetupRows, type SetupRowsActions } from "@/components/composites/SetupRows"
import type { SetupDrafts, SetupEditorWords, SetupGroup, SetupPictureFault } from "@/modules/types"

/** What the values report. */
export interface SetupFieldsActions extends SetupFieldActions, SetupRowsActions {}

/** Some values of a tab under a heading that already stands. */
type SetupFieldsProps = {
    readonly group: SetupGroup
    readonly drafts: SetupDrafts
    readonly words: SetupEditorWords
    readonly fault: SetupPictureFault | null
    readonly isPending: boolean
    /** Names in a column of their own, for the values a reader copies or corrects. */
    readonly isBeside?: boolean
    readonly on: SetupFieldsActions
}

/** The values that are typed, one a line, then the ones that are switched, picked or opened. */
export const SetupFields = (props: SetupFieldsProps): ReactElement => {
    const { group, drafts, words, fault, isPending, on } = props
    const typed = group.rows.filter((row) => row.look !== undefined)
    const rest = group.rows.filter((row) => row.look === undefined)
    return (
        <Stack gap="section">
            {typed.length === 0 ? null : (
                <Grid kind="form" columns={1} gap="row" labels={props.isBeside === true ? "beside" : "above"}>
                    {typed.map((row) => (
                        <SetupField
                            key={row.id}
                            row={row}
                            draft={drafts[row.id]}
                            words={words}
                            isPending={isPending}
                            on={on}
                        />
                    ))}
                </Grid>
            )}
            {rest.length === 0 ? null : (
                <SetupRows
                    group={{ ...group, rows: rest }}
                    isHeadless
                    isLoading={false}
                    words={words}
                    fault={fault}
                    isPending={isPending}
                    on={on}
                />
            )}
        </Stack>
    )
}
