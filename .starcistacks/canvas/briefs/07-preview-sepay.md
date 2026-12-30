# SePay preview (gallery: preview/sepay-*, route /sepay, Preview tab)

Act as a customer transferring money in a banking app. Check what the store sees and whether the app receives the webhook. Read bank accounts from GET /_sim/shops and transactions from GET /_sim/state/sepay?shop=. Submit POST /_sim/sepay/transfers?shop=.

Draw home, scan, form, confirm, receipt, shop, shop-empty, loading and error separately. Show server rejection immediately above the confirmation button.

Use the shared Preview frame with identity and quick replies on the left, the phone on white and app activity with per-transaction delivery status on the right. Place the customer and store switch outside the phone.

Use an independent banking design without bank names, marks, colors, passwords, OTPs or card inputs. Base the store view on the measured 384-point mobile transaction list. Edges, empty state, outgoing transfers and details are estimates. Omit the simulation label in Preview.
