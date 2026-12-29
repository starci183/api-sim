import { Button, Dialog, Input, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { McpDialogView } from "@/modules/types"

/** What the dialog draws and reports. */
type McpMakeDialogProps = McpDialogView & {
    readonly onShut: () => void
    readonly onChange: (name: string) => void
    readonly onSubmit: () => void
}

/** Names a new key. */
export const McpMakeDialog = (props: McpMakeDialogProps): ReactElement => (
    <Dialog
        title={props.title}
        isOpen={props.isOpen}
        onOpenChange={(isOpen) => (isOpen ? undefined : props.onShut())}
        closeLabel={props.close}
        footer={
            <>
                <Button onPress={props.onShut}>{props.cancel}</Button>
                <Button variant="primary" onPress={props.onSubmit} isPending={props.isPending}>
                    {props.submit}
                </Button>
            </>
        }
    >
        <Stack gap="row">
            <Input
                id="mcp-key-name"
                name="name"
                label={props.label}
                placeholder={props.placeholder}
                value={props.name}
                {...(props.errorMessage === "" ? {} : { isInvalid: true, errorMessage: props.errorMessage })}
                autoFocus
                onValueChange={props.onChange}
            />
            {props.problem === "" ? null : (
                <Text tone="danger" live="assertive">
                    {props.problem}
                </Text>
            )}
        </Stack>
    </Dialog>
)
