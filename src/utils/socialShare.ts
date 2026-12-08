/**
 * Social Sharing and Gateway URL Helpers
 * Provides unified, crawler-safe social sharing utilities with rich meta tag & description attachments.
 */

export interface FormatShareSnippetOptions {
  title: string;
  description?: string;
  tags?: string[] | string;
  url: string;
  mode?: 'whatsapp' | 'social' | 'plain' | 'copy';
  boldTitle?: boolean;
}

export interface BuildShareGatewayOptions {
  baseUrl?: string;
  type: string;
  id: string | number;
  frontendOrigin?: string;
}

export interface BuildSocialShareUrlsOptions {
  title: string;
  description?: string;
  tags?: string[] | string;
  shareUrl: string;
}

/**
 * Extracts normalized hashtags array from string or array of tags.
 */
export function extractHashtags(tags?: string[] | string): string[] {
  if (!tags) return [];
  if (Array.isArray(tags)) {
    return tags
      .map(t => {
        const clean = String(t || '').trim().replace(/^#/, '').replace(/\s+/g, '');
        return clean ? `#${clean}` : '';
      })
      .filter(Boolean);
  }
  if (typeof tags === 'string') {
    return tags
      .split(/[,\s]+/)
      .map(t => {
        const clean = t.trim().replace(/^#/, '').replace(/\s+/g, '');
        return clean ? `#${clean}` : '';
      })
      .filter(Boolean);
  }
  return [];
}

/**
 * Formats a rich share snippet with title, text description, hashtags/meta tags, and the crawler gateway URL.
 * Matches the WhatsApp rich message structure across all sharing and clipboard operations.
 */
export function formatShareSnippet(options: FormatShareSnippetOptions): string {
  const { title, description, tags, url, mode = 'plain', boldTitle = false } = options;
  const cleanTitle = (title || '').trim();
  const cleanDesc = (description || '').trim();
  const hashtags = extractHashtags(tags);
  const hashtagsStr = hashtags.join(' ');

  const titleFormatted = mode === 'whatsapp' || boldTitle ? `*${cleanTitle}*` : cleanTitle;
  const parts: string[] = [];

  if (titleFormatted) parts.push(titleFormatted);
  if (cleanDesc) parts.push(cleanDesc);
  if (hashtagsStr) parts.push(hashtagsStr);
  if (url) parts.push(url.trim());

  return parts.join('\n\n');
}

/**
 * Resolves the Social Crawler Gateway URL.
 * Automatically injects the frontend origin query parameter for seamless human redirection.
 */
export function buildShareGatewayUrl(options: BuildShareGatewayOptions): string {
  const { baseUrl, type, id, frontendOrigin } = options;

  let apiOrigin = baseUrl;
  if (!apiOrigin && typeof window !== 'undefined') {
    apiOrigin =
      (window as any).__API_BASE_URL__ ||
      (window as any).__BEYOND_MEDIA_BASE_URL__ ||
      window.location.origin;
  }
  if (!apiOrigin) {
    apiOrigin = 'https://zenora.app';
  }
  apiOrigin = apiOrigin.replace(/\/api\/?$/i, '').replace(/\/$/, '');

  let resolvedOrigin = frontendOrigin;
  if (!resolvedOrigin && typeof window !== 'undefined') {
    resolvedOrigin = window.location.origin;
  }

  const originParam = resolvedOrigin ? `?origin=${encodeURIComponent(resolvedOrigin)}` : '';
  const cleanType = String(type || 'blog').toLowerCase();
  const cleanId = encodeURIComponent(String(id || ''));

  return `${apiOrigin}/share/${cleanType}/${cleanId}${originParam}`;
}

/**
 * Builds direct sharing URLs for WhatsApp, Twitter/X, Telegram, Facebook, LinkedIn, and Email,
 * ensuring all channels receive the text description, meta tags, and crawler gateway link.
 */
export function buildSocialShareUrls(
  options: BuildSocialShareUrlsOptions
): Record<'whatsapp' | 'twitter' | 'telegram' | 'facebook' | 'linkedin' | 'email', string> {
  const { title, description, tags, shareUrl } = options;
  const cleanTitle = (title || '').trim();
  const cleanDesc = (description || '').trim();
  const hashtags = extractHashtags(tags);
  const rawTagsComma = hashtags.map(t => t.replace(/^#/, '')).join(',');
  const hashtagsStr = hashtags.join(' ');

  // 1. WhatsApp with rich text description and gateway URL
  const whatsappText = formatShareSnippet({
    title: cleanTitle,
    description: cleanDesc,
    tags,
    url: shareUrl,
    mode: 'whatsapp',
  });
  const whatsapp = `https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappText)}`;

  // 2. Twitter / X with title, description, gateway link, and hashtags
  const twitterText = cleanDesc ? `${cleanTitle}\n\n${cleanDesc}` : cleanTitle;
  const twitter = `https://twitter.com/intent/tweet?text=${encodeURIComponent(twitterText)}&url=${encodeURIComponent(
    shareUrl
  )}${rawTagsComma ? `&hashtags=${encodeURIComponent(rawTagsComma)}` : ''}`;

  // 3. Telegram with title, description, hashtags, and gateway link
  const telegramDescPart = cleanDesc ? `\n\n${cleanDesc}` : '';
  const telegramTagsPart = hashtagsStr ? `\n\n${hashtagsStr}` : '';
  const telegramText = `${cleanTitle}${telegramDescPart}${telegramTagsPart}`;
  const telegram = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(
    telegramText
  )}`;

  // 4. Facebook with quote parameter containing title and description
  const fbQuote = cleanDesc ? `${cleanTitle} — ${cleanDesc}` : cleanTitle;
  const facebook = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl
  )}&quote=${encodeURIComponent(fbQuote)}`;

  // 5. LinkedIn with gateway link
  const linkedin = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;

  // 6. Email with subject and rich body containing description, tags, and gateway link
  const emailBodyParts: string[] = [];
  if (cleanTitle) emailBodyParts.push(cleanTitle);
  if (cleanDesc) emailBodyParts.push(cleanDesc);
  if (hashtagsStr) emailBodyParts.push(hashtagsStr);
  if (shareUrl) emailBodyParts.push(`Read more: ${shareUrl}`);
  const email = `mailto:?subject=${encodeURIComponent(cleanTitle)}&body=${encodeURIComponent(
    emailBodyParts.join('\n\n')
  )}`;

  return {
    whatsapp,
    twitter,
    telegram,
    facebook,
    linkedin,
    email,
  };
}
