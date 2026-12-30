# Overview (gallery: overview/home, route /overview)

## Goal and access

Signed-in developers find a vendor and identify webhooks that need another delivery attempt. Keep permissions and data unchanged.

## Operations and states

Read GET /_sim/vendors, /_sim/log, /_sim/origins and /_sim/clock. Keep retry and failure-mode controls. Use existing SePay, Facebook, Google, TikTok and Zalo examples with VENDOR_GROUPS. Show the shared-data notice once. Cover normal, first visit, loading and error states. No filters.

## Layout and actions

Keep the app frame. Only the consent card calls out simulated consent. Inside the white panel, place issues or setup guidance above the vendor groups. Prioritize resending a webhook when needed, otherwise show the next available connection step.

Each row links to a vendor. Show its logo, name, webhook status beneath the name and a chevron at the end. A separate control copies the API address. On phones it occupies a line below. This removes the repeated Open buttons.

Put the domain mapping table before AI setup in the sidebar because new users need the addresses first. On phones the sidebar follows the list. Use Page panes, PaneGrid, PaneSection, Section list settings, IconButton, Badge, Accordion and CodeBlock.
