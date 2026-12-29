"use client"

import { useParams } from "next/navigation"
import { NotFoundPage } from "nextra-theme-docs"

const TEXT = {
    vi: { title: "404: Không tìm thấy trang", report: "Báo liên kết hỏng" },
    en: { title: "404: Page not found", report: "Report a broken link" },
}

export default function NotFound() {
    const { lang } = useParams<{ lang: string }>()
    const text = lang === "en" ? TEXT.en : TEXT.vi
    return (
        <NotFoundPage content={text.report}>
            <h1>{text.title}</h1>
        </NotFoundPage>
    )
}
