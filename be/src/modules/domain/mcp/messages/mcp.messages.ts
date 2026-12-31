import type { MessageBundle } from "@modules/platform/i18n"

/** Display text of the MCP codes, Vietnamese and English. */
export const MCP_MESSAGES: MessageBundle = {
    vi: {
        "errors.MCP_FORBIDDEN":
            "Khóa truy cập không dùng được công cụ này: phần nó đọc hoặc đổi là của chung mọi người.",
    },
    en: {
        "errors.MCP_FORBIDDEN": "An access key cannot use this: what it reads or changes is shared by everybody.",
    },
}
