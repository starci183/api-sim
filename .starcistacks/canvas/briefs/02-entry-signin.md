# Sign in and create an account (gallery: entry/signin, route /auth/signin)

## Goal and access

Guests should recognize api-sim and use a password unique to this tool. Follow the server's registration policy and getSignInOptions. Keep direct email sign-in, registration, existing routes and error handling. Show Google only when enabled.

## Data and states

Use the optional name, email, password, pending state, field errors and general errors. Draw all six existing states at both widths. Include plain email forms when Google is off and the provider examples when it is on. There is no list or filter.

## Layout and action

Use split EntryFrame. On desktop, put the blue block Illustration on the left with the logo, api-sim name and short product description in intro below it. On phones, show the logo and name in identity immediately above the card. Leave tools empty.

Use a white formCompact SurfaceCard with Heading, optional SocialSignIn, Alert and a single-column Form. Inputs use --fill without a shadow. Place the password advice in Input description. Registration adds the eight-character minimum. This moves the advice from the footer to its field.

The full-width primary Button submits Sign in or Create account. Below it, match the Text question and Link size. Keep the existing account switch without adding password recovery.
