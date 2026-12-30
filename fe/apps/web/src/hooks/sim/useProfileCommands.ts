"use client"

import { useSession } from "@/hooks/auth"
import { useDeleteSimProfileSwr, useGetSimProfilesSwr, usePatchSimProfileSwr, usePostSimProfileSwr } from "@/hooks/swr"
import type { SimulationProblem, SimulationProfile, SimulationProfileDraft } from "@/modules/types"
import { isAccepted, toProblem } from "./sim.shared"

/** The writes to the profiles; each answers `undefined` or `false` when the server refused. */
export interface ProfileCommands {
    readonly create: (draft: SimulationProfileDraft) => Promise<SimulationProfile | undefined>
    readonly change: (id: string, draft: SimulationProfileDraft) => Promise<SimulationProfile | undefined>
    readonly remove: (id: string) => Promise<boolean>
    readonly isPending: boolean
    readonly problem: SimulationProblem | null
    readonly reset: () => void
}

/** Creates, changes and deletes profiles. */
export const useProfileCommands = (): ProfileCommands => {
    const list = useGetSimProfilesSwr(useSession().status === "signed-in")
    const post = usePostSimProfileSwr()
    const patch = usePatchSimProfileSwr()
    const remove = useDeleteSimProfileSwr()
    const after = async (write: Promise<SimulationProfile>): Promise<SimulationProfile | undefined> => {
        const answer = await write.then(
            (profile) => profile,
            () => undefined,
        )
        await list.mutate()
        return answer
    }
    return {
        create: (draft) => after(post.trigger(draft)),
        change: (id, draft) => after(patch.trigger({ id, draft })),
        remove: async (id) => {
            const done = await isAccepted(remove.trigger(id))
            await list.mutate()
            return done
        },
        isPending: post.isMutating || patch.isMutating || remove.isMutating,
        problem: toProblem(post.error ?? patch.error ?? remove.error),
        reset: () => {
            post.reset()
            patch.reset()
            remove.reset()
        },
    }
}
