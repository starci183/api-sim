# Telegram preview (gallery: vendor/preview-telegram, route /telegram/preview)

Developers chat with a bot as customers and see its responses in the conversation. Use the shared frame and Grammar choices in brief 09. Only the phone, quick replies and operation names change.

Render light Telegram at 390 × 780 in Fragment. Place Back, bot name and picture in the floating header. Reserve x 128 to 262 and y 8 to 50 for the iPhone cutout.

Support Start, text, local images, buttons below messages, bot keyboards, commands inside messages and requested replies. Show both sides of the conversation, images, files, bold and italic text, edits, typing, callback notices and dialogs, and messages the bot cannot read yet.

Draw first visit or blocked bot, typing, bot keyboard, button press and dialog states. Follow shared loading and server failure behavior. Animate new messages once for 200 ms. Update edited messages in place, suppress replay after reopening and respect reduced motion.

Read state.bots[0] from GET /_sim/state/telegram and use start, messages and press on POST /_sim/telegram. The store supplies the bot name, photo and introduction. Exclude groups, command lists and recording. Blocking stays under Other actions.

Measurements come from Telegram screenshots at width 390. The light iPhone header, keyboard, notice and dialog remain unmeasured. No conflicts.
