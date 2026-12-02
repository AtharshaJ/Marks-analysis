


import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error('Supabase credentials are missing from .env');
}


console.log(
    'Supabase secret key loaded:',
    supabaseSecretKey.startsWith('sb_secret_')
        ? 'New secret key'
        : supabaseSecretKey.startsWith('eyJ')
            ? 'JWT-format key'
            : 'Unknown key format'
)
const supabase = createClient(
    supabaseUrl,
    supabaseSecretKey
);

export default supabase;
