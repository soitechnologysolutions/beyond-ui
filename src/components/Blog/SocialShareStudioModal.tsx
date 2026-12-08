import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalContent,
  ModalFooter,
} from '../Modal';
import { Button } from '../Button';
import { Input } from '../Input';
import { Textarea } from '../Textarea';
import { Badge } from '../Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../Tabs';
import { SafeImage } from '../SafeImage';
import {
  Share2,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  MessageCircle,
  Twitter,
  Linkedin,
  Facebook,
  Send,
  Eye,
  Search,
  CheckCircle2,
  Tag,
  X,
  Smartphone,
  Save,
  Wand2,
  Mail,
  FileText,
} from 'lucide-react';
import {
  buildShareGatewayUrl,
  buildSocialShareUrls,
  formatShareSnippet,
  extractHashtags,
} from '../../utils/socialShare';
import { resolveMediaUrl } from '../../utils/media';

export interface SocialShareStudioItem {
  id: string | number;
  name?: string;
  title?: string;
  description?: string;
  excerpt?: string;
  category?: string;
  price?: number | string;
  duration?: number | string;
  imageUrl?: string;
  coverImage?: string;
  coverImageUrl?: string;
  seoMeta?: {
    metaTitle?: string;
    metaDescription?: string;
    ogImage?: string;
    ogImageUrl?: string;
    keywords?: string[] | string;
    [key: string]: any;
  };
  slug?: string;
  subdomain?: string;
  tags?: string[];
}

export interface SocialShareStudioModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: SocialShareStudioItem | null;
  type?: 'blog' | 'service' | 'product' | 'spa' | 'career' | 'page' | string;
  tenantName?: string;
  tenantSubdomain?: string;
  apiBaseUrl?: string;
  frontendOrigin?: string;
  brandLogo?: React.ReactNode;
  onSaveSeoMeta?: (savedMeta: any) => Promise<void> | void;
  readOnly?: boolean;
  resolveMediaUrl?: (path?: string | null, customBaseUrl?: string) => string;
}

