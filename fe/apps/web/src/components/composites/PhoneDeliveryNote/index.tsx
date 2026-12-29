import { Button, Stack, SurfaceCard, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { PhoneDeliveryNoteView } from "@/modules/types"

/** What the note says, and what sends the webhook again. */
type PhoneDeliveryNoteProps = { readonly note: PhoneDeliveryNoteView; readonly onRetry: () => void }

/** Says, outside the phone, that a message of the person did not reach the app; nothing while none failed. */
export const PhoneDeliveryNote = (props: PhoneDeliveryNoteProps): ReactElement | null =>
    props.note.isShown ? (
        <SurfaceCard ariaLabel={props.note.title}>
            <Stack gap="row">
                <Stack gap="identity">
                    <Text role="title.section">{props.note.title}</Text>
                    <Text tone="muted">{props.note.description}</Text>
                </Stack>
                <Stack gap="inline" align="start">
                    <Button variant="border" onPress={props.onRetry} isPending={props.note.isPending}>
                        {props.note.retry}
                    </Button>
                </Stack>
            </Stack>
        </SurfaceCard>
    ) : null
