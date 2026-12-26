import React, { useEffect, useState, useRef, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CodeHighlight } from '../CodeHighlight/CodeHighlight';
import { MermaidDiagram, preloadMermaidDiagrams } from '../Diagram/MermaidDiagram';
import { BlogEmbedPlayer } from './BlogEmbedPlayer';
import { GraphQLViewer } from './GraphQLViewer';
import {
  Calendar,
  Clock,
  Tag,
  Share2,
  Heart,
  MessageCircle,
  Eye,
  ChevronLeft,
  Facebook,
  Twitter,
  Linkedin,
  Link as LinkIcon,
  Paperclip,
  Download,
  FileText,
  Music,
  Video,
  Archive,
  Image as ImageIcon,
  Info,
  Lightbulb,
  AlertCircle,
  AlertTriangle,
  ShieldAlert,
  SmilePlus,
  Sparkles,
  X,
  Printer,
} from 'lucide-react';
import { Button } from '../Button';
import { Card, CardContent } from '../Card';
import { Badge } from '../Badge';
import { Avatar, AvatarImage, AvatarFallback } from '../Avatar';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { showToast } from '../Toast';
import { useBlogNavigation } from './hooks/useBlogNavigation';
import {
  BlogCommentSection,
  AVAILABLE_BLOG_REACTIONS,
  isStickerReaction,
  getStickerUrlFromReaction,
  SAMPLE_STICKERS,
} from './BlogCommentSection';
import { BlogSidebar } from './BlogSidebar';
import { BlogTableOfContents } from './BlogTableOfContents';
import { BlogNewsletterCard } from './BlogNewsletterCard';
import { BlogPdfViewerModal } from './BlogPdfViewerModal';
import { SocialShareStudioModal } from './SocialShareStudioModal';
import { useBlogLayout } from './BlogLayout';
import { cn } from '../../utils/cn';
import { SafeImage } from '../SafeImage';
import { resolveMediaUrl as defaultResolveMediaUrl } from '../../utils/media';
import {
  buildShareGatewayUrl,
  buildSocialShareUrls,
  formatShareSnippet,
} from '../../utils/socialShare';
import { exportBlogPostToPdf } from '../../utils/blogPdfExport';
import {
  type BlogPost,
  type BlogCategory,
  type BlogComment,
  type BlogAttachment,
  type BlogTocOptions,
  type BlogNewsletterSubscribeFn,
  getBlogPostViews,
} from './types';
import { sampleBlogPosts } from './data/sampleData';

export interface SingleBlogViewProps extends BlogTocOptions {
  postId?: string | number;
  post?: BlogPost;
  allPosts?: BlogPost[];
  categories?: BlogCategory[];
  comments?: BlogComment[];
  onBackClick?: () => void;
  onPostClick?: (post: BlogPost) => void;
  onLikePost?: (postId: string) => void;
  onSharePost?: (postId: string, platform: string) => void;
  onOpenShareStudio?: (post: BlogPost) => void;
  showShareStudio?: boolean;
  onAddComment?: (
    content: string,
    parentId?: string,
    stickerUrl?: string,
    mediaUrl?: string
  ) => Promise<void>;
  onLikeComment?: (commentId: string) => void;
  onDislikeComment?: (commentId: string) => void;
  onReportComment?: (commentId: string) => void;
  currentUserId?: string | number;
  currentUserRole?: string;
  currentUserName?: string;
  currentUserAvatar?: string;
  onTogglePostReaction?: (postId: string, emoji: string) => void;
  onToggleCommentReaction?: (commentId: string, emoji: string) => void;
  onDeleteComment?: (commentId: string) => Promise<void>;
  onUploadMedia?: (file: File) => Promise<string>;
  renderEmojiStickerPicker?: (props: {
    isOpen: boolean;
    onClose: () => void;
    onSelectEmoji: (emoji: string) => void;
    onSelectSticker: (sticker: { url?: string; imageUrl?: string; name?: string }) => void;
    initialTab?: 'emojis' | 'stickers';
  }) => React.ReactNode;
  onRequireAuth?: () => void;
  className?: string;
  maxWidth?: '7xl' | '6xl' | '5xl' | '4xl' | 'full' | 'none';
  noPadding?: boolean;
  onSubscribeNewsletter?: BlogNewsletterSubscribeFn;
  showNewsletter?: boolean;
  newsletterTitle?: string;
  newsletterDescription?: string;
  newsletterPlaceholder?: string;
  newsletterButtonText?: string;
  resolveMediaUrl?: (url?: string) => string;
  apiBaseUrl?: string;
  onExportPdf?: (post: BlogPost) => void;
  showExportPdf?: boolean;
  tenantName?: string;
  brandName?: string;
  /**
   * Whether to hide the article title heading (e.g. when embedded in a page that already provides its own hero title).
   * Defaults to false.
   */
  hideTitle?: boolean;
  /**
   * Whether to hide the top back button and breadcrumb navigation (e.g. when the host page provides its own navigation).
   * Defaults to false.
   */
  hideBreadcrumbs?: boolean;
  /**
   * Whether to hide the entire article header block (category badges, tags, title, author meta bar).
   * Defaults to false.
   */
  hideHeader?: boolean;
  /**
   * Custom label for the back button. Defaults to 'Back to Articles'.
   */
  backButtonText?: string;
  /**
   * Custom label for the root breadcrumb link. Defaults to 'Journal'.
   */
  breadcrumbRootText?: string;
  /**
   * Optional custom renderer for the hero cover image.
   * Allows full customization of cover photo resilience, aspect ratio, and layout.
   */
  renderCoverImage?: (
    post: BlogPost,
    resolveMedia: (url?: string | null) => string
  ) => React.ReactNode;
  /**
   * Optional custom renderer for embedded document or publication reader (e.g. MediaPlayer / DocumentViewer).
   * Rendered prominently at the start of the publication body.
   */
  renderDocument?: (
    post: BlogPost,
    resolveMedia: (url?: string | null) => string
  ) => React.ReactNode;
  /**
   * Optional custom renderer for content after the main markdown body (e.g. metrics, citation, artifacts).
   */
  renderAfterContent?: (
    post: BlogPost,
    resolveMedia: (url?: string | null) => string
  ) => React.ReactNode;
  /**
   * Callback when an attachment is previewed (e.g. PDF preview).
   */
  onPreviewAttachment?: (attachment: BlogAttachment) => void;
  /**
   * Optional custom renderer for the PDF viewer modal.
   */
  renderPdfViewerModal?: (props: {
    isOpen: boolean;
    attachment: BlogAttachment | null;
    onClose: () => void;
    resolveMediaUrl?: (url?: string) => string;
  }) => React.ReactNode;
  /**
   * Whether to hide the comments section (e.g. when disabled or when custom discussion thread is rendered).
   * Defaults to false.
   */
  hideComments?: boolean;
  /**
   * Whether to show comments. If explicitly false, comments section is omitted.
   * Defaults to true.
   */
  showComments?: boolean;
  /**
   * Optional custom renderer for comments section (e.g. specialized project discussion thread).
   * When provided, replaces the default BlogCommentSection.
   */
  renderComments?: (
    post: BlogPost,
    resolveMedia: (url?: string | null) => string
  ) => React.ReactNode;
  /**
   * Optional custom date formatter for published/timeline dates.
   * If not provided, dates are formatted using SingleBlogView's resilient date parser.
   */
  formatDate?: (dateString: string) => string;
  /**
   * Whether to hide the author bio card.
   * Defaults to false.
   */
  hideAuthorBio?: boolean;
  /**
   * Optional custom renderer for author bio card.
   * When provided, replaces the default author bio Card.
   */
  renderAuthorBio?: (
    author: BlogPost['author'] | undefined,
    resolveMedia: (url?: string | null) => string
  ) => React.ReactNode;
  /**
   * Whether to hide the related posts / articles section at the bottom.
   * Useful when the host page renders a specialized section (e.g. "More Case Studies from Author").
   * Defaults to false.
   */
  hideRelatedPosts?: boolean;
  /**
   * Optional custom renderer for the related posts section.
   * When provided, replaces the default Related Articles card grid.
   */
  renderRelatedPosts?: (
    relatedPosts: BlogPost[],
    resolveMedia: (url?: string | null) => string
  ) => React.ReactNode;
  /**
   * Optional custom title for the related posts section.
   * Defaults to 'Related Articles'.
   */
  relatedPostsTitle?: string;
  /**
   * Whether to hide the related posts navigation block in the sidebar.
   * Defaults to false.
   */
  hideSidebarNavigation?: boolean;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface AlertThemeConfig {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  borderClass: string;
  bgClass: string;
  textClass: string;
  iconClass: string;
}

const ALERT_CONFIG: Record<string, AlertThemeConfig> = {
  NOTE: {
    title: 'Note',
    icon: Info,
    borderClass: 'border-blue-500',
    bgClass: 'bg-blue-50/70 dark:bg-blue-950/25',
    textClass: 'text-blue-950 dark:text-blue-100',
    iconClass: 'text-blue-600 dark:text-blue-400',
  },
  TIP: {
    title: 'Tip',
    icon: Lightbulb,
    borderClass: 'border-emerald-500',
    bgClass: 'bg-emerald-50/70 dark:bg-emerald-950/25',
    textClass: 'text-emerald-950 dark:text-emerald-100',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  IMPORTANT: {
    title: 'Important',
    icon: AlertCircle,
    borderClass: 'border-indigo-500',
    bgClass: 'bg-indigo-50/70 dark:bg-indigo-950/25',
    textClass: 'text-indigo-950 dark:text-indigo-100',
    iconClass: 'text-indigo-600 dark:text-indigo-400',
  },
  WARNING: {
    title: 'Warning',
    icon: AlertTriangle,
    borderClass: 'border-amber-500',
    bgClass: 'bg-amber-50/70 dark:bg-amber-950/25',
    textClass: 'text-amber-950 dark:text-amber-100',
    iconClass: 'text-amber-600 dark:text-amber-400',
  },
  CAUTION: {
    title: 'Caution',
    icon: ShieldAlert,
    borderClass: 'border-rose-500',
    bgClass: 'bg-rose-50/70 dark:bg-rose-950/25',
    textClass: 'text-rose-950 dark:text-rose-100',
    iconClass: 'text-rose-600 dark:text-rose-400',
  },
};

function parseAlertBlockquote(children: React.ReactNode) {
  const childArray = React.Children.toArray(children);
  if (childArray.length === 0) return null;

  const firstChild: any = childArray[0];
  if (!firstChild || !firstChild.props) return null;

  const pChildren = React.Children.toArray(firstChild.props.children);
  if (pChildren.length === 0) return null;

  const firstPChild = pChildren[0];
  if (typeof firstPChild !== 'string') return null;

  const match = firstPChild.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/is);
  if (!match) return null;

  const alertType = match[1].toUpperCase();
  const remainingText = match[2];

  const newPChildren = [
    remainingText ? remainingText.replace(/^\n+/, '') : null,
    ...pChildren.slice(1),
  ].filter(Boolean);

  const newFirstChild = React.cloneElement(firstChild, {
    ...firstChild.props,
    children: newPChildren,
  });

  const remainingChildren = [newFirstChild, ...childArray.slice(1)];

  return {
    type: alertType,
    config: ALERT_CONFIG[alertType] || ALERT_CONFIG.NOTE,
    content: remainingChildren,
  };
}

/**
 * Preprocesses blog markdown to ensure raw HTML iframes and standalone video URLs
 * are preserved and rendered as responsive Beyond UI video embeds instead of being stripped.
 */
export function preprocessBlogMarkdown(content: string): string {
  if (!content || typeof content !== 'string') return '';

  // Split content by fenced code blocks (```...```) and inline code (`...`) to preserve code samples
  const codeBlockRegex = /(```[\s\S]*?```|`[^`\n]+`)/g;
  const parts = content.split(codeBlockRegex);

  const processedParts = parts.map((part) => {
    // If this part is a code block or inline code, leave it untouched
    if (part.startsWith('`')) {
      return part;
    }

