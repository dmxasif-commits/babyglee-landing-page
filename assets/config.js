/* Babyglee site settings: edit these values, no other code changes needed. */
window.BG = {
  WHATSAPP: '8801974974973',          // floating WhatsApp button + support links
  PRICE: 1290,                        // selling price (BDT)
  PRICE_USD: 35,                      // display only: international price in euro (€), no discount; the key keeps its old name
  LIST_PRICE: 1800,                   // crossed-out price (BDT)
  REVIEWS_LABEL: '500+ reviews',      // review count line on the product cards (empty = hidden)
  DELIVERY: { dhaka: 60, outside: 120 }, // fallback only; the live values come from Admin → Settings
  ORDER_ENDPOINT: '',                 // REQUIRED before going live: backend URL that receives each order as JSON (empty = demo mode)
  GTM_ID: '',                         // Google Tag Manager web container, e.g. 'GTM-XXXXXXX'. All pixels/tags (GA4, Meta, Google Ads, Clarity) live inside GTM
  GTM_SRC: ''                         // optional: first-party / server-side GTM loader URL, e.g. 'https://sgtm.yourdomain.com/gtm.js'
};
