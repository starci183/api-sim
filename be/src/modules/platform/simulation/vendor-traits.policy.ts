import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { VendorTraits } from "./simulation-view.contracts"

/** What a vendor has at all, read from what it declares. */
export const traitsOf = ({ portOffset, webhook, account }: SimulationVendor): VendorTraits => ({
    hasApi: portOffset !== null,
    hasWebhook: webhook !== null,
    webhookBy: webhook && (webhook.setBy ?? "setting"),
    accountForm: account
        ? {
              shows: account.shows,
              fields: account.fields.map((field) => ({
                  key: field.key,
                  pattern: field.pattern.source,
                  refusal: field.refusal,
                  isIdentity: field.secret !== true && field.identity === true,
                  isSecret: field.secret === true,
              })),
          }
        : null,
})
