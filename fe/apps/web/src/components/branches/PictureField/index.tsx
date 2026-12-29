import { Button, Cluster, FileButton, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { WorkbenchField } from "@/modules/types"

/** The words of the two buttons. */
export interface PictureFieldWords {
    readonly pictureButton: string
    readonly pictureChosen: string
    readonly pictureRemove: string
}

/** A field that takes a picture. */
type PictureFieldProps = {
    readonly field: WorkbenchField
    readonly words: PictureFieldWords
    readonly isLoading: boolean
    readonly onPicture: (file: File) => void
    readonly onRemove: () => void
}

/** What stands under the buttons of a picture: why it is refused, else the hint. */
const PictureNote = ({ field }: Pick<PictureFieldProps, "field">): ReactElement | null => {
    if (field.error !== "") {
        return (
            <Text role="caption" tone="danger" live="polite">
                {field.error}
            </Text>
        )
    }
    return field.hint === "" ? null : (
        <Text role="caption" tone="muted">
            {field.hint}
        </Text>
    )
}

/** A picture to pick, and taking the picked one back. */
export const PictureField = (props: PictureFieldProps): ReactElement => {
    const { field, words } = props
    const isChosen = field.value !== ""
    return (
        <Stack gap="inline">
            <Cluster gap="identity" align="center">
                <FileButton
                    label={field.label}
                    text={isChosen ? words.pictureChosen : words.pictureButton}
                    accept="image/jpeg,image/png"
                    isLoading={props.isLoading}
                    onFilesChange={([file]) => (file === undefined ? undefined : props.onPicture(file))}
                />
                {isChosen ? (
                    <Button variant="link" onPress={props.onRemove}>
                        {words.pictureRemove}
                    </Button>
                ) : null}
            </Cluster>
            <PictureNote field={field} />
        </Stack>
    )
}
