import { Button, PaneHeader } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { McpHeadView } from "@/modules/types"

/** The head of the pane; without a command where the page has its own, or none. */
type McpHeadProps = McpHeadView & { readonly onMake?: () => void }

/** The one heading of the page, what the assistant can do, and the command that makes a key. */
export const McpHead = (props: McpHeadProps): ReactElement => (
    <PaneHeader
        headingLevel={1}
        title={props.title}
        description={props.lead}
        {...(props.onMake === undefined
            ? {}
            : {
                  actions: (
                      <Button variant="primary" isDisabled={props.isDisabled} onPress={props.onMake}>
                          {props.makeLabel}
                      </Button>
                  ),
              })}
    />
)
