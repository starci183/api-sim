# Landing page (gallery: landing/home, route /)

## Goal and access

Developers can inspect a webhook before signing in. Anyone can read this page. Open the tool leads to sign-in or the overview, depending on the session.

## Data and interaction

Use SAMPLE_TAB_NAMES, WEBHOOK_SAMPLES and vendorPublicUrl. Selecting a vendor updates the example locally. Visitors can copy the address, open the tool or read the docs. The page sends no test requests.

Use the 15 vendors in samples.ts, replacing the shorter list in the previous design. Examples include incoming payments for SePay, calendar changes for Google, Facebook messages, incoming Zalo messages, Telegram updates and Haravan order changes. Keep each vendor's name and logo.

## States and layout

Draw landing/home with SePay and landing/home-google with headers only. This static content has no loading or read failure state.

Use the existing blue block Illustration in Hero with the headline “Test APIs and webhooks” and a lead about testing payments, messages and bookings with data from 15 vendors. Use Open the tool as primaryAction with an end arrow and View sample webhooks as secondaryAction linking to #webhook-samples. Keep docs in the header.

In Section, put secondary views Tabs with logos and names outside the SurfaceCard. More vendors holds the overflow and the active tab stays visible. The selected sample pairs capabilities and an API address in CopyField on the left with the incoming webhook in CodeBlock on the right. Stack the columns at 390. End with three prompts and a labeled MCP address under Test with AI via MCP. The vendor tabs switch examples without filtering the list.
