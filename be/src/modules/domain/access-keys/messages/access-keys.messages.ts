import type { MessageBundle } from "@modules/platform/i18n"

/** Display text of the access-keys codes, and of the refusal of a key at the MCP door, Vietnamese and English. */
export const ACCESS_KEYS_MESSAGES: MessageBundle = {
    vi: {
        "errors.ACCESS_KEYS_NAME_INVALID": "Tên khóa phải có từ 1 đến 60 ký tự.",
        "errors.ACCESS_KEYS_LIMIT_REACHED": "Mỗi tài khoản có tối đa 10 khóa còn dùng. Hãy thu hồi một khóa trước.",
        "errors.ACCESS_KEYS_BUSY": "Một khóa khác vừa được tạo cùng lúc. Hãy thử lại.",
        "errors.ACCESS_KEYS_NOT_FOUND": "Không tìm thấy khóa này.",
        "errors.PASSPORT_API_KEY_REJECTED": "Khóa truy cập không hợp lệ hoặc đã bị thu hồi.",
    },
    en: {
        "errors.ACCESS_KEYS_NAME_INVALID": "A key name is 1 to 60 characters.",
        "errors.ACCESS_KEYS_LIMIT_REACHED": "An account holds at most 10 live keys. Revoke one first.",
        "errors.ACCESS_KEYS_BUSY": "Another key was made at the same moment. Try again.",
        "errors.ACCESS_KEYS_NOT_FOUND": "There is no such key.",
        "errors.PASSPORT_API_KEY_REJECTED": "The access key is not valid or was revoked.",
    },
}
