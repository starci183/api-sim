"use client"

import { useState } from "react"
import { useWatch } from "react-hook-form"
import { useMcpKeyForm } from "@/hooks/rhf"
import type { CreatedMcpKey } from "@/modules/types"
import type { McpKeyCommands, McpKeyProblem } from "./useMcpKeyCommands"

/** The dialog that names a new key. */
export interface McpMake {
    readonly isOpen: boolean
    readonly name: string
    readonly errorMessage: string | undefined
    readonly problem: McpKeyProblem | null
    readonly isPending: boolean
    readonly open: () => void
    readonly shut: () => void
    readonly change: (name: string) => void
    readonly submit: () => Promise<void>
}

/** The naming of a new key; `onMade` takes the answer, key text included, which this hook does not keep. */
export const useMcpMake = (commands: McpKeyCommands, onMade: (made: CreatedMcpKey) => void): McpMake => {
    const form = useMcpKeyForm()
    const name = useWatch({ control: form.control, name: "name" })
    const [isOpen, setIsOpen] = useState(false)
    const submit = form.handleSubmit(async (values) => {
        const made = await commands.make(values.name)
        if (made === undefined) return
        setIsOpen(false)
        form.reset()
        onMade(made)
    })
    return {
        isOpen,
        name,
        errorMessage: form.formState.errors.name?.message,
        problem: commands.makeProblem,
        isPending: commands.isMaking,
        open: () => {
            commands.reset()
            form.reset()
            setIsOpen(true)
        },
        shut: () => setIsOpen(false),
        change: (typed) => form.setValue("name", typed, { shouldDirty: true }),
        submit: () => submit(),
    }
}
