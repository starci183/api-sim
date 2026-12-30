import { Avatar, Cluster, Stack, Text, type AvatarProps } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** One made-up person: the picture, the name and what stands under it. */
type PersonLineProps = {
    readonly name: string
    /** The line under the name; an empty string draws none. */
    readonly caption: string
    /** The colours of the initials; absent, the Grammar picks them from the name. */
    readonly tone: AvatarProps["tone"] | undefined
    /** The address of their picture; without one the initials stand. */
    readonly picture?: string | null
}

/** A person by picture, name and one muted line. */
export const PersonLine = (props: PersonLineProps): ReactElement => (
    <Cluster gap="inline">
        <Avatar
            name={props.name}
            isDecorative
            {...(props.tone === undefined ? {} : { tone: props.tone })}
            {...(typeof props.picture === "string" ? { src: props.picture } : {})}
        />
        <Stack gap="identity" align="start">
            <Text>{props.name}</Text>
            {props.caption === "" ? null : (
                <Text role="caption" tone="muted">
                    {props.caption}
                </Text>
            )}
        </Stack>
    </Cluster>
)
