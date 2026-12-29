"use client"

import { useState } from "react"
import { useCopy } from "@/hooks/reuseables"
import { mcpUrl } from "@/modules/config"
import { setupTextOf, type McpClient } from "./mcp.shared"
import { useMcpKeyCommands } from "./useMcpKeyCommands"
import { useMcpMake, type McpMake } from "./useMcpMake"
import { useMcpRevoke, type McpRevoke } from "./useMcpRevoke"
import { useMcpShown, type McpShown } from "./useMcpShown"

/** What the screen of the access keys holds and does. */
export interface McpScreen extends McpRevoke, Omit<McpShown, "show" | "copySetup"> {
    readonly client: McpClient
    readonly pickClient: (client: string) => void
    /** The setup text of the picked program, with a placeholder for the key. */
    readonly sample: string
    readonly url: string
    /** The setup text of the picked program with the new key in it, or an empty string. */
    readonly revealedText: string
    readonly copySetup: () => Promise<void>
    /** The sample sentence just copied, or an empty string. */
    readonly copiedPrompt: string
    readonly copyPrompt: (id: string, text: string) => Promise<void>
    readonly dialog: McpMake
}

/** Picking a program, making a key, showing it once and revoking one, on one screen. */
export const useMcpScreen = (): McpScreen => {
    const commands = useMcpKeyCommands()
    const shown = useMcpShown()
    const revoke = useMcpRevoke(commands)
    const dialog = useMcpMake(commands, shown.show)
    const sentence = useCopy()
    const [promptId, setPromptId] = useState("")
    const [client, setClient] = useState<McpClient>("claude")
    const url = mcpUrl()
    const sample = setupTextOf(client, url)
    const revealedText = shown.reveal === null ? "" : setupTextOf(client, url, shown.reveal.key)
    return {
        ...revoke,
        ...shown,
        client,
        pickClient: (picked) => {
            if (picked === "claude" || picked === "cursor" || picked === "codex" || picked === "other") {
                setClient(picked)
            }
        },
        sample,
        url,
        revealedText,
        copySetup: () => shown.copySetup(shown.reveal === null ? sample : revealedText),
        copiedPrompt: sentence.state === "copied" ? promptId : "",
        copyPrompt: async (id, text) => {
            setPromptId(id)
            await sentence.copy(text)
        },
        dialog,
    }
}
