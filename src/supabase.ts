import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL || 'https://aqoewjpleftpqvhjcjmw.supabase.co';
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFxb2V3anBsZWZ0cHF2aGpjam13Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyMzk1NTgsImV4cCI6MjA4ODgxNTU1OH0.GnlAXQE7-KhgeGioj-mQGS5GrLoXHu21PFln1e7XxL4';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials missing. Check your .env file.');
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '');
