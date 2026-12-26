// Blog system TypeScript interfaces and types
export interface BlogAttachment {
  id: string;
  url: string;
  originalName: string;
  mimeType?: string;
  extension?: string;
  category?: 'image' | 'video' | 'audio' | 'pdf' | 'document' | 'archive';
  size?: number;
  uploadedAt?: string;
  embedType?: 'youtube' | 'vimeo' | 'loom' | 'video' | 'iframe' | 'audio' | 'upload' | string;
  embedUrl?: string;
  embedHtml?: string;
  status?: string;
  isChunked?: boolean;
  uploadId?: string;
  metadata?: any;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  coverImage?: string;
  attachments?: BlogAttachment[];
  author: {
    id: string;
    name: string;
    avatar?: string;
    bio?: string;
    headline?: string;
    primaryRole?: string;
  };
  publishedAt: string;
  updatedAt?: string;
  tags: string[];
  category: string;
  readingTime: number;
  featured: boolean;
  status: 'draft' | 'published' | 'archived';
  seoMeta?: {
    title?: string;
    description?: string;
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string[] | string;
    ogImage?: string;
    ogImageUrl?: string;
    [key: string]: any;
  };
  stats: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
  };
  viewsCount?: number;
  likesCount?: number;
  commentsCount?: number;
  sharesCount?: number;
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  reactions?: BlogReactionItem[];
  userReaction?: string | null;
  hasLiked?: boolean;
  isLiked?: boolean;
}

/**
 * Resiliently extracts the view count from a blog post, handling both structured
 * `post.stats.views` and top-level `post.viewsCount` / `post.views`.
 */
export function getBlogPostViews(post?: Partial<BlogPost> | null): number {
  if (!post) return 0;
  return Math.max(
    0,
    Number(
      post.stats?.views !== undefined && post.stats?.views !== null
        ? post.stats.views
        : (post as any).viewsCount !== undefined && (post as any).viewsCount !== null
        ? (post as any).viewsCount
        : (post as any).views !== undefined && (post as any).views !== null
        ? (post as any).views
        : 0
    ) || 0
  );
}

export interface BlogReactionItem {
  emoji: string;
  count: number;
  users?: Array<{
    userId?: string | number;
    username?: string;
    avatar?: string;
  } | string>;
}

export interface BlogComment {
  id: string;
  postId: string;
  userId?: string;
  author: {
    id: string;
    name: string;
    username?: string;
    avatar?: string;
    role?: string;
  };
  content: string;
  createdAt: string;
  updatedAt?: string;
  parentId?: string; // For nested replies
  likes: number;
  dislikes: number;
  reactions?: BlogReactionItem[];
  userReaction?: string | null;
  stickerUrl?: string;
  mediaUrl?: string;
  attachments?: BlogAttachment[];
  isModerated: boolean;
  isReported: boolean;
  replies?: BlogComment[];
}

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  postCount: number;
  color?: string;
}

export interface BlogFilters {
  search: string;
  tags: string[];
  categories: string[];
  authors: string[];
  dateRange: {
    start?: string;
    end?: string;
  };
  sortBy: 'newest' | 'oldest' | 'popular' | 'trending';
}

export interface BlogPagination {
  page: number;
  limit: number;
  total: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface TableOfContentsItem {
  id: string;
  title: string;
  level: number;
  anchor: string;
}

export type BlogTocPosition = 'right' | 'left' | 'none';
export type BlogMobileTocPosition = 'top' | 'inline' | 'bottom' | 'sticky' | 'none';

export interface BlogTocOptions {
  showTableOfContents?: boolean;
  tocPosition?: BlogTocPosition;
  mobileTocPosition?: BlogMobileTocPosition;
  defaultMobileTocOpen?: boolean;
  tocTitle?: string;
  maxHeadingLevel?: number;
}

export interface BlogNewsletterSubscribeResult {
  success: boolean;
  message?: string;
  alreadySubscribed?: boolean;
}

export type BlogNewsletterSubscribeFn = (
  email: string
) => Promise<BlogNewsletterSubscribeResult | void> | void;

export interface BlogNewsletterProps {
  title?: string;
  description?: string;
  placeholder?: string;
  buttonText?: string;
  successTitle?: string;
  successMessage?: string;
  onSubscribe?: BlogNewsletterSubscribeFn;
  loading?: boolean;
  variant?: 'card' | 'inline' | 'banner';
  className?: string;
  compact?: boolean;
}