export const SocialShareStudioModal: React.FC<SocialShareStudioModalProps> = ({
  open,
  onOpenChange,
  item,
  type = 'blog',
  tenantName,
  tenantSubdomain,
  apiBaseUrl,
  frontendOrigin,
  brandLogo,
  onSaveSeoMeta,
  readOnly = false,
  resolveMediaUrl: customResolveMediaUrl,
}) => {
  const [activeTab, setActiveTab] = useState<string>('preview');
  const [previewChannel, setPreviewChannel] = useState<'whatsapp' | 'facebook' | 'twitter' | 'google'>('whatsapp');
  const [copiedKind, setCopiedKind] = useState<'snippet' | 'url' | null>(null);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [newTag, setNewTag] = useState<string>('');

  // Editable SEO state
  const [metaTitle, setMetaTitle] = useState<string>('');
  const [metaDescription, setMetaDescription] = useState<string>('');
  const [ogImageUrl, setOgImageUrl] = useState<string>('');
  const [keywords, setKeywords] = useState<string[]>([]);

  // Base API origin for share gateway and dynamic cards
  const resolvedApiOrigin = useMemo(() => {
    if (apiBaseUrl) {
      return apiBaseUrl.replace(/\/api\/?$/i, '').replace(/\/$/, '');
    }
    if (typeof window !== 'undefined') {
      const globalBase =
        (window as any).__API_BASE_URL__ || (window as any).__BEYOND_MEDIA_BASE_URL__;
      if (globalBase) return String(globalBase).replace(/\/api\/?$/i, '').replace(/\/$/, '');
      return window.location.origin;
    }
    return 'https://zenora.app';
  }, [apiBaseUrl]);

  // Frontend origin for client redirection
  const resolvedFrontendOrigin = useMemo(() => {
    if (frontendOrigin) return frontendOrigin;
    if (typeof window !== 'undefined') return window.location.origin;
    return 'https://zenora.app';
  }, [frontendOrigin]);

  // Sole share link: Social Crawler Gateway URL
  const shareUrl = useMemo(() => {
    if (!item) return '';
    const identifier = item.slug || item.subdomain || item.id;
    return buildShareGatewayUrl({
      baseUrl: resolvedApiOrigin,
      type,
      id: identifier,
      frontendOrigin: resolvedFrontendOrigin,
    });
  }, [resolvedApiOrigin, type, item, resolvedFrontendOrigin]);

  // Dynamic vector social card image URL
  const dynamicCardUrl = useMemo(() => {
    if (!item) return '';
    const identifier = item.slug || item.subdomain || item.id;
    return `${resolvedApiOrigin}/api/og?type=${type}&id=${encodeURIComponent(String(identifier))}`;
  }, [resolvedApiOrigin, type, item]);

  // Sync state when item changes
  useEffect(() => {
    if (!item) return;

    const baseName = item.name || item.title || 'Platform Editorial';
    const brand = tenantName || 'Beyond Platform';
    const defaultTitle = `${baseName} | ${brand}`;

    const defaultDesc =
      item.description ||
      item.excerpt ||
      `Discover ${baseName} on ${brand}. Read verified publications, updates, and expert insights online.`;

    const existingMeta = item.seoMeta || {};

    setMetaTitle(existingMeta.metaTitle || defaultTitle);
    setMetaDescription(existingMeta.metaDescription || defaultDesc);
    setOgImageUrl(
      existingMeta.ogImageUrl ||
        existingMeta.ogImage ||
        item.imageUrl ||
        item.coverImage ||
        item.coverImageUrl ||
        dynamicCardUrl
    );

    let parsedKeywords: string[] = [];
    if (Array.isArray(existingMeta.keywords)) {
      parsedKeywords = existingMeta.keywords;
    } else if (typeof existingMeta.keywords === 'string') {
      parsedKeywords = existingMeta.keywords
        .split(',')
        .map(k => k.trim())
        .filter(Boolean);
    } else if (Array.isArray(item.tags) && item.tags.length > 0) {
      parsedKeywords = item.tags;
    } else if (item.category) {
      parsedKeywords = [item.category, 'Editorial', brand];
    }
    setKeywords(parsedKeywords);
    setSaveSuccess(false);
  }, [item, tenantName, dynamicCardUrl]);

  const mediaResolver = customResolveMediaUrl || resolveMediaUrl;
  const rawDisplayImage = ogImageUrl.trim() || dynamicCardUrl;
  const displayImage = mediaResolver(rawDisplayImage, resolvedApiOrigin);
  const displayTitle = metaTitle.trim() || item?.name || item?.title || 'Beyond Platform';
  const displayDesc =
    metaDescription.trim() ||
    item?.description ||
    item?.excerpt ||
    'Discover verified publications, insights, and updates.';
  const displayDomain = tenantSubdomain
    ? `${tenantSubdomain}.zenora.ke`
    : typeof window !== 'undefined'
    ? window.location.host
    : 'zenora.ke';

  const titleCharCount = metaTitle.length;
  const descCharCount = metaDescription.length;

  // Complete formatted share snippet containing title, text description, hashtags, and gateway link
  const fullShareSnippet = useMemo(() => {
    if (!item) return '';
    return formatShareSnippet({
      title: displayTitle,
      description: displayDesc,
      tags: keywords,
      url: shareUrl,
      mode: 'plain',
    });
  }, [item, displayTitle, displayDesc, keywords, shareUrl]);

  // Social share intent URLs with description and crawler gateway link
  const socialUrls = useMemo(() => {
    if (!item) {
      return {
        whatsapp: '',
        facebook: '',
        twitter: '',
        linkedin: '',
        telegram: '',
        email: '',
      };
    }
    return buildSocialShareUrls({
      title: displayTitle,
      description: displayDesc,
      tags: keywords,
      shareUrl,
    });
  }, [item, displayTitle, displayDesc, keywords, shareUrl]);

  const handleCopy = async (text: string, kind: 'snippet' | 'url') => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const input = document.createElement('textarea');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedKind(kind);
      setTimeout(() => setCopiedKind(null), 2500);
    } catch {
      setCopiedKind(kind);
      setTimeout(() => setCopiedKind(null), 2500);
    }
  };

  const handleCopySnippet = () => handleCopy(fullShareSnippet, 'snippet');
  const handleCopyUrlOnly = () => handleCopy(shareUrl, 'url');

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        const hashtags = extractHashtags(keywords);
        const tagsSuffix = hashtags.length > 0 ? `\n\n${hashtags.join(' ')}` : '';
        await navigator.share({
          title: displayTitle,
          text: `${displayDesc}${tagsSuffix}`,
          url: shareUrl,
        });
      } catch {
        // User cancelled or share failed
      }
    } else {
      handleCopySnippet();
    }
  };

  const handleSaveSeo = async () => {
    if (!onSaveSeoMeta) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      const payload = {
        metaTitle: metaTitle.trim(),
        metaDescription: metaDescription.trim(),
        ogImageUrl: ogImageUrl.trim(),
        ogImage: ogImageUrl.trim(),
        keywords,
      };
      await onSaveSeoMeta(payload);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save SEO metadata:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleAddTag = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return;
    e.preventDefault();
    const clean = newTag.trim();
    if (clean && !keywords.includes(clean)) {
      setKeywords([...keywords, clean]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setKeywords(keywords.filter(t => t !== tagToRemove));
  };

  const handleAutoGenerate = () => {
    if (!item) return;
    const baseName = item.name || item.title || '';
    const brand = tenantName || 'Beyond Platform';
    const category = item.category || 'Article';

    setMetaTitle(`${baseName} | ${brand}`);
    setMetaDescription(
      item.description || item.excerpt
        ? `${(item.description || item.excerpt || '').slice(0, 140)}...`
        : `Read verified insights and updates on ${baseName} by ${brand}.`
    );
    setOgImageUrl(dynamicCardUrl);
    if (category && !keywords.includes(category)) {
      setKeywords(Array.from(new Set([...keywords, category, 'Insights', brand])));
    }
  };

  if (!item) return null;

  return (
    <Modal open={open} onOpenChange={onOpenChange} size="xl">
      <ModalHeader className="pb-3 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-primary-600 via-primary-500 to-secondary-500 text-white shadow-md shadow-primary-500/20">
            <Share2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ModalTitle className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-gray-100 truncate">
                Social Share &amp; SEO Studio
              </ModalTitle>
              <Badge variant="default" className="capitalize shrink-0 text-[11px] px-2 py-0.5">
                {type}
              </Badge>
            </div>
            <ModalDescription className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 truncate">
              Social crawler gateway preview, rich card customization, and one-click sharing.
            </ModalDescription>
          </div>
        </div>
      </ModalHeader>

      <ModalContent className="pt-4 space-y-4 max-h-[75vh] overflow-y-auto">
        {/* Fast Link Bar: ONLY Social Crawler Gateway */}
        <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-primary-100 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400 shrink-0">
                <Share2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Social Crawler Gateway
                  </p>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 font-semibold border border-primary-200/50 dark:border-primary-800/50">
                    WhatsApp &amp; OG Bot Ready
                  </span>
                </div>
                <p className="text-xs font-mono font-medium text-gray-800 dark:text-gray-200 truncate select-all mt-0.5">
                  {shareUrl}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant={copiedKind === 'snippet' ? 'primary' : 'outline'}
                size="sm"
                onClick={handleCopySnippet}
                className="flex-1 sm:flex-none text-xs font-semibold gap-1.5"
                title="Copies title, text description, tags, and gateway link formatted for chat and social feeds"
              >
                {copiedKind === 'snippet' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKind === 'snippet' ? 'Copied Full Snippet!' : 'Copy Share Snippet'}
              </Button>

              <Button
                type="button"
                variant={copiedKind === 'url' ? 'primary' : 'ghost'}
                size="sm"
                onClick={handleCopyUrlOnly}
                className="text-xs font-medium gap-1 text-gray-600 dark:text-gray-300"
                title="Copies only the crawler gateway URL"
              >
                {copiedKind === 'url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKind === 'url' ? 'Copied URL!' : 'Link Only'}
              </Button>

              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleNativeShare}
                  className="text-xs font-semibold gap-1.5"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Share
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Tabbed Studio Interface */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-3 w-full bg-gray-100 dark:bg-gray-800/80 p-1 rounded-xl">
            <TabsTrigger value="preview" className="text-xs sm:text-sm font-semibold gap-1.5">
              <Eye className="w-3.5 h-3.5" />
              Live Previews
            </TabsTrigger>
            <TabsTrigger value="editor" className="text-xs sm:text-sm font-semibold gap-1.5">
              <Wand2 className="w-3.5 h-3.5" />
              SEO Customizer
            </TabsTrigger>
            <TabsTrigger value="share" className="text-xs sm:text-sm font-semibold gap-1.5">
              <Send className="w-3.5 h-3.5" />
              One-Click Share
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: LIVE PREVIEWS */}
          <TabsContent value="preview" className="space-y-4 pt-3">
            {/* Channel Switcher */}
            <div className="flex flex-wrap items-center gap-2 border-b border-gray-200/80 dark:border-gray-800 pb-2">
              <button
                type="button"
                onClick={() => setPreviewChannel('whatsapp')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  previewChannel === 'whatsapp'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp &amp; Chat
              </button>

              <button
                type="button"
                onClick={() => setPreviewChannel('facebook')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  previewChannel === 'facebook'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                <Facebook className="w-3.5 h-3.5" />
                Facebook &amp; LinkedIn
              </button>

              <button
                type="button"
                onClick={() => setPreviewChannel('twitter')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  previewChannel === 'twitter'
                    ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                <Twitter className="w-3.5 h-3.5" />
                Twitter / X Card
              </button>

              <button
                type="button"
                onClick={() => setPreviewChannel('google')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  previewChannel === 'google'
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                Google SERP
              </button>
            </div>

            {/* CHANNEL PREVIEW RENDERS */}
            {previewChannel === 'whatsapp' && (
              <div className="p-4 sm:p-6 rounded-2xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/50 flex justify-center">
                <div className="max-w-sm w-full bg-white dark:bg-gray-900 rounded-2xl shadow-md border border-gray-200/80 dark:border-gray-800 overflow-hidden">
                  <div className="p-2.5 bg-emerald-600 text-white flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp Chat Link Preview
                    </span>
                    <span className="text-[10px] opacity-80">12:30 PM</span>
                  </div>
                  <div className="relative aspect-[1.91/1] w-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <SafeImage
                      src={displayImage}
                      alt={displayTitle}
                      className="w-full h-full object-cover"
                      fallbackSrc={dynamicCardUrl}
                    />
                    {brandLogo && (
                      <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-emerald-500/40 flex items-center gap-1.5 shadow-sm">
                        {brandLogo}
                      </div>
                    )}
                  </div>
                  <div className="p-3 bg-gray-50/80 dark:bg-gray-800/80 border-t border-gray-100 dark:border-gray-800">
                    <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      {displayDomain}
                    </p>
                    <p className="text-sm font-bold text-gray-900 dark:text-gray-100 line-clamp-1 mt-0.5">
                      {displayTitle}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 mt-1 leading-relaxed">
                      {displayDesc}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {previewChannel === 'facebook' && (
              <div className="p-4 sm:p-6 rounded-2xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/50 flex justify-center">
                <div className="max-w-md w-full bg-white dark:bg-gray-900 rounded-2xl shadow-md border border-gray-200/80 dark:border-gray-800 overflow-hidden">
                  <div className="p-3 flex items-center gap-2.5 border-b border-gray-100 dark:border-gray-800">
                    <div className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center text-white text-xs font-bold border border-primary-500/30">
                      {brandLogo || (tenantName ? tenantName.charAt(0) : 'B')}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-900 dark:text-gray-100">
                        {tenantName || 'Beyond Platform'}
                      </p>
                      <p className="text-[10px] text-gray-500">Official Editorial &bull; Just now</p>
                    </div>
                  </div>
                  <div className="relative aspect-[1.91/1] w-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <SafeImage
                      src={displayImage}
                      alt={displayTitle}
                      className="w-full h-full object-cover"
                      fallbackSrc={dynamicCardUrl}
                    />
                  </div>
                  <div className="p-3.5 bg-gray-50/90 dark:bg-gray-800/80">
                    <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      {displayDomain.toUpperCase()}
                    </p>
                    <p className="text-sm font-bold text-gray-900 dark:text-gray-100 line-clamp-2 mt-0.5 leading-snug">
                      {displayTitle}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 mt-1 leading-relaxed">
                      {displayDesc}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {previewChannel === 'twitter' && (
              <div className="p-4 sm:p-6 rounded-2xl bg-gray-100 dark:bg-gray-950 border border-gray-300 dark:border-gray-800 flex justify-center">
                <div className="max-w-md w-full bg-white dark:bg-gray-900 rounded-2xl shadow-md border border-gray-200 dark:border-gray-800 overflow-hidden">
                  <div className="p-3 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800">
                    <div className="w-7 h-7 rounded-full bg-primary-600 text-white flex items-center justify-center text-[10px] font-bold">
                      {tenantName ? tenantName.charAt(0) : 'B'}
                    </div>
                    <span className="text-xs font-bold text-gray-900 dark:text-gray-100">
                      {tenantName || 'Beyond Platform'}
                    </span>
                    <span className="text-xs text-gray-500">&bull; 1m</span>
                  </div>
                  <div className="p-3 text-xs text-gray-800 dark:text-gray-200">
                    {displayTitle}
                  </div>
                  <div className="mx-3 mb-3 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <div className="relative aspect-[1.91/1] w-full bg-gray-100 dark:bg-gray-800">
                      <SafeImage
                        src={displayImage}
                        alt={displayTitle}
                        className="w-full h-full object-cover"
                        fallbackSrc={dynamicCardUrl}
                      />
                    </div>
                    <div className="p-2.5 bg-gray-50/80 dark:bg-gray-800/80">
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">{displayDomain}</p>
                      <p className="text-xs font-bold text-gray-900 dark:text-gray-100 line-clamp-1 mt-0.5">
                        {displayTitle}
                      </p>
                      <p className="text-[11px] text-gray-600 dark:text-gray-400 line-clamp-1 mt-0.5">
                        {displayDesc}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {previewChannel === 'google' && (
              <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                <div className="max-w-xl mx-auto space-y-1">
                  <div className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                    <div className="w-4 h-4 rounded-full bg-primary-600 text-white flex items-center justify-center text-[10px] font-bold">
                      {tenantName ? tenantName.charAt(0) : 'B'}
                    </div>
                    <span className="font-semibold">{tenantName || 'Beyond Platform'}</span>
                    <span className="text-gray-400">&bull;</span>
                    <span className="text-gray-500 font-mono text-[11px] truncate">
                      https://{displayDomain}/{type}s/{item.slug || item.id}
                    </span>
                  </div>
                  <p className="text-base sm:text-lg font-semibold text-primary-600 dark:text-primary-400 hover:underline cursor-pointer line-clamp-1">
                    {displayTitle}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
                    {displayDesc}
                  </p>
                </div>
              </div>
            )}
          </TabsContent>

          {/* TAB 2: SEO CUSTOMIZER */}
          <TabsContent value="editor" className="space-y-4 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                Tune Search &amp; Social Metadata
              </span>
              <button
                type="button"
                onClick={handleAutoGenerate}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Fill High Quality Defaults
              </button>
            </div>

            {/* Meta Title */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-bold text-gray-800 dark:text-gray-200">
                  Open Graph &amp; Meta Title
                </label>
                <span
                  className={`font-mono text-[11px] font-semibold ${
                    titleCharCount >= 50 && titleCharCount <= 60
                      ? 'text-success-600 dark:text-success-400'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {titleCharCount}/60 chars {titleCharCount >= 50 && titleCharCount <= 60 && '✓ Optimal'}
                </span>
              </div>
              <Input
                value={metaTitle}
                onChange={(e: any) => setMetaTitle(e.target.value)}
                placeholder="Catchy social title..."
                className="w-full text-xs sm:text-sm"
                disabled={readOnly}
              />
              <p className="text-[11px] text-gray-500">
                Optimal length: 50-60 characters. Appears as the bold card headline on social feeds.
              </p>
            </div>

            {/* Meta Description */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-bold text-gray-800 dark:text-gray-200">
                  Meta Description &amp; Excerpt
                </label>
                <span
                  className={`font-mono text-[11px] font-semibold ${
                    descCharCount >= 120 && descCharCount <= 160
                      ? 'text-success-600 dark:text-success-400'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {descCharCount}/160 chars {descCharCount >= 120 && descCharCount <= 160 && '✓ Optimal'}
                </span>
              </div>
              <Textarea
                value={metaDescription}
                onChange={(e: any) => setMetaDescription(e.target.value)}
                placeholder="Compelling description summarizing the offering..."
                rows={3}
                className="w-full text-xs sm:text-sm"
                disabled={readOnly}
              />
              <p className="text-[11px] text-gray-500">
                Optimal length: 120-160 characters. Included in WhatsApp / chat messages and social cards.
              </p>
            </div>

            {/* OG Image URL */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-bold text-gray-800 dark:text-gray-200">
                  Social Share Image (1200 &times; 630)
                </label>
                <button
                  type="button"
                  onClick={() => setOgImageUrl(dynamicCardUrl)}
                  className="text-[11px] font-bold text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
                >
                  Reset to Dynamic Vector Card
                </button>
              </div>
              <Input
                value={ogImageUrl}
                onChange={(e: any) => setOgImageUrl(e.target.value)}
                placeholder="https://... image URL"
                className="w-full text-xs sm:text-sm"
                disabled={readOnly}
              />
            </div>

            {/* Keywords / Search Tags */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-800 dark:text-gray-200">
                SEO Search Tags &amp; Hashtags
              </label>
              <div className="flex items-center gap-2">
                <Input
                  value={newTag}
                  onChange={(e: any) => setNewTag(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder="e.g. Technology, AI, Productivity"
                  className="flex-1 text-xs"
                  disabled={readOnly}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddTag}
                  className="text-xs font-semibold shrink-0"
                  disabled={readOnly || !newTag.trim()}
                >
                  <Tag className="w-3.5 h-3.5 mr-1" />
                  Add Tag
                </Button>
              </div>

              {keywords.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {keywords.map(tag => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800"
                    >
                      #{tag.replace(/^#/, '')}
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                          className="hover:text-danger-500 cursor-pointer ml-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Save Button */}
            {!readOnly && onSaveSeoMeta && (
              <div className="pt-2 flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  Changes save to database and immediately update social bot crawler tags.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleSaveSeo}
                  disabled={saving}
                  className="gap-1.5 text-xs font-bold"
                >
                  {saving ? (
                    'Saving...'
                  ) : saveSuccess ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-white" />
                      Saved Successfully!
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save SEO Settings
                    </>
                  )}
                </Button>
              </div>
            )}
          </TabsContent>

          {/* TAB 3: ONE-CLICK SHARE */}
          <TabsContent value="share" className="space-y-4 pt-3">
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Share directly to your social and messaging accounts. All share channels include your title, text description, hashtags, and crawler gateway link.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* WhatsApp */}
              <a
                href={socialUrls.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between text-emerald-800 dark:text-emerald-300 transition-all shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-emerald-600 text-white">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold">WhatsApp</p>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      Message with description &amp; card
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-emerald-500" />
              </a>

              {/* Twitter / X */}
              <a
                href={socialUrls.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-700 flex items-center justify-between text-gray-900 dark:text-gray-100 transition-all shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900">
                    <Twitter className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold">X / Twitter</p>
                    <p className="text-[11px] text-gray-500">Post with description &amp; tags</p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400" />
              </a>

              {/* LinkedIn */}
              <a
                href={socialUrls.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 hover:bg-blue-100 dark:hover:bg-blue-900/40 border border-blue-200 dark:border-blue-800 flex items-center justify-between text-blue-800 dark:text-blue-300 transition-all shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-blue-700 text-white">
                    <Linkedin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold">LinkedIn</p>
                    <p className="text-[11px] text-blue-600 dark:text-blue-400">Share to network with rich card</p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-blue-500" />
              </a>

              {/* Facebook */}
              <a
                href={socialUrls.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between text-indigo-800 dark:text-indigo-300 transition-all shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-indigo-600 text-white">
                    <Facebook className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold">Facebook</p>
                    <p className="text-[11px] text-indigo-600 dark:text-indigo-400">Share with quote &amp; preview</p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-indigo-500" />
              </a>

              {/* Telegram */}
              <a
                href={socialUrls.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/30 hover:bg-sky-100 dark:hover:bg-sky-900/40 border border-sky-200 dark:border-sky-800 flex items-center justify-between text-sky-800 dark:text-sky-300 transition-all shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-sky-500 text-white">
                    <Send className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold">Telegram</p>
                    <p className="text-[11px] text-sky-600 dark:text-sky-400">Send with text &amp; tags</p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-sky-500" />
              </a>

              {/* Email */}
              <a
                href={socialUrls.email}
                className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/30 hover:bg-purple-100 dark:hover:bg-purple-900/40 border border-purple-200 dark:border-purple-800 flex items-center justify-between text-purple-800 dark:text-purple-300 transition-all shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-purple-600 text-white">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold">Email</p>
                    <p className="text-[11px] text-purple-600 dark:text-purple-400">Formatted email message</p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-purple-500" />
              </a>
            </div>

            {/* Interactive Share Snippet Box */}
            <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                  <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                    Full Share Snippet Preview
                  </span>
                </div>
                <span className="text-[10px] text-gray-500">
                  Exact text copied to clipboard
                </span>
              </div>
              <pre className="p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-xs font-sans text-gray-800 dark:text-gray-200 whitespace-pre-wrap select-all max-h-36 overflow-y-auto leading-relaxed">
                {fullShareSnippet}
              </pre>
              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyUrlOnly}
                  className="text-xs font-semibold gap-1.5"
                >
                  {copiedKind === 'url' ? <Check className="w-3.5 h-3.5 text-success-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKind === 'url' ? 'Copied URL!' : 'Copy URL Only'}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleCopySnippet}
                  className="text-xs font-semibold gap-1.5"
                >
                  {copiedKind === 'snippet' ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKind === 'snippet' ? 'Copied Full Snippet!' : 'Copy Full Snippet'}
                </Button>
              </div>
            </div>

            {/* Social Crawler Debuggers */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
              <p className="text-xs font-bold text-gray-700 dark:text-gray-300 mb-2">
                Crawler Debuggers &amp; Cache Clearing
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://developers.facebook.com/tools/debug/?q=${encodeURIComponent(shareUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300"
                >
                  <Facebook className="w-3.5 h-3.5 text-blue-600" />
                  Meta / WhatsApp Debugger
                </a>
                <a
                  href={`https://www.linkedin.com/post-inspector/inspect/${encodeURIComponent(shareUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300"
                >
                  <Linkedin className="w-3.5 h-3.5 text-blue-700" />
                  LinkedIn Inspector
                </a>
                <a
                  href={`https://cards-dev.twitter.com/validator`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300"
                >
                  <Twitter className="w-3.5 h-3.5 text-gray-800 dark:text-white" />
                  Twitter Card Validator
                </a>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </ModalContent>

      <ModalFooter className="pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
        <span className="text-xs text-gray-500">
          Powered by Open Graph &amp; Social Crawler Gateway
        </span>
        <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
          Close
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export {
  buildShareGatewayUrl,
  buildSocialShareUrls,
  formatShareSnippet,
  extractHashtags,
};
export default SocialShareStudioModal;
