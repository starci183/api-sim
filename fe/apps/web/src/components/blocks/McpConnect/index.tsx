"use client"

import { useState, type ReactElement } from "react"
import { useMcpConnect } from "@/hooks/mcp"
import { useCodeColours } from "@/hooks/reuseables"
import { McpConnectBase } from "./component"

/** The keys of the assistant: making one, setting a program up with it and revoking it. */
export const McpConnect = (): ReactElement => {
    const page = useMcpConnect()
    const { screen } = page
    const [isEveryTool, setIsEveryTool] = useState(false)
    const colours = useCodeColours([{ code: page.setup.text }])
    return (
        <McpConnectBase
            shape={page.stage}
            props={{
                head: page.head,
                setup: page.setup,
                keys: page.keys,
                prompts: page.prompts,
                tools: page.tools,
                firstRun: page.firstRun,
                reveal: page.reveal,
                copied: page.copied,
                dialog: page.dialog,
                revoke: page.revoke,
                leave: page.leave,
                isPhone: page.isPhone,
                isEveryTool,
                colours,
            }}
            on={{
                pickClient: screen.pickClient,
                openMake: screen.dialog.open,
                shutMake: screen.dialog.shut,
                changeName: screen.dialog.change,
                submitName: () => void screen.dialog.submit(),
                askRevoke: page.askRevoke,
                revoke: async () => ((await screen.revoke()) ? "done" : "refused"),
                keep: screen.keep,
                retry: page.reload,
                toggleTools: () => setIsEveryTool((isOpen) => !isOpen),
                copyPrompt: page.copyPrompt,
                copySetup: () => void screen.copySetup(),
                copyKey: () => void screen.copyKey(),
                headerCopied: screen.noteCopied,
                close: screen.close,
                keepOpen: screen.keepOpen,
                forget: () => {
                    screen.forget()
                    return Promise.resolve("done")
                },
                done: screen.forget,
            }}
        />
    )
}
