import type { VendorId } from "./vendors"

/** The name on each tab: short, so they all stand on one strip. A name is never a translation. */
export const SAMPLE_TAB_NAMES: Readonly<Partial<Record<VendorId, string>>> = {
    sepay: "SePay",
    meta: "Facebook",
    google: "Google",
    tiktok: "TikTok",
    zalo: "Zalo",
    telegram: "Telegram",
    agoda: "Agoda",
    booking: "Booking",
    traveloka: "Traveloka",
    trip: "Trip.com",
    dynamics365: "Dynamics 365",
}

/**
 * One shortened webhook of each vendor, as the simulator sends it: the header names and body fields are those of
 * `be/src/modules/domain/<vendor>`, the ids and signatures are invented. All have the same number of lines, so the panel
 * keeps its height when the tab changes; Google's ends with the sentence that it has no body, in the reader's language.
 */
export const WEBHOOK_SAMPLES: Readonly<Partial<Record<VendorId, ReadonlyArray<string>>>> = {
    sepay: [
        "authorization: Apikey sim_…",
        "{",
        '  "id": 92704,',
        '  "transferType": "in",',
        '  "transferAmount": 250000,',
        '  "content": "DH1042"',
        "}",
    ],
    meta: [
        "x-hub-signature-256: sha256=9f2c…",
        "{",
        '  "object": "page",',
        '  "entry": [{ "messaging": [{',
        '    "sender": { "id": "2410…" },',
        '    "message": { "text": "Xin chao" }',
        "  }] }] }",
    ],
    google: [
        "x-goog-channel-id: lich-hen",
        "x-goog-channel-token: sim_…",
        "x-goog-resource-id: 7Kq…",
        "x-goog-resource-state: exists",
        "x-goog-message-number: 2",
        "",
    ],
    tiktok: [
        "tiktok-signature: t=1767…,s=5d41…",
        "{",
        '  "client_key": "sim_ck_…",',
        '  "event": "video.publish.completed",',
        '  "user_openid": "a81f…",',
        String.raw`  "content": "{\"share_id\":\"v_…\"}"`,
        "}",
    ],
    zalo: [
        "x-zevent-signature: mac=3a7b…",
        "{",
        '  "app_id": "sim_za_…",',
        '  "sender": { "id": "5102…" },',
        '  "message": { "text": "Xin chao" },',
        '  "event_name": "user_send_text"',
        "}",
    ],
    telegram: [
        "x-telegram-bot-api-secret-token: sim_…",
        "{",
        '  "update_id": 1768446000,',
        '  "message": {',
        '    "from": { "id": 2410…, "is_bot": false },',
        '    "text": "Xin chao"',
        "  } }",
    ],
    agoda: [
        "authorization: Bearer eyJ…",
        "{",
        '  "metadata": { "type": "MESSAGING_API_NEW_MESSAGE" },',
        '  "payload": {',
        '    "content": "Xin chao",',
        '    "conversation": { "conversation_reference": "8009…" }',
        "  } }",
    ],
    booking: [
        "authorization: Bearer eyJ…",
        "{",
        '  "metadata": { "type": "MESSAGING_API_NEW_MESSAGE" },',
        '  "payload": {',
        '    "content": "Xin chao",',
        '    "conversation": { "conversation_reference": "4100…" }',
        "  } }",
    ],
    traveloka: [
        "content-type: application/xml",
        '<OTA_HotelResNotifRQ EchoToken="t-9a…">',
        "  <POS>…</POS>",
        "  <HotelReservations>",
        '    <HotelReservation ResStatus="Commit">…</HotelReservation>',
        "  </HotelReservations>",
        "</OTA_HotelResNotifRQ>",
    ],
    trip: [
        "code: 8801…",
        "{",
        '  "tripReservationId": "88000…",',
        '  "reservationType": "new",',
        '  "hotelCode": "SIM-H1",',
        '  "numberOfUnits": 1',
        "}",
    ],
    dynamics365: [
        "x-ms-dynamics-request-name: Create",
        "x-webhook-key: sim_dk_…",
        "{",
        '  "MessageName": "Create",',
        '  "PrimaryEntityName": "lead",',
        '  "PrimaryEntityId": "7f1e…"',
        "}",
    ],
}
