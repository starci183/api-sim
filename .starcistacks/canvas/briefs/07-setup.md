# Vendor settings and store switcher (gallery: vendor/setup, route /<vendor>?tab=settings)

Each vendor has independent settings. Changes affect only that vendor. There is no separate store page or global settings area.

Use GET /_sim/shops, PATCH /_sim/shops/:id, PUT /_sim/app/:vendor, GET /_sim/state/:vendor, POST/DELETE /_sim/shops and GET/POST /_sim/world.

Use the frame in brief 07. Inside one white pane show the customer view in vendor terminology, connection details including address, webhook, ID and key, then the existing failure mode and clock sections. Show a phone preview on the right for Zalo and Messenger. Omit this column for vendors without phone views.

Replace the previous form with a list and an Edit action at the end of each row. In single-store mode (?only=), show a plain name and logo without a switcher menu.

Draw setup-zalo, setup-zalo-phone, setup-sepay, setup-edit, setup-shops, setup-shop-remove, setup-shop-load, setup-shop-save and setup-only-unknown separately. Use Page, PaneGrid, Section list settings, Dialog, Input, Textarea, Select, RadioGroup, Switch, FileButton, AlertDialog, Popover, ListBox and Avatar. No conflicts.
