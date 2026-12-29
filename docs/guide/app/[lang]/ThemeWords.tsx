"use client"

import { useEffect } from "react"

/** Words the theme writes itself and takes no prop for: tooltips, accessible names and the skip link. */
const VI: Readonly<Record<string, string>> = {
    "Change language": "Đổi ngôn ngữ",
    "Change theme": "Đổi giao diện sáng tối",
    "Collapse sidebar": "Thu gọn thanh bên",
    "Expand sidebar": "Mở rộng thanh bên",
    "Copy code": "Sao chép mã",
    "Toggle word wrap": "Bật tắt xuống dòng",
    "Permalink for this section": "Liên kết đến mục này",
    "Home page": "Trang đầu",
    "Project repository": "Kho mã của dự án",
    "table of contents": "Mục lục",
    Menu: "Trình đơn",
    "Skip to Content": "Bỏ qua đến nội dung",
}

const ATTRIBUTES = ["title", "aria-label"]

const translate = (): void => {
    for (const name of ATTRIBUTES) {
        for (const element of document.querySelectorAll(`[${name}]`)) {
            const word = VI[element.getAttribute(name) ?? ""]
            if (word !== undefined) element.setAttribute(name, word)
        }
    }
    const skip = document.querySelector('a[href="#nextra-skip-nav"]')?.firstChild
    const word = VI[skip?.nodeValue ?? ""]
    if (skip && word !== undefined) skip.nodeValue = word
}

export const ThemeWords = (): null => {
    useEffect(() => {
        translate()
        const observer = new MutationObserver(translate)
        observer.observe(document.body, { subtree: true, childList: true, attributeFilter: ATTRIBUTES })
        return () => observer.disconnect()
    }, [])
    return null
}
