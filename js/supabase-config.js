"use strict";

// SHARED SUPABASE CONFIGURATION
window.SUPABASE_URL = "https://qzbzwqmwdtwubzxnmgyo.supabase.co";

window.SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw";

// CREATE ONE SHARED SUPABASE CLIENT
if (!window.supabaseClient) {
    window.supabaseClient = window.supabase.createClient(
        window.SUPABASE_URL,
        window.SUPABASE_PUBLISHABLE_KEY
    );
}

window.getFitCheckSupabaseClient = function () {
    if (!window.supabaseClient) {
        return Promise.reject(new Error("Supabase client is not initialized."));
    }

    return Promise.resolve(window.supabaseClient);
};

console.log("Supabase config loaded:", !!window.supabaseClient);
console.log("Supabase library loaded:", !!window.supabase);