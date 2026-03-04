/**
 * File URL utilities for clean, branded URLs
 * Converts Supabase Storage URLs to branded domain URLs via proxy
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SERVE_FILE_ENDPOINT = `${SUPABASE_URL}/functions/v1/serve-file`;

/**
 * Extract bucket and path from a full Supabase Storage URL
 * Example: https://xyz.supabase.co/storage/v1/object/public/platform-assets/logo.png
 * Returns: { bucket: 'platform-assets', path: 'logo.png' }
 */
export function parseSupabaseUrl(url: string): { bucket: string; path: string } | null {
  try {
    const urlObj = new URL(url);

    // Check if it's a Supabase storage URL
    if (!urlObj.pathname.includes('/storage/v1/object/public/')) {
      return null;
    }

    // Extract bucket and path
    const parts = urlObj.pathname.split('/storage/v1/object/public/')[1];
    if (!parts) return null;

    const [bucket, ...pathParts] = parts.split('/');
    const path = pathParts.join('/');

    if (!bucket || !path) return null;

    return { bucket, path };
  } catch {
    return null;
  }
}

/**
 * Convert a Supabase Storage URL to a clean branded URL
 *
 * @param supabaseUrl - Full Supabase Storage URL
 * @returns Clean branded URL via proxy
 *
 * @example
 * // Input: https://xyz.supabase.co/storage/v1/object/public/platform-assets/logo.png
 * // Output: https://xyz.supabase.co/functions/v1/serve-file/platform-assets/logo.png
 */
export function getCleanFileUrl(supabaseUrl: string | null | undefined): string | null {
  if (!supabaseUrl) return null;

  // If it's already a serve-file URL, return as-is
  if (supabaseUrl.includes('/serve-file/')) {
    return supabaseUrl;
  }

  // Parse the Supabase URL
  const parsed = parseSupabaseUrl(supabaseUrl);
  if (!parsed) {
    // If parsing fails, return original URL (fallback)
    return supabaseUrl;
  }

  // Build clean URL
  return `${SERVE_FILE_ENDPOINT}/${parsed.bucket}/${parsed.path}`;
}

/**
 * Build a clean file URL from bucket and path
 *
 * @param bucket - Storage bucket name
 * @param path - File path within bucket
 * @returns Clean branded URL
 *
 * @example
 * buildFileUrl('platform-assets', 'logo.png')
 * // Returns: https://xyz.supabase.co/functions/v1/serve-file/platform-assets/logo.png
 */
export function buildFileUrl(bucket: string, path: string): string {
  return `${SERVE_FILE_ENDPOINT}/${bucket}/${path}`;
}

/**
 * Get the display URL for UI (shortened, without domain)
 *
 * @param fullUrl - Full URL (Supabase or proxied)
 * @returns Shortened URL for display
 *
 * @example
 * getDisplayUrl('https://xyz.supabase.co/functions/v1/serve-file/platform-assets/logo.png')
 * // Returns: '/files/logo.png'
 */
export function getDisplayUrl(fullUrl: string | null | undefined): string | null {
  if (!fullUrl) return null;

  try {
    const url = new URL(fullUrl);

    // If it's a serve-file URL, extract the file name
    if (url.pathname.includes('/serve-file/')) {
      const parts = url.pathname.split('/');
      const filename = parts[parts.length - 1];
      return `/files/${filename}`;
    }

    // If it's a Supabase storage URL, extract the file name
    if (url.pathname.includes('/storage/v1/object/public/')) {
      const parts = url.pathname.split('/');
      const filename = parts[parts.length - 1];
      return `/files/${filename}`;
    }

    return fullUrl;
  } catch {
    return fullUrl;
  }
}

/**
 * Hook version for React components
 */
export function useCleanFileUrl(supabaseUrl: string | null | undefined): string | null {
  return getCleanFileUrl(supabaseUrl);
}