    let text = part;

    // 1. Wrap raw <iframe> snippets into ```embed ... ```
    text = text.replace(/<iframe\b[^>]*>(?:<\/iframe>)?/gi, (match) => {
      return `\n\n\`\`\`embed\n${match.trim()}\n\`\`\`\n\n`;
    });

    // 2. Wrap standalone video lines (YouTube, Vimeo, Loom, .mp4, .webm) into ```embed ... ```
    text = text.replace(
      /(?:^|\n)\s*(https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/|vimeo\.com\/|player\.vimeo\.com\/video\/|loom\.com\/(?:share|embed)\/)[^\s\)]+)\s*(?:\n|$)/gi,
      (_m, url) => {
        return `\n\n\`\`\`embed\n${url.trim()}\n\`\`\`\n\n`;
      }
    );

    return text;
  });

  return processedParts.join('');
}

export const SingleBlogView: React.FC<SingleBlogViewProps> = ({
  postId = '1',
  post: externalPost,
  allPosts,
  categories,
  comments: externalComments,
  onBackClick,
  onPostClick,
  onLikePost,
  onSharePost,
  onOpenShareStudio,
  showShareStudio = true,
  onAddComment,
  onLikeComment,
  onDislikeComment,
  onReportComment,
  currentUserId,
  currentUserRole,
  currentUserName,
  currentUserAvatar,
  onTogglePostReaction,
  onToggleCommentReaction,
  onDeleteComment,
  onUploadMedia,
  renderEmojiStickerPicker,
  onRequireAuth,
  className = '',
  maxWidth = '7xl',
  noPadding = false,
  showTableOfContents,
  tocPosition,
  mobileTocPosition,
  defaultMobileTocOpen,
  tocTitle,
  maxHeadingLevel,
  onSubscribeNewsletter,
  showNewsletter = true,
  newsletterTitle,
  newsletterDescription,
  newsletterPlaceholder,
  newsletterButtonText,
  resolveMediaUrl: customResolveMediaUrl,
  apiBaseUrl,
  onExportPdf,
  showExportPdf = true,
  tenantName,
  brandName,
  renderCoverImage,
  renderDocument,
  renderAfterContent,
  onPreviewAttachment,
  renderPdfViewerModal,
  hideTitle = false,
  hideBreadcrumbs = false,
  hideHeader = false,
  hideComments = false,
  showComments = true,
  renderComments,
  hideAuthorBio = false,
  renderAuthorBio,
  hideRelatedPosts = false,
  renderRelatedPosts,
  relatedPostsTitle = 'Related Articles',
  hideSidebarNavigation = false,
  backButtonText = 'Back to Articles',
  breadcrumbRootText = 'Journal',
  formatDate: customFormatDate,
}) => {
  const articleRef = useRef<HTMLElement>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const handleExportPdf = async () => {
    if (onExportPdf) {
      onExportPdf(post);
      return;
    }

    try {
      setIsExportingPdf(true);
      showToast.info('Preparing executive PDF publication with diagrams...');
      const result = await exportBlogPostToPdf({
        post,
        tenantName: tenantName || brandName || 'Zenora Sanctuary',
        resolveMediaUrl: resolveMedia,
        theme: 'light', // Standard executive publication
        articleElement: articleRef.current,
        apiBaseUrl,
      });

      if (result.success) {
        showToast.success('PDF print preview prepared successfully!');
      } else {
        showToast.error(result.error || 'Failed to export article to PDF.');
      }
    } catch (err: any) {
      console.error('[SingleBlogView] PDF Export error:', err);
      showToast.error(err?.message || 'Unable to prepare PDF export.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const resolveMedia = React.useCallback(
    (url?: string | null) => {
      if (!url || typeof url !== 'string') return '';
      if (customResolveMediaUrl) {
        return customResolveMediaUrl(url);
      }
      return defaultResolveMediaUrl(url, apiBaseUrl);
    },
    [customResolveMediaUrl, apiBaseUrl]
  );

  const layoutContext = useBlogLayout();
  const effectiveShowToc = showTableOfContents ?? layoutContext?.showTableOfContents ?? true;
  const effectiveTocPosition = tocPosition ?? layoutContext?.tocPosition ?? 'right';
  const effectiveMobileTocPosition = mobileTocPosition ?? layoutContext?.mobileTocPosition ?? 'top';
  const effectiveDefaultMobileTocOpen = defaultMobileTocOpen ?? layoutContext?.defaultMobileTocOpen ?? false;
  const effectiveTocTitle = tocTitle ?? layoutContext?.tocTitle ?? 'Table of Contents';
  const effectiveMaxHeadingLevel = maxHeadingLevel ?? layoutContext?.maxHeadingLevel ?? 4;

  const { tableOfContents, activeSection, scrollToSection, generateTableOfContents } =
    useBlogNavigation();
  const { isAbove, isBelow } = useBreakpoint();

  // Compute whether the sidebar actually has content to render.
  // If TOC is empty (or disabled) AND sidebar navigation is hidden, there is no sidebar content.
  const hasSidebarContent =
    effectiveTocPosition !== 'none' &&
    ((effectiveShowToc && tableOfContents.length > 0) || !hideSidebarNavigation);

  const sourcePosts =
    Array.isArray(allPosts) && allPosts.length > 0 ? allPosts : sampleBlogPosts;

  const post =
    externalPost ||
    sourcePosts.find(p => String(p.id) === String(postId) || p.slug === postId) ||
    sourcePosts[0];

  const relatedPosts = sourcePosts
    .filter(
      p =>
        String(p.id) !== String(post.id) &&
        (p.category === post.category ||
          (p.tags || []).some(tag => (post.tags || []).includes(tag)))
    )
    .slice(0, 3);

  useEffect(() => {
    if (post?.content) {
      generateTableOfContents(post.content);

      // Eagerly pre-warm any Mermaid diagrams in the article content so that when
      // the user scrolls down, all diagrams are already rendered into the SVG cache.
      const content = post.content;
      const detectedCharts: string[] = [];
      const codeBlockRegex = /```(?:mermaid|flowchart|graph|sequenceDiagram|classDiagram|stateDiagram|erDiagram|gantt|pie|journey|gitgraph|mindmap|timeline|architecture)[^\n]*\n([\s\S]*?)```/gi;
      let match;
      while ((match = codeBlockRegex.exec(content)) !== null) {
        if (match[1] && match[1].trim()) {
          detectedCharts.push(match[1].trim());
        }
      }
      if (detectedCharts.length > 0) {
        preloadMermaidDiagrams(detectedCharts);
      }
    }
  }, [post?.content, generateTableOfContents]);

  const handleShare = (platform: string) => {
    const gatewayUrl = buildShareGatewayUrl({
      baseUrl: apiBaseUrl,
      type: 'blog',
      id: post.slug || post.id,
    });
    const title = post.title || '';
    const description =
      post.seoMeta?.metaDescription ||
      post.seoMeta?.description ||
      post.excerpt ||
      '';
    const tags = post.tags || post.seoMeta?.keywords || [];

    onSharePost?.(post.id, platform);

    if (platform === 'copy') {
      const shareSnippet = formatShareSnippet({
        title,
        description,
        tags,
        url: gatewayUrl,
        boldTitle: true,
      });
      navigator.clipboard.writeText(shareSnippet);
      showToast.success('Share snippet copied to clipboard!');
      return;
    }

    const shareUrls = buildSocialShareUrls({
      title,
      description,
      tags,
      shareUrl: gatewayUrl,
    });

    const targetUrl = (shareUrls as any)[platform];
    if (targetUrl) {
      window.open(targetUrl, '_blank', 'width=600,height=500');
    }
  };

  const [internalShareStudioOpen, setInternalShareStudioOpen] = useState(false);

  const handleOpenShareStudio = () => {
    if (onOpenShareStudio) {
      onOpenShareStudio(post);
    } else if (onSharePost) {
      onSharePost(String(post.id), 'studio');
    } else {
      setInternalShareStudioOpen(true);
    }
  };

  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const reactionPickerRef = useRef<HTMLDivElement>(null);

  const [showPostStickerPicker, setShowPostStickerPicker] = useState(false);
  const postStickerPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        reactionPickerRef.current &&
        !reactionPickerRef.current.contains(event.target as Node)
      ) {
        setShowReactionPicker(false);
      }
      if (
        postStickerPickerRef.current &&
        !postStickerPickerRef.current.contains(event.target as Node)
      ) {
        setShowPostStickerPicker(false);
      }
    };
    if (showReactionPicker || showPostStickerPicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showReactionPicker, showPostStickerPicker]);

  const isPostLiked = Boolean(post?.hasLiked || post?.isLiked || post?.userReaction);

  const handleRequireAuth = () => {
    if (onRequireAuth) {
      onRequireAuth();
    } else {
      showToast.info('Please sign in to react or comment');
    }
  };

  const handlePostReaction = (emoji: string) => {
    if (!currentUserId) {
      handleRequireAuth();
      return;
    }
    onTogglePostReaction?.(post.id, emoji);
  };

  const formatDate = (dateString?: string | null) => {
    if (customFormatDate && dateString) {
      try {
        const customResult = customFormatDate(dateString);
        if (customResult && customResult !== 'Invalid Date' && customResult !== 'NaN') {
          return customResult;
        }
      } catch {
        // Fallback to internal resilient formatter
      }
    }

    if (!dateString || typeof dateString !== 'string') {
      return 'Recently';
    }

    const trimmed = dateString.trim();
    if (!trimmed || trimmed.toLowerCase() === 'invalid date' || trimmed.toLowerCase() === 'nan') {
      return 'Recently';
    }

    // Check if it's already a human timeline string
    // e.g. "Ongoing", "Present", "Jan 2023 – May 2024", "2023 - 2024", "Recently", "March 2024"
    if (
      /^(present|ongoing|current|now|recently)$/i.test(trimmed) ||
      /^[A-Za-z]{3,9}\s+\d{4}$/.test(trimmed) ||
      (/[–—-]/.test(trimmed) && /[a-zA-Z]|\d{4}/.test(trimmed) && isNaN(Number(trimmed)) && !/^\d{4}-\d{2}-\d{2}/.test(trimmed))
    ) {
      return trimmed;
    }

    let parsedDate: Date | null = null;

    // Check numeric epoch string (10 digits for seconds, 13 for ms)
    if (/^\d{10,13}$/.test(trimmed)) {
      const num = Number(trimmed);
      const ms = trimmed.length === 10 ? num * 1000 : num;
      const d = new Date(ms);
      if (!isNaN(d.getTime())) {
        parsedDate = d;
      }
    }

    if (!parsedDate) {
      // Normalize SQL datetime string with space: "2024-05-12 14:30:00" -> "2024-05-12T14:30:00"
      const isoCandidate = trimmed.includes(' ') && /^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}/.test(trimmed)
        ? trimmed.replace(' ', 'T')
        : trimmed;

      const d = new Date(isoCandidate);
      if (!isNaN(d.getTime())) {
        parsedDate = d;
      }
    }

    if (!parsedDate) {
      return trimmed;
    }

    const formatted = parsedDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    return formatted === 'Invalid Date' ? 'Recently' : formatted;
  };

  const attachments: BlogAttachment[] = Array.isArray(post.attachments)
    ? post.attachments
    : [];

  const [previewPdfAttachment, setPreviewPdfAttachment] = useState<BlogAttachment | null>(null);

  const preprocessedContent = useMemo(
    () => preprocessBlogMarkdown(post.content),
    [post.content]
  );

  // Memoized markdown components to prevent re-instantiation and layout thrashing on scroll events
  const markdownComponents = useMemo(
    () => ({
      h1: ({
        children,
        ...props
      }: {
        children?: React.ReactNode;
        [key: string]: any;
      }) => (
        <h1
          id={String(children)
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')}
          className="scroll-mt-20"
          {...props}
        >
          {children}
        </h1>
      ),
      h2: ({
        children,
        ...props
      }: {
        children?: React.ReactNode;
        [key: string]: any;
      }) => (
        <h2
          id={String(children)
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')}
          className="scroll-mt-20"
          {...props}
        >
          {children}
        </h2>
      ),
      h3: ({
        children,
        ...props
      }: {
        children?: React.ReactNode;
        [key: string]: any;
      }) => (
        <h3
          id={String(children)
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')}
          className="scroll-mt-20"
          {...props}
        >
          {children}
        </h3>
      ),
      hr: (props: any) => <hr className="my-8 border-border" {...props} />,
      img: ({ src, alt, ...props }: any) => {
        const resolvedSrc = resolveMedia(src);
        return (
          <SafeImage
            src={resolvedSrc}
            alt={alt || 'Article illustration'}
            resolveUrl={false}
            className="rounded-2xl max-w-full h-auto my-6 border border-gray-200 dark:border-gray-800 shadow-sm object-cover"
            {...props}
          />
        );
      },
      a: ({ href, children, ...props }: any) => {
        const isMediaDownload =
          href &&
          (/^(?:\/?api\/)?uploads\//i.test(href) ||
            /\.(?:pdf|zip|tar|gz|docx?|xlsx?|pptx?|mp4|webm|mp3|wav|png|jpe?g|webp|gif|svg)$/i.test(href));
        const finalHref = isMediaDownload ? resolveMedia(href) : href;
        return (
          <a
            href={finalHref}
            className="text-primary-600 dark:text-primary-400 font-medium underline underline-offset-2 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
            target={finalHref?.startsWith('http') ? '_blank' : undefined}
            rel={finalHref?.startsWith('http') ? 'noopener noreferrer' : undefined}
            {...props}
          >
            {children}
          </a>
        );
      },
      table: ({ children, ...props }: any) => (
        <div className="w-full overflow-x-auto my-6 border border-border rounded-xl shadow-xs not-prose bg-card/60">
          <table className="w-full text-left border-collapse text-sm" {...props}>
            {children}
          </table>
        </div>
      ),
      thead: ({ children, ...props }: any) => (
        <thead
          className="bg-muted/80 text-foreground font-semibold border-b border-border text-xs uppercase tracking-wider"
          {...props}
        >
          {children}
        </thead>
      ),
      th: ({ children, ...props }: any) => (
        <th
          className="px-4 py-3 font-semibold text-foreground border-b border-border"
          {...props}
        >
          {children}
        </th>
      ),
      td: ({ children, ...props }: any) => (
        <td
          className="px-4 py-3 border-b border-border/50 text-foreground/90 text-sm leading-normal"
          {...props}
        >
          {children}
        </td>
      ),
      tr: ({ children, ...props }: any) => (
        <tr
          className="hover:bg-muted/40 transition-colors last:border-0"
          {...props}
        >
          {children}
        </tr>
      ),
      blockquote: ({ children, ...props }: any) => {
        const alert = parseAlertBlockquote(children);
        if (alert) {
          const { config, content } = alert;
          const IconComponent = config.icon;
          return (
            <div
              className={`my-6 rounded-xl border-l-4 ${config.borderClass} ${config.bgClass} p-4 sm:p-5 not-prose shadow-xs transition-colors`}
            >
              <div className="flex items-center gap-2 mb-2">
                <IconComponent className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${config.iconClass}`} />
                <span className={`text-xs sm:text-sm font-bold uppercase tracking-wider ${config.iconClass}`}>
                  {config.title}
                </span>
              </div>
              <div
                className={`text-sm sm:text-base leading-relaxed ${config.textClass} space-y-2 [&>p]:m-0 [&>p]:leading-relaxed`}
              >
                {content}
              </div>
            </div>
          );
        }

        return (
          <blockquote
            className="border-l-4 border-primary-500/80 bg-muted/30 dark:bg-muted/15 pl-4 pr-3 py-2.5 my-5 rounded-r-lg italic text-foreground/90 not-prose text-sm sm:text-base leading-relaxed"
            {...props}
          >
            {children}
          </blockquote>
        );
      },
      pre: ({ children }: any) => <>{children}</>,
      code: (props: {
        node?: any;
        inline?: boolean;
        className?: string;
        children?: React.ReactNode;
      }) => {
        const { node, inline, className, children } = props;
        const classMatch = /language-([a-zA-Z0-9_-]+)(?:\s+([a-zA-Z0-9_-]+))?/.exec(className || '');
        const lang = classMatch ? classMatch[1].toLowerCase() : '';
        const metaExtra = (classMatch?.[2] || node?.data?.meta || node?.meta || '').trim().toUpperCase();
        const rawCode = String(children).replace(/\n$/, '');

        const isMermaid =
          [
            'mermaid',
            'flowchart',
            'graph',
            'diagram',
            'sequence',
            'sequencediagram',
            'classdiagram',
            'statediagram',
            'erdiagram',
            'gantt',
            'pie',
            'journey',
            'gitgraph',
            'mindmap',
            'timeline',
            'architecture',
          ].includes(lang) ||
          /^(?:flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|gantt|pie|journey|gitGraph|mindmap|timeline|architecture-beta|quadrantChart|sankey-beta|xychart-beta|block-beta)\b/i.test(
            rawCode.trim().replace(/^---[\s\S]*?---\s*/, '').replace(/^%%.*$/gm, '').trim()
          );

        if (isMermaid) {
          let finalChart = rawCode;
          const stripped = rawCode.trim().replace(/^---[\s\S]*?---\s*/, '').replace(/^%%.*$/gm, '').trim();
          const hasTypeHeader = /^(?:flowchart|graph|sequenceDiagram|classDiagram(?:-v2)?|stateDiagram(?:-v2)?|erDiagram|gantt|pie|journey|gitGraph|mindmap|timeline|architecture(?:-beta)?|quadrantChart|sankey-beta|xychart-beta|block-beta|packet-beta|kanban|zenuml|c4(?:Context|Container|Component|Dynamic|Deployment))\b/i.test(stripped);

          if (!hasTypeHeader) {
            let orientation = ['TD', 'TB', 'LR', 'RL', 'BT'].includes(metaExtra) ? metaExtra : 'TD';
            if (orientation === 'TD' && (/\b(?:LR|horizontal)\b/i.test(className || '') || /\b(?:LR|horizontal)\b/i.test(rawCode))) {
              orientation = 'LR';
            }
            if (lang === 'graph') {
              finalChart = `graph ${orientation}\n${rawCode}`;
            } else if (lang === 'sequence' || lang === 'sequencediagram') {
              finalChart = `sequenceDiagram\n${rawCode}`;
            } else if (lang === 'class' || lang === 'classdiagram') {
              finalChart = `classDiagram\n${rawCode}`;
            } else if (lang === 'state' || lang === 'statediagram') {
              finalChart = `stateDiagram-v2\n${rawCode}`;
            } else if (lang === 'er' || lang === 'erdiagram') {
              finalChart = `erDiagram\n${rawCode}`;
            } else {
              finalChart = `flowchart ${orientation}\n${rawCode}`;
            }
          }
          return <MermaidDiagram key={finalChart} chart={finalChart} />;
        }

        const isEmbed =
          ['embed', 'video', 'youtube', 'vimeo', 'loom'].includes(lang) ||
          /^<iframe\b[^>]*>/i.test(rawCode.trim()) ||
          /^(?:https?:\/\/)?(?:www\.)?(?:youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com|loom\.com)\//i.test(rawCode.trim()) ||
          /\.(?:mp4|webm|mov|ogg)(\?.*)?$/i.test(rawCode.trim());

        if (isEmbed) {
          return (
            <BlogEmbedPlayer
              input={rawCode.trim()}
              title={metaExtra || undefined}
              resolveMediaUrl={resolveMedia}
            />
          );
        }

        const isGraphQL =
          ['graphql', 'gql'].includes(lang) ||
          /^\s*(?:query|mutation|subscription|fragment|schema|type\s+[A-Za-z_]\w*|input\s+[A-Za-z_]\w*|enum\s+[A-Za-z_]\w*|interface\s+[A-Za-z_]\w*|scalar\s+[A-Za-z_]\w*|union\s+[A-Za-z_]\w*)\b/i.test(
            rawCode.trim()
          );

        if (isGraphQL) {
          const effectiveGqlEndpoint = apiBaseUrl
            ? `${apiBaseUrl.replace(/\/+$/, '')}/graphql`
            : '/graphql';
          return (
            <GraphQLViewer
              key={rawCode}
              code={rawCode}
              title={metaExtra || undefined}
              endpoint={effectiveGqlEndpoint}
              resolveMediaUrl={resolveMedia}
            />
          );
        }

        const isInline = inline || (!classMatch && !String(children).includes('\n'));
        if (isInline) {
          return (
            <code
              className="bg-muted text-foreground px-1.5 py-0.5 rounded text-sm font-mono border border-border"
              {...props}
            >
              {children}
            </code>
          );
        }
        return (
          <div className="relative group my-4 not-prose">
            <CodeHighlight
              code={rawCode}
              language={lang || 'javascript'}
            />
            <Button
              variant="ghost"
              size="sm"
              className="absolute top-2 right-2 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity bg-background/90 hover:bg-muted text-foreground border border-border shadow-xs"
              onClick={() => {
                navigator.clipboard.writeText(rawCode);
                showToast.success('Code copied to clipboard!');
              }}
            >
              Copy
            </Button>
          </div>
        );
      },
    }),
    [resolveMedia, apiBaseUrl]
  );

  const containerMaxWidthClass =
    maxWidth === 'full'
      ? 'w-full max-w-full'
      : maxWidth === 'none'
      ? ''
      : maxWidth === '6xl'
      ? 'max-w-6xl mx-auto'
      : maxWidth === '5xl'
      ? 'max-w-5xl mx-auto'
      : maxWidth === '4xl'
      ? 'max-w-4xl mx-auto'
      : 'max-w-7xl 2xl:max-w-[1536px] mx-auto';
  const containerPaddingClass = noPadding
    ? ''
    : 'px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8';

  return (
    <div
      className={`${containerMaxWidthClass} ${containerPaddingClass} ${className}`.trim()}
    >
      {/* Back Navigation */}
      {/* Top Breadcrumbs / Back Navigation */}
      {!hideBreadcrumbs && (
        <div className="mb-4 sm:mb-6 lg:mb-8 print:hidden">
          <Button
            variant="ghost"
            onClick={onBackClick}
            className="mb-2 sm:mb-4 p-2 sm:p-3"
          >
            <ChevronLeft className="h-4 w-4 mr-1 sm:mr-2" />
            <span className="text-sm sm:text-base">{backButtonText}</span>
          </Button>

          {isAbove('md') && (
            <nav className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
              <button
                type="button"
                onClick={onBackClick}
                className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors cursor-pointer"
              >
                {breadcrumbRootText}
              </button>
              <span>/</span>
              <span className="text-primary-600 dark:text-primary-400 font-medium">
                {post.category}
              </span>
              <span>/</span>
              <span className="text-gray-900 dark:text-gray-100 truncate max-w-md">
                {post.title}
              </span>
            </nav>
          )}
        </div>
      )}

      {/* Main Spacious Editorial Layout (8-9 cols article + 3-4 cols sidebar, or 12 cols when no sidebar) */}
      <div
        className={cn(
          'grid grid-cols-1 gap-6 lg:gap-10',
          hasSidebarContent ? 'lg:grid-cols-12' : 'w-full'
        )}
      >
        {/* Article Body (Full 12 columns with max-w-5xl/6xl centered if no sidebar, otherwise 8-9 cols on desktop) */}
        <div
          className={cn(
            'min-w-0 print:w-full print:max-w-none',
            !hasSidebarContent
              ? 'col-span-12 w-full max-w-5xl xl:max-w-6xl mx-auto'
              : 'lg:col-span-8 xl:col-span-9'
          )}
        >
          <article
            ref={articleRef}
            id="single-blog-article-content"
            className="prose dark:prose-invert prose-base sm:prose-base md:prose-lg lg:prose-xl xl:prose-xl max-w-none leading-relaxed"
          >
            {/* Minimal Executive Print Header (only visible when printed) */}
            <div className="hidden print:block mb-8 pb-4 border-b-2 border-gray-300 not-prose">
              <div className="flex items-center justify-between">
                <span className="text-xl font-extrabold text-primary-600">
                  {tenantName || brandName || 'Zenora Sanctuary'}
                </span>
                <span className="text-xs uppercase font-mono tracking-wider text-gray-500 border border-gray-300 rounded px-2 py-0.5">
                  Executive Publication
                </span>
              </div>
            </div>

            <header className="mb-6 sm:mb-8 not-prose">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <Badge variant="default" className="text-xs sm:text-sm">
                  {post.category}
                </Badge>
                {post.featured && (
                  <Badge variant="warning" className="text-xs sm:text-sm">
                    Featured
                  </Badge>
                )}
                {(post.tags || []).slice(0, isBelow('sm') ? 2 : 4).map(tag => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    <Tag className="h-3 w-3 mr-1" />
                    {tag}
                  </Badge>
                ))}
              </div>

              {!hideTitle && (
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-4 sm:mb-6 leading-tight">
                  {post.title}
                </h1>
              )}

              {/* Author & Meta */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 pb-4 sm:pb-6 border-b border-gray-200 dark:border-gray-800 space-y-4 sm:space-y-0">
                <div className="flex items-center space-x-3 sm:space-x-4">
                  <Avatar size={isBelow('sm') ? 'sm' : 'lg'}>
                    <AvatarImage src={resolveMedia(post.author?.avatar)} />
                    <AvatarFallback>
                      {(post.author?.name || 'E')[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm sm:text-base">
                      {post.author?.name || 'Editorial Team'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                        <span>{formatDate(post.publishedAt)}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
                        <span>{post.readingTime || 4} min read</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Eye className="h-3 w-3 sm:h-4 sm:w-4" />
                        <span>
                          {getBlogPostViews(post).toLocaleString()} views
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Social Sharing & Print Export Toolbar */}
                <div className="flex items-center space-x-1 sm:space-x-2 print:hidden">
                  {showShareStudio !== false && (
                    <Button
                      variant="outline"
                      size={isBelow('sm') ? 'sm' : 'md'}
                      onClick={handleOpenShareStudio}
                      className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 h-auto text-xs sm:text-sm font-medium border-primary-200 dark:border-primary-800/60 bg-primary-50/70 hover:bg-primary-100 dark:bg-primary-950/40 dark:hover:bg-primary-900/50 text-primary-700 dark:text-primary-300 transition-colors shadow-xs"
                      title="Launch Share & SEO Studio"
                      aria-label="Launch Share & SEO Studio"
                    >
                      <Share2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary-600 dark:text-primary-400" />
                      <span className="hidden sm:inline">Share Studio</span>
                      <span className="sm:hidden">Share</span>
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size={isBelow('sm') ? 'sm' : 'md'}
                    onClick={() => handleShare('whatsapp')}
                    className="p-2 text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                    title="Share to WhatsApp"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size={isBelow('sm') ? 'sm' : 'md'}
                    onClick={() => handleShare('twitter')}
                    className="p-2"
                    title="Share to X / Twitter"
                  >
                    <Twitter className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size={isBelow('sm') ? 'sm' : 'md'}
                    onClick={() => handleShare('facebook')}
                    className="p-2"
                    title="Share to Facebook"
                  >
                    <Facebook className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size={isBelow('sm') ? 'sm' : 'md'}
                    onClick={() => handleShare('linkedin')}
                    className="p-2"
                    title="Share to LinkedIn"
                  >
                    <Linkedin className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size={isBelow('sm') ? 'sm' : 'md'}
                    onClick={() => handleShare('copy')}
                    className="p-2"
                    title="Copy full share snippet"
                  >
                    <LinkIcon className="h-4 w-4" />
                  </Button>
                  {showExportPdf && (
                    <Button
                      variant="ghost"
                      size={isBelow('sm') ? 'sm' : 'md'}
                      onClick={handleExportPdf}
                      disabled={isExportingPdf}
                      className="p-2 text-primary-600 hover:text-primary-700 dark:text-primary-400"
                      title="Export Article as PDF (with rendered diagrams)"
                      aria-label="Export Article as PDF"
                    >
                      {isExportingPdf ? (
                        <div className="w-4 h-4 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Printer className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                </div>
              </div>

              {/* Cover Image */}
              {renderCoverImage ? (
                renderCoverImage(post, resolveMedia)
              ) : (post.coverImage || (post as any).coverImageUrl || (post as any).imageUrl || post.seoMeta?.ogImage || (post as any).seoMeta?.ogImageUrl) ? (
                <div className="aspect-video bg-gray-100 dark:bg-gray-800 rounded-2xl mb-6 sm:mb-8 overflow-hidden shadow-sm border border-gray-200/60 dark:border-gray-800/60">
                  <SafeImage
                    src={resolveMedia(post.coverImage || (post as any).coverImageUrl || (post as any).imageUrl || post.seoMeta?.ogImage || (post as any).seoMeta?.ogImageUrl)}
                    fallbackSrc="https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80"
                    alt={post.title}
                    resolveUrl={true}
                    resolveMediaUrl={resolveMedia}
                    apiBaseUrl={apiBaseUrl}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    showShimmer={true}
                    enableRetry={true}
                    aspectRatio="aspect-video"
                    wrapperClassName="w-full h-full"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : null}

              {/* Embedded Document / Publication Reader */}
              {renderDocument && (
                <div className="mb-6 sm:mb-8 not-prose">
                  {renderDocument(post, resolveMedia)}
                </div>
              )}
            </header>

            {/* Mobile / Inline Table of Contents (collapsible accordion right before article body on mobile screens) */}
            {effectiveShowToc &&
              (effectiveMobileTocPosition === 'top' || effectiveMobileTocPosition === 'inline') &&
              tableOfContents.length > 0 && (
                <div className="mb-6 sm:mb-8 lg:hidden not-prose print:hidden">
                  <BlogTableOfContents
                    items={tableOfContents}
                    activeSection={activeSection}
                    onItemClick={item => scrollToSection(item.anchor)}
                    variant={effectiveMobileTocPosition === 'inline' ? 'inline' : 'mobile'}
                    title={effectiveTocTitle}
                    defaultOpen={effectiveDefaultMobileTocOpen}
                    maxHeadingLevel={effectiveMaxHeadingLevel}
                  />
                </div>
              )}

            {/* Sticky Mobile Table of Contents (sticky top bar on mobile) */}
            {effectiveShowToc &&
              effectiveMobileTocPosition === 'sticky' &&
              tableOfContents.length > 0 && (
                <div className="mb-4 lg:hidden not-prose print:hidden">
                  <BlogTableOfContents
                    items={tableOfContents}
                    activeSection={activeSection}
                    onItemClick={item => scrollToSection(item.anchor)}
                    variant="sticky"
                    title={effectiveTocTitle}
                    defaultOpen={effectiveDefaultMobileTocOpen}
                    maxHeadingLevel={effectiveMaxHeadingLevel}
                  />
                </div>
              )}

            {/* Markdown Content */}
            <div className="prose dark:prose-invert prose-sm sm:prose-base lg:prose-lg max-w-none prose-headings:scroll-mt-20">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={markdownComponents}
              >
                {preprocessedContent}
              </ReactMarkdown>
            </div>

            {/* Custom After Content (e.g. Empirical Metrics, Academic Citation, Release Artifacts) */}
            {renderAfterContent && (
              <div className="mt-8 not-prose">
                {renderAfterContent(post, resolveMedia)}
              </div>
            )}

            {/* Multi-Extension Attached Media, Audio, Video & Downloadable Documents */}
            {attachments.length > 0 && (
              <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-800 not-prose space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <Paperclip className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                    Attached Media, Guides & Resources ({attachments.length})
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {attachments.map(att => {
                    const cat = att.category || 'document';
                    const extBadge = (
                      att.extension ||
                      att.originalName?.split('.').pop() ||
                      'FILE'
                    )
                      .replace('.', '')
                      .toUpperCase();

                    if (cat === 'video' || att.embedType) {
                      const isExternalEmbed = Boolean(
                        (att.embedType && att.embedType !== 'upload') ||
                          att.embedHtml ||
                          (att.url &&
                            /youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com|loom\.com/i.test(
                              att.url
                            ))
                      );

                      return (
                        <div
                          key={att.id || att.url}
                          className="sm:col-span-2 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-300">
                            <span className="flex items-center gap-1.5 truncate">
                              <Video className="h-4 w-4 text-primary-500 shrink-0" />
                              {att.originalName}
                            </span>
                            <Badge variant="default">
                              {att.embedType ? att.embedType.toUpperCase() : extBadge}
                            </Badge>
                          </div>
                          {isExternalEmbed ? (
                            <BlogEmbedPlayer
                              input={att.embedHtml || att.embedUrl || att.url}
                              title={att.originalName}
                              resolveMediaUrl={resolveMedia}
                            />
                          ) : (
                            <video
                              controls
                              playsInline
                              preload="metadata"
                              src={resolveMedia(att.url)}
                              className="w-full max-h-96 rounded-xl bg-black"
                            />
                          )}
                        </div>
                      );
                    }

                    if (cat === 'audio') {
                      return (
                        <div
                          key={att.id || att.url}
                          className="sm:col-span-2 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-300">
                            <span className="flex items-center gap-1.5 truncate">
                              <Music className="h-4 w-4 text-secondary-500 shrink-0" />
                              {att.originalName}
                            </span>
                            <Badge variant="secondary">{extBadge}</Badge>
                          </div>
                          <audio controls src={resolveMedia(att.url)} className="w-full" />
                        </div>
                      );
                    }

                    if (cat === 'image') {
                      return (
                        <a
                          key={att.id || att.url}
                          href={resolveMedia(att.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden hover:shadow-md transition-all flex flex-col"
                        >
                          <div className="aspect-video bg-gray-100 dark:bg-gray-800 overflow-hidden">
                            <SafeImage
                              src={resolveMedia(att.url)}
                              alt={att.originalName}
                              resolveUrl={false}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          </div>
                          <div className="p-3 flex items-center justify-between text-xs">
                            <span className="font-medium text-gray-800 dark:text-gray-200 truncate flex items-center gap-1.5">
                              <ImageIcon className="h-3.5 w-3.5 text-primary-500 shrink-0" />
                              {att.originalName}
                            </span>
                            <Badge variant="outline">{extBadge}</Badge>
                          </div>
                        </a>
                      );
                    }

                    const isPdf =
                      cat === 'pdf' ||
                      extBadge === 'PDF' ||
                      att.mimeType === 'application/pdf' ||
                      att.url?.toLowerCase().endsWith('.pdf');

                    if (isPdf) {
                      return (
                        <div
                          key={att.id || att.url}
                          className="group rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900 hover:border-rose-500/50 dark:hover:border-rose-500/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-10 w-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200/50 dark:border-rose-900/40">
                              <FileText className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-gray-900 dark:text-gray-100 truncate group-hover:text-rose-600 dark:group-hover:text-rose-400">
                                {att.originalName}
                              </p>
                              <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                                <span className="font-semibold uppercase text-rose-600 dark:text-rose-400">
                                  PDF
                                </span>
                                {att.size ? (
                                  <>
                                    <span>•</span>
                                    <span>{formatFileSize(att.size)}</span>
                                  </>
                                ) : null}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (onPreviewAttachment) {
                                  onPreviewAttachment(att);
                                } else {
                                  setPreviewPdfAttachment(att);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-primary-600 dark:hover:text-primary-400 transition-colors shadow-sm"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Preview
                            </button>
                            <a
                              href={resolveMedia(att.url)}
                              download={att.originalName}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold transition-colors shadow-sm"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Download
                            </a>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <a
                        key={att.id || att.url}
                        href={resolveMedia(att.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={att.originalName}
                        className="group rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900 hover:border-primary-500 dark:hover:border-primary-500 p-4 flex items-center justify-between gap-3 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-10 w-10 rounded-xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                            {cat === 'archive' ? (
                              <Archive className="h-5 w-5" />
                            ) : (
                              <FileText className="h-5 w-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-gray-900 dark:text-gray-100 truncate group-hover:text-primary-600 dark:group-hover:text-primary-400">
                              {att.originalName}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                              <span className="font-semibold uppercase text-primary-600 dark:text-primary-400">
                                {extBadge}
                              </span>
                              {att.size ? (
                                <>
                                  <span>•</span>
                                  <span>{formatFileSize(att.size)}</span>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 shrink-0 group-hover:bg-primary-600 group-hover:text-white group-hover:border-primary-600 transition-colors">
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Article Footer */}
            <footer className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-gray-200 dark:border-gray-800 not-prose">
              {/* Tags */}
              <div className="mb-6">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  Tags
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(post.tags || []).map(tag => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className="cursor-pointer hover:bg-primary-50 dark:hover:bg-primary-950/50 text-xs sm:text-sm"
                    >
                      <Tag className="h-3 w-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Author Bio */}
              {!hideAuthorBio && (
                renderAuthorBio ? (
                  renderAuthorBio(post.author, resolveMedia)
                ) : (
                  <Card className="mb-6 sm:mb-8 border border-border bg-card rounded-2xl shadow-xs">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-start space-y-4 sm:space-y-0 sm:space-x-4">
                        <Avatar
                          size={isBelow('sm') ? 'md' : 'lg'}
                          className="mx-auto sm:mx-0 border border-border"
                        >
                          <AvatarImage src={resolveMedia(post.author?.avatar)} />
                          <AvatarFallback>
                            {(post.author?.name || 'E')[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 text-center sm:text-left">
                          <h3 className="font-semibold text-foreground mb-1 text-sm sm:text-base">
                            About {post.author?.name || 'Editorial Team'}
                          </h3>
                          {post.author?.headline && (
                            <p className="text-xs font-medium text-primary mb-2">
                              {post.author.headline}
                            </p>
                          )}
                          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                            {post.author?.bio ||
                              'Specialist contributor sharing empirical case studies, technical publications, and professional insights.'}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              )}

              {/* Article Stats & Engagement Buttons */}
              <div className="flex flex-col gap-4 mb-6 sm:mb-8 p-4 sm:p-6 bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-800 rounded-2xl print:hidden">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center justify-center sm:justify-start space-x-4 sm:space-x-6 text-gray-900 dark:text-gray-100">
                    <div className="flex items-center space-x-2">
                      <Heart className={cn('h-4 w-4 sm:h-5 sm:w-5', isPostLiked ? 'text-danger-500 fill-danger-500' : 'text-danger-500')} />
                      <span className="font-medium text-sm sm:text-base">
                        {post.stats?.likes || 0}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5 text-primary-500" />
                      <span className="font-medium text-sm sm:text-base">
                        {post.stats?.comments || 0}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Share2 className="h-4 w-4 sm:h-5 sm:w-5 text-success-500" />
                      <span className="font-medium text-sm sm:text-base">
                        {post.stats?.shares || 0}
                      </span>
                    </div>
                  </div>

                  <div className="relative flex items-center justify-center sm:justify-end gap-2">
                    {/* Reaction Picker Popup */}
                    {showReactionPicker && (
                      <div
                        ref={reactionPickerRef}
                        className="absolute bottom-full mb-2 right-0 z-20 flex items-center gap-1.5 p-2 bg-white dark:bg-gray-800 rounded-full shadow-xl border border-gray-200 dark:border-gray-700 animate-in fade-in zoom-in-95 duration-150"
                      >
                        {AVAILABLE_BLOG_REACTIONS.map(emoji => {
                          const isActive = post.userReaction === emoji;
                          return (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                handlePostReaction(emoji);
                                setShowReactionPicker(false);
                              }}
                              className={cn(
                                'text-xl p-1.5 rounded-full hover:scale-125 transition-transform duration-150',
                                isActive && 'bg-primary-100 dark:bg-primary-900/40 ring-2 ring-primary-500'
                              )}
                              title={emoji}
                            >
                              {emoji}
                            </button>
                          );
                        })}

                        <div className="w-[1px] h-5 bg-gray-200 dark:bg-gray-700 mx-0.5" />

                        {/* Sticker picker trigger button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (!currentUserId) {
                              handleRequireAuth();
                              return;
                            }
                            setShowReactionPicker(false);
                            setShowPostStickerPicker(true);
                          }}
                          className="p-1.5 rounded-full hover:scale-125 transition-transform duration-150 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                          title="React with sticker"
                        >
                          <Sparkles className="w-5 h-5" />
                        </button>
                      </div>
                    )}

                    {/* Post Sticker Picker Drawer / Popover */}
                    {showPostStickerPicker && (
                      <div
                        ref={postStickerPickerRef}
                        className="absolute bottom-full mb-2 right-0 z-30"
                      >
                        {renderEmojiStickerPicker ? (
                          renderEmojiStickerPicker({
                            isOpen: showPostStickerPicker,
                            onClose: () => setShowPostStickerPicker(false),
                            onSelectEmoji: emoji => {
                              handlePostReaction(emoji);
                              setShowPostStickerPicker(false);
                            },
                            onSelectSticker: sticker => {
                              const sUrl = sticker.url || sticker.imageUrl;
                              if (sUrl) {
                                handlePostReaction(`sticker:${sUrl}`);
                              }
                              setShowPostStickerPicker(false);
                            },
                            initialTab: 'stickers',
                          })
                        ) : (
                          <div className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 w-64">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                React with a Sticker
                              </span>
                              <button
                                type="button"
                                onClick={() => setShowPostStickerPicker(false)}
                                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                              {SAMPLE_STICKERS.map((st, i) => (
                                <button
                                  key={st.url || i}
                                  type="button"
                                  onClick={() => {
                                    handlePostReaction(`sticker:${st.url}`);
                                    setShowPostStickerPicker(false);
                                  }}
                                  className="p-1 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700/60 transition-transform hover:scale-110 flex flex-col items-center gap-1 group"
                                  title={st.name}
                                >
                                  <SafeImage
                                    src={resolveMedia(st.url)}
                                    alt={st.name}
                                    resolveUrl={false}
                                    className="w-10 h-10 object-contain rounded-lg shadow-sm"
                                  />
                                  <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate max-w-full">
                                    {st.name}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Quick Like / Reaction button */}
                    <Button
                      variant={isPostLiked ? 'primary' : 'outline'}
                      size={isBelow('sm') ? 'sm' : 'md'}
                      onClick={() => {
                        if (!currentUserId) {
                          handleRequireAuth();
                          return;
                        }
                        if (onTogglePostReaction) {
                          onTogglePostReaction(post.id, post.userReaction || '❤️');
                        } else if (onLikePost) {
                          onLikePost(post.id);
                        } else {
                          showToast.success('Post liked!');
                        }
                      }}
                      className={cn(
                        'flex-1 sm:flex-none transition-all duration-200',
                        isPostLiked && 'bg-danger-500 hover:bg-danger-600 border-danger-500 text-white'
                      )}
                    >
                      {isPostLiked && post.userReaction && isStickerReaction(post.userReaction) ? (
                        <SafeImage
                          src={resolveMedia(getStickerUrlFromReaction(post.userReaction))}
                          alt="sticker"
                          resolveUrl={false}
                          className="w-4 h-4 object-contain rounded mr-2 inline-block"
                        />
                      ) : (
                        <Heart
                          className={cn(
                            'h-4 w-4 mr-2',
                            isPostLiked && 'fill-white text-white'
                          )}
                        />
                      )}
                      {isPostLiked
                        ? post.userReaction
                          ? isStickerReaction(post.userReaction)
                            ? 'Reacted'
                            : `${post.userReaction} Liked`
                          : 'Liked'
                        : 'Like'}
                    </Button>

                    {/* Emoji Reaction Trigger */}
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUserId) {
                          handleRequireAuth();
                          return;
                        }
                        setShowReactionPicker(prev => !prev);
                      }}
                      className={cn(
                        'p-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-500 hover:text-gray-700 dark:hover:text-gray-300',
                        showReactionPicker && 'bg-gray-100 dark:bg-gray-800 text-primary-600'
                      )}
                      title="React with emoji"
                    >
                      <SmilePlus className="w-5 h-5" />
                    </button>

                    {/* Share Button */}
                    <Button
                      variant="outline"
                      size={isBelow('sm') ? 'sm' : 'md'}
                      onClick={() => {
                        if (onOpenShareStudio) {
                          onOpenShareStudio(post);
                        } else if (onSharePost) {
                          onSharePost(post.id, 'modal');
                        } else {
                          setInternalShareStudioOpen(true);
                        }
                      }}
                      className="flex-1 sm:flex-none border-gray-200 dark:border-gray-700"
                    >
                      <Share2 className="h-4 w-4 mr-2 text-success-500" />
                      Share
                    </Button>

                    {/* Export PDF Button */}
                    {showExportPdf && (
                      <Button
                        variant="outline"
                        size={isBelow('sm') ? 'sm' : 'md'}
                        onClick={handleExportPdf}
                        disabled={isExportingPdf}
                        className="flex-1 sm:flex-none border-gray-200 dark:border-gray-700 text-primary-600 hover:text-primary-700 dark:text-primary-400"
                        title="Export Article as PDF (with rendered diagrams)"
                        aria-label="Export Article as PDF"
                      >
                        {isExportingPdf ? (
                          <div className="w-4 h-4 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mr-2" />
                        ) : (
                          <Printer className="h-4 w-4 mr-2" />
                        )}
                        Export PDF
                      </Button>
                    )}
                  </div>
                </div>

                {/* Reaction Pills */}
                {Array.isArray(post.reactions) && post.reactions.some(r => r.count > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-200/60 dark:border-gray-800/60">
                    {post.reactions
                      .filter(r => r.count > 0)
                      .map(reaction => {
                        const isUserReacted =
                          post.userReaction === reaction.emoji ||
                          Boolean(
                            currentUserId &&
                              reaction.users?.some(u =>
                                typeof u === 'string'
                                  ? u === String(currentUserId)
                                  : String(u?.userId) === String(currentUserId)
                              )
                          );
                        const isSticker = isStickerReaction(reaction.emoji);
                        return (
                          <button
                            key={reaction.emoji}
                            type="button"
                            onClick={() => handlePostReaction(reaction.emoji)}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all duration-150 border',
                              isUserReacted
                                ? 'bg-primary-50 dark:bg-primary-950/40 border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300 ring-1 ring-primary-400'
                                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/60'
                            )}
                          >
                            {isSticker ? (
                              <SafeImage
                                src={resolveMedia(getStickerUrlFromReaction(reaction.emoji))}
                                alt="sticker"
                                resolveUrl={false}
                                className="w-4 h-4 object-contain rounded"
                              />
                            ) : (
                              <span>{reaction.emoji}</span>
                            )}
                            <span>{reaction.count}</span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            </footer>

            {/* Minimal Executive Print Footer (visible only when printed) */}
            <div className="hidden print:flex items-center justify-between mt-12 pt-4 border-t border-gray-300 text-xs text-gray-500 not-prose">
              <div>
                Published by {tenantName || brandName || 'Zenora Sanctuary'} • {formatDate(post.publishedAt)}
              </div>
              <div className="font-mono text-[10px]">
                Executive Publication
              </div>
            </div>
          </article>

          {/* Mobile / Inline Newsletter Subscription (ensures readers on small screens can subscribe) */}
          {showNewsletter && (
            <div className={cn(isAbove('lg') ? 'hidden' : 'block my-6 sm:my-8', 'print:hidden')}>
              <BlogNewsletterCard
                variant="inline"
                title={newsletterTitle}
                description={newsletterDescription}
                placeholder={newsletterPlaceholder}
                buttonText={newsletterButtonText}
                onSubscribe={onSubscribeNewsletter}
              />
            </div>
          )}

          {/* Comments Section */}
          {!hideComments && showComments !== false && (
            <div className="print:hidden">
              {renderComments ? (
                renderComments(post, resolveMedia)
              ) : (
                <div className="single-blog-comment-section" data-testid="single-blog-comment-section">
                  <BlogCommentSection
                    postId={post.id}
                    initialComments={externalComments}
                    currentUserId={currentUserId}
                    currentUserRole={currentUserRole}
                    currentUserName={currentUserName}
                    currentUserAvatar={currentUserAvatar}
                    onAddComment={onAddComment}
                    onLikeComment={onLikeComment}
                    onDislikeComment={onDislikeComment}
                    onReportComment={onReportComment}
                    onToggleCommentReaction={onToggleCommentReaction}
                    onDeleteComment={onDeleteComment}
                    onUploadMedia={onUploadMedia}
                    renderEmojiStickerPicker={renderEmojiStickerPicker}
                    onRequireAuth={onRequireAuth}
                    resolveMediaUrl={resolveMedia}
                    apiBaseUrl={apiBaseUrl}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar (3-4 Columns on Desktop: Table of Contents + Related Navigation) */}
        {hasSidebarContent && (
          <div
            className={cn(
              'lg:col-span-4 xl:col-span-3 space-y-6 print:hidden',
              effectiveTocPosition === 'left' && 'lg:order-first'
            )}
          >
            {effectiveShowToc && tableOfContents.length > 0 && (
              <BlogSidebar
                type="tableOfContents"
                currentPost={post}
                hideOnMobile={effectiveMobileTocPosition !== 'bottom'}
                tocTitle={effectiveTocTitle}
                maxHeadingLevel={effectiveMaxHeadingLevel}
              />
            )}
            {!hideSidebarNavigation && (
              <BlogSidebar
                type="navigation"
                currentPost={post}
                relatedPosts={relatedPosts}
                allPosts={sourcePosts}
                categories={categories}
                onPostClick={onPostClick}
                onSubscribeNewsletter={onSubscribeNewsletter}
                showNewsletter={showNewsletter}
                newsletterTitle={newsletterTitle}
                newsletterDescription={newsletterDescription}
                newsletterPlaceholder={newsletterPlaceholder}
                newsletterButtonText={newsletterButtonText}
              />
            )}
          </div>
        )}
      </div>

      {/* Related Posts */}
      {!hideRelatedPosts && (
        renderRelatedPosts ? (
          renderRelatedPosts(relatedPosts, resolveMedia)
        ) : relatedPosts.length > 0 && (
          <div className="single-blog-default-related-articles mt-12 sm:mt-16 print:hidden">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-6 sm:mb-8">
              {relatedPostsTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
              {relatedPosts.map(relatedPost => (
                <Card
                  key={relatedPost.id}
                  onClick={() => onPostClick?.(relatedPost)}
                  className="hover:shadow-lg transition-shadow cursor-pointer border border-border bg-card overflow-hidden rounded-2xl flex flex-col justify-between shadow-xs"
                >
                  <div>
                    <div className="aspect-[16/10] bg-muted/40 overflow-hidden">
                      <SafeImage
                        src={resolveMedia(
                          relatedPost.coverImage ||
                          relatedPost.seoMeta?.ogImage ||
                          'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80'
                        )}
                        alt={relatedPost.title}
                        resolveUrl={false}
                        loading="lazy"
                        fetchPriority="auto"
                        decoding="async"
                        showShimmer={true}
                        enableRetry={true}
                        wrapperClassName="w-full h-full"
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <CardContent className="p-5">
                      <Badge variant="outline" className="mb-2.5 text-xs border-border">
                        {relatedPost.category}
                      </Badge>
                      <h3 className="font-bold text-foreground mb-2 line-clamp-2 text-base leading-snug">
                        {relatedPost.title}
                      </h3>
                      <p className="text-muted-foreground text-xs sm:text-sm mb-3 line-clamp-2 leading-relaxed">
                        {relatedPost.excerpt}
                      </p>
                    </CardContent>
                  </div>
                  <div className="px-5 pb-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3 w-3 shrink-0" />
                      {formatDate(relatedPost.publishedAt)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3 w-3 shrink-0" />
                      {relatedPost.readingTime || 4} min read
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )
      )}

      {/* Interactive PDF Document Viewer Modal */}
      {renderPdfViewerModal ? (
        renderPdfViewerModal({
          isOpen: Boolean(previewPdfAttachment),
          attachment: previewPdfAttachment,
          onClose: () => setPreviewPdfAttachment(null),
          resolveMediaUrl: resolveMedia,
        })
      ) : (
        <BlogPdfViewerModal
          isOpen={Boolean(previewPdfAttachment)}
          attachment={previewPdfAttachment}
          onClose={() => setPreviewPdfAttachment(null)}
          resolveMediaUrl={resolveMedia}
        />
      )}

      {/* Social Share & SEO Studio Modal Fallback */}
      <SocialShareStudioModal
        open={internalShareStudioOpen}
        onOpenChange={setInternalShareStudioOpen}
        item={post}
        type="blog"
        tenantName={brandName || tenantName || 'Beyond'}
        apiBaseUrl={apiBaseUrl}
        readOnly={true}
        resolveMediaUrl={resolveMedia}
      />
    </div>
  );
};
