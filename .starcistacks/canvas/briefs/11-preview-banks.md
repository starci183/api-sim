# SePay customer banking apps (gallery: preview/bank-*, route /sepay)

Customers choose a familiar banking interface. Remember the selected bank per identity. The sequence covers home, scanning or retrieving the store QR code, transfer entry, Continue, review, Confirm, completion, history and balance notification.

No bank publishes the confirmation page, so use the shared base as an estimate. VietinBank and Cake scanning, completion, history and notification views are also mostly estimates.

Exclude sign-in, passwords, PINs, OTPs and cards. The localized simulated-money notice must stay inside the screen. Tile it diagonally behind and across the digits and repeat it horizontally beneath the amount. In history, tile the list and put one line at the top. No setting may remove it. Use an original api-sim receipt layout and transaction IDs starting with SIM.

Show the bank name as text only on completion. Home and selector logos come from the bank assets except for the custom MB lettering where MBBank did not provide a file. Scanning uses the store account's VietQR. Deduct each transfer from the sender balance. Show the api-sim message card before the first transaction. Title every completion screen api-sim receipt. The drawings use available system fonts.

SePay handles the receiving side through the store account, webhook and store transaction list. The customer bank adds no webhook fields.

## Parts and order, bank by bank

One base draws all ten. What a bank has is data: its head (name, greeting, the person with offer cards, or a large picture of our own),
the parts of its home and their order, the columns of its grid, its foot (full bar, floating pill of three, or none), the parts of its
order form and their order, what stands under the camera, and whether a list of receivers comes first. A thing that is drawn but not
played opens a sheet that says it is not in the simulation. The balance stays hidden until the eye is pressed where the real app hides it.
The look of each bank is settled, and redrawn here, once it has been read from recordings of the real app. The done page and the
balance message keep our own layout; the words that say the money is simulated stand on the check, done, history and message.

All ten are settled: the page "preview/bank-themes" carries pictures of them as built (home, order, check, done, history, scan).
BIDV, ACB, MBBank, VPBank, Techcombank and TPBank each keep their own shape of order: stacked cards, sections, carded fields,
underlined fields, a sentence filled in, and a chat with an amount sheet. While the pad is up the field being typed into stays in sight. A wide bank mark takes no more room in a small
place than a square one. MoMo's check page is titled “Confirm payment”. no promise of safety stands under a vendor's name. Vietcombank's
list of balance notices stays greyed and says it is not in the simulation.
