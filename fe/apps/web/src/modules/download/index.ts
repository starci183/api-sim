/** Hands a text made in this browser to the person as a file of their own. */
export const saveFile = (name: string, text: string, type: string): void => {
    const address = URL.createObjectURL(new Blob([text], { type }))
    const link = document.createElement("a")
    link.href = address
    link.download = name
    link.click()
    URL.revokeObjectURL(address)
}
