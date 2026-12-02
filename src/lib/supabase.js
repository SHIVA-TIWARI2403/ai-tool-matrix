import { createClient, FunctionsHttpError } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://aljlnisvrveuwlishgyv.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFsamxuaXN2cnZldXdsaXNoZ3l2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzNjIwNTQsImV4cCI6MjEwODkzODA1NH0.d3g45738VxcaNuP-7zkzhlqGSlrDb_pQBVCJAK5cuHM';

const ADMIN_TOKEN_STORAGE_KEY = 'toolmatrix_admin_token';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export function getStoredAdminToken() {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAdminToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    }
    sessionStorage.removeItem('toolmatrix_admin_auth');
  } catch {
    // Ignore storage restriction errors
  }
}

async function invokeAdminFunction(body) {
  const { data, error } = await supabase.functions.invoke('admin-actions', {
    body,
  });

  if (error) {
    let status = 500;
    let message = error.message || 'Admin service request failed.';

    if (error instanceof FunctionsHttpError && error.context) {
      status = error.context.status || 500;
      try {
        const errPayload = await error.context.json();
        if (errPayload?.error) {
          message = errPayload.error;
        }
      } catch {
        // Ignore JSON parse fallback
      }
    }

    const wrappedError = new Error(message);
    wrappedError.status = status;
    throw wrappedError;
  }

  if (data && data.ok === false) {
    const wrappedError = new Error(data.error || 'Admin operation rejected.');
    wrappedError.status = 400;
    throw wrappedError;
  }

  return data;
}

/**
 * Sign In with Google
 */
export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin + window.location.pathname,
    },
  });
  if (error) throw error;
  return data;
}

/**
 * Sign In with Email Magic Link
 */
export async function signInWithEmail(email) {
  const { data, error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: window.location.origin + window.location.pathname,
    },
  });
  if (error) throw error;
  return data;
}

/**
 * Sign Out
 */
export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/**
 * Save Newsletter Subscriber to Supabase Database
 * Does not call .select() so subscriber emails remain private behind RLS.
 */
export async function subscribeNewsletter(email) {
  const normalized = email.trim().toLowerCase();
  const { error } = await supabase
    .from('ai_tool_subscribers')
    .insert([{ email: normalized }]);

  if (error) {
    if (error.code === '23505') {
      return { success: true, message: 'Already subscribed!' };
    }
    throw error;
  }
  return { success: true };
}

/**
 * Submit Tool to Supabase Database (always enters as pending for moderation)
 */
export async function submitToolToDb(toolData) {
  const { error } = await supabase.from('ai_tool_submissions').insert([
    {
      name: toolData.name.trim(),
      category: toolData.category,
      pricing_type: toolData.pricingType,
      starting_price: toolData.startingPrice?.trim() || 'Free',
      free_tier_details: toolData.freeTierDetails?.trim() || 'Available',
      website_url: toolData.websiteUrl.trim(),
      tagline: toolData.tagline?.trim() || '',
      creator_email: toolData.creatorEmail?.trim() || null,
      status: 'pending',
    },
  ]);

  if (error) throw error;
  return { success: true };
}

/**
 * Fetch Publicly Approved Community Submissions for Directory Startup Merge
 */
export async function fetchApprovedTools() {
  const { data, error } = await supabase
    .from('ai_tool_submissions')
    .select(
      'id, name, category, pricing_type, starting_price, free_tier_details, website_url, tagline, created_at',
    )
    .eq('status', 'approved')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch approved submissions:', error);
    return [];
  }
  return data || [];
}

/**
 * Verify Admin Passcode via Server-Side Edge Function & Store Signed Session Token
 */
export async function adminVerifyPasscode(passcode) {
  const res = await invokeAdminFunction({
    action: 'verify',
    passcode,
  });
  if (res?.token) {
    setStoredAdminToken(res.token);
  }
  return res;
}

/**
 * Fetch Dashboard Subscribers & All Submissions via Authenticated Edge Function
 */
export async function fetchAdminDashboardData() {
  const token = getStoredAdminToken();
  if (!token) {
    const err = new Error('Admin session locked.');
    err.status = 401;
    throw err;
  }
  return await invokeAdminFunction({
    action: 'dashboard_data',
    token,
  });
}

/**
 * Update Submission Status (Approve / Reject / Pending) via Edge Function
 */
export async function updateSubmissionStatus(id, status) {
  const token = getStoredAdminToken();
  return await invokeAdminFunction({
    action: 'update_submission_status',
    token,
    id,
    status,
  });
}

/**
 * Delete Tool Submission via Edge Function
 */
export async function deleteSubmission(id) {
  const token = getStoredAdminToken();
  return await invokeAdminFunction({
    action: 'delete_submission',
    token,
    id,
  });
}

/**
 * Delete Subscriber via Edge Function
 */
export async function deleteSubscriber(id) {
  const token = getStoredAdminToken();
  return await invokeAdminFunction({
    action: 'delete_subscriber',
    token,
    id,
  });
}

/**
 * Direct Add Tool by Admin (Immediately Approved) via Edge Function
 */
export async function addDirectApprovedTool(toolData) {
  const token = getStoredAdminToken();
  return await invokeAdminFunction({
    action: 'direct_add_tool',
    token,
    toolData,
  });
}

/**
 * Fetch User Favorites
 */
export async function fetchUserFavorites(userId) {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('ai_tool_favorites')
    .select('tool_id')
    .eq('user_id', userId);
  if (error) {
    console.error('Error fetching favorites:', error);
    return [];
  }
  return (data || []).map((row) => row.tool_id);
}

/**
 * Add Tool to Favorites
 */
export async function addFavorite(userId, toolId) {
  if (!userId || !toolId) return;
  const { error } = await supabase
    .from('ai_tool_favorites')
    .insert([{ user_id: userId, tool_id: toolId }]);
  if (error && error.code !== '23505') {
    throw error;
  }
}

/**
 * Remove Tool from Favorites
 */
export async function removeFavorite(userId, toolId) {
  if (!userId || !toolId) return;
  const { error } = await supabase
    .from('ai_tool_favorites')
    .delete()
    .eq('user_id', userId)
    .eq('tool_id', toolId);
  if (error) throw error;
}
