import { Cluster, Link, Text } from "@starci/grammar/common"
import { useId, type ReactElement } from "react"
import { AppMark } from "@/components/leaves/AppMark"

/** The name of the tool and where it leads. */
type SiteBrandProps = {
    readonly name: string
    /** The way home; absent on a screen that must not be left, such as a permission request. */
    readonly href?: string
}

/** The api-sim mark beside its name, at the head of every bar and under a permission request. */
export const SiteBrand = (props: SiteBrandProps): ReactElement => {
    const cutId = useId()
    return (
        <Cluster gap="inline">
            <AppMark cutId={cutId} />
            {props.href === undefined ? (
                <Text isStrong>{props.name}</Text>
            ) : (
                <Link href={props.href} variant="plain">
                    {props.name}
                </Link>
            )}
        </Cluster>
    )
}
