import type { MessageBundle } from "@modules/platform/i18n"

/** Display text of the simulation codes: each error carries its own plain sentence in `message`. */
export const SIMULATION_MESSAGES: MessageBundle = {
    vi: {
        "errors.SIMULATION_INPUT_INVALID": "{{message}}",
        "errors.SIMULATION_NOT_FOUND": "{{message}}",
        "errors.SIMULATION_FORBIDDEN": "{{message}}",
        "errors.SIMULATION_VENDOR_CLASH": "{{message}}",
        "errors.SIMULATION_NOT_READY": "{{message}}",
    },
    en: {
        "errors.SIMULATION_INPUT_INVALID": "{{message}}",
        "errors.SIMULATION_NOT_FOUND": "{{message}}",
        "errors.SIMULATION_FORBIDDEN": "{{message}}",
        "errors.SIMULATION_VENDOR_CLASH": "{{message}}",
        "errors.SIMULATION_NOT_READY": "{{message}}",
    },
}
