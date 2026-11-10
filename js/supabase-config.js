"use strict";

// SHARED SUPABASE CONFIGURATION
window.SUPABASE_URL = "https://qzbzwqmwdtwubzxnmgyo.supabase.co";

window.SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw";

// CREATE ONE SHARED SUPABASE CLIENT
window.supabaseClient = window.supabase.createClient(
    window.SUPABASE_URL,
    window.SUPABASE_PUBLISHABLE_KEY
);

console.log("Supabase config loaded:", !!window.supabaseClient);
console.log("Supabase library loaded:", !!window.supabase);