import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  MessageCircle,
  CornerDownRight,
  ThumbsDown,
  Flag,
  Reply,
  Send,
  Heart,
  Smile,
  SmilePlus,
  Sparkles,
  Trash2,
  ChevronDown,
  ChevronUp,
  X,
  Paperclip,
  RefreshCw,
  ExternalLink,
  LogIn,
} from 'lucide-react';
import { Button } from '../Button';
import { Card, CardHeader, CardTitle, CardContent } from '../Card';
import { Textarea } from '../Textarea';
import { Avatar, AvatarImage, AvatarFallback } from '../Avatar';
import { Badge } from '../Badge';
import { Alert, AlertDescription } from '../Alert';
import { showToast } from '../Toast';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useComments } from './hooks/useComments';
import { cn } from '../../utils/cn';
import { SafeImage } from '../SafeImage';
import { resolveMediaUrl as defaultResolveMediaUrl } from '../../utils/media';
import type { BlogComment, BlogReactionItem } from './types';

export const AVAILABLE_BLOG_REACTIONS = ['👍', '❤️', '😂', '🎉', '🔥', '🚀', '👀', '👏'];
export const CURATED_EMOJI_LIST = ['👍', '❤️', '🔥', '👏', '🎉', '💡', '🚀', '👀', '😂', '🙌', '✨', '💯', '🙏', '😍', '🥳'];

export const SAMPLE_STICKERS = [
  { name: 'Sparkles', url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=100&auto=format&fit=crop&q=60' },
  { name: 'Thumbs Up', url: 'https://images.unsplash.com/photo-1516251193007-45ef944ab0c6?w=100&auto=format&fit=crop&q=60' },
  { name: 'Zen Bloom', url: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=100&auto=format&fit=crop&q=60' },
  { name: 'Rocket', url: 'https://images.unsplash.com/photo-1517976487502-54446b77fd56?w=100&auto=format&fit=crop&q=60' },
];

export const isStickerReaction = (val?: string | null): boolean => {
  if (!val || typeof val !== 'string') return false;
  const s = val.trim();
  return (
    s.startsWith('sticker:') ||
    s.startsWith('data:image/') ||
    s.startsWith('/uploads/') ||
    s.startsWith('http://') ||
    s.startsWith('https://') ||
    /\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(s)
  );
};

export const getStickerUrlFromReaction = (val?: string | null): string => {
  if (!val || typeof val !== 'string') return '';
  const s = val.trim();
  if (s.startsWith('sticker:')) {
    return s.replace(/^sticker:/, '').trim();
  }
  return s;
};

export const isImageAttachment = (url?: string, name?: string): boolean => {
  const target = (name || url || '').toLowerCase();
  return (
    target.startsWith('data:image/') ||
    /\.(png|jpe?g|gif|webp|svg|avif)(\?.*)?$/i.test(target)
  );
};

export interface BlogCommentSectionProps {
  postId: string;
  initialComments?: BlogComment[];
  currentUserId?: string | number;
  currentUserRole?: string;
  currentUserName?: string;
  currentUserAvatar?: string;
  onRequireAuth?: () => void;
  onAddComment?: (
    content: string,
    parentId?: string,
    stickerUrl?: string,
    mediaUrl?: string
  ) => Promise<void>;
  onLikeComment?: (commentId: string) => void;
  onDislikeComment?: (commentId: string) => void;
  onReportComment?: (commentId: string) => void;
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
  className?: string;
  resolveMediaUrl?: (url?: string) => string;
  apiBaseUrl?: string;
}

interface CommentInputComposerProps {
  currentUserAvatar?: string;
  currentUserName?: string;
  placeholder?: string;
  replyingToAuthor?: string;
  onCancelReply?: () => void;
  onSubmit: (content: string, stickerUrl?: string, mediaUrl?: string) => Promise<void>;
  onUploadMedia?: (file: File) => Promise<string>;
  renderEmojiStickerPicker?: BlogCommentSectionProps['renderEmojiStickerPicker'];
  autoFocus?: boolean;
  isCompact?: boolean;
  resolveMediaUrl?: (url?: string) => string;
}

const CommentInputComposer: React.FC<CommentInputComposerProps> = ({
  currentUserAvatar,
  currentUserName,
  placeholder = 'Share your thoughts, insights, or ask a question...',
  replyingToAuthor,
  onCancelReply,
  onSubmit,
  onUploadMedia,
  renderEmojiStickerPicker,
  autoFocus = false,
  isCompact = false,
  resolveMediaUrl,
}) => {
  const [content, setContent] = useState('');
  const [attachedSticker, setAttachedSticker] = useState<{ url?: string; imageUrl?: string; name?: string } | null>(null);
  const [attachedMedia, setAttachedMedia] = useState<{ url: string; name: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showBuiltinPicker, setShowBuiltinPicker] = useState(false);
  const [builtinTab, setBuiltinTab] = useState<'emojis' | 'stickers'>('emojis');
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Close built-in picker on click outside
  useEffect(() => {
    if (!showBuiltinPicker) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowBuiltinPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showBuiltinPicker]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      if (onUploadMedia) {
        const url = await onUploadMedia(file);
        setAttachedMedia({ url, name: file.name });
      } else {
        // Fallback: create object URL or read as Data URL for preview
        const reader = new FileReader();
        reader.onload = (event) => {
          const result = event.target?.result as string;
          setAttachedMedia({ url: result, name: file.name });
        };
        reader.readAsDataURL(file);
      }
    } catch (err) {
      console.error('Failed to upload file:', err);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFormSubmit = async () => {
    const textToSend = content.trim();
    const finalStickerUrl = attachedSticker?.url || attachedSticker?.imageUrl;
    const finalMediaUrl = attachedMedia?.url;

    if (!textToSend && !finalStickerUrl && !finalMediaUrl) return;

    setIsSubmitting(true);
    try {
      await onSubmit(textToSend, finalStickerUrl, finalMediaUrl);
      setContent('');
      setAttachedSticker(null);
      setAttachedMedia(null);
      setShowBuiltinPicker(false);
      setShowCustomPicker(false);
      if (onCancelReply) onCancelReply();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleFormSubmit();
    }
  };

  const hasContentToSubmit = Boolean(content.trim() || attachedSticker || attachedMedia);

  return (
    <div className={cn(
      'relative rounded-2xl transition-all',
      isCompact
        ? 'p-3 bg-gray-50/90 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700'
        : 'p-3.5 sm:p-4 bg-gray-50/50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-700 focus-within:border-primary-400 dark:focus-within:border-primary-600 focus-within:ring-2 focus-within:ring-primary-500/10'
    )}>
      {/* Replying Indicator */}
      {replyingToAuthor && (
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-200/80 dark:border-gray-700/80 text-xs text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1 font-medium">
            <CornerDownRight className="w-3.5 h-3.5 text-primary-500" />
            <span>Replying to @{replyingToAuthor}</span>
          </span>
          {onCancelReply && (
            <button
              type="button"
              onClick={onCancelReply}
              className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-0.5 rounded transition"
              title="Cancel reply"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Attachment Previews */}
      <div className="flex flex-wrap items-center gap-2 mb-2">
        {/* Attached Sticker Preview Chip */}
        {attachedSticker && (
          <div className="flex items-center gap-2 p-1 px-2.5 bg-primary-50 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-800 rounded-xl text-xs text-gray-900 dark:text-gray-100 animate-in fade-in duration-150 shadow-2xs">
            <SafeImage
              src={resolveMediaUrl ? resolveMediaUrl(attachedSticker.url || attachedSticker.imageUrl) : (attachedSticker.url || attachedSticker.imageUrl)}
              alt={attachedSticker.name || 'Sticker'}
              resolveUrl={false}
              className="w-7 h-7 object-contain drop-shadow"
            />
            <span className="text-[11px] font-semibold">{attachedSticker.name || 'Sticker'}</span>
            <button
              type="button"
              onClick={() => setAttachedSticker(null)}
              className="text-gray-400 hover:text-danger-500 p-0.5 rounded transition"
              title="Remove sticker"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Attached Media / Image Preview Chip */}
        {attachedMedia && (
          <div className="flex items-center gap-2 p-1 px-2.5 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs text-gray-900 dark:text-gray-100 animate-in fade-in duration-150 shadow-2xs">
            {isImageAttachment(attachedMedia.url, attachedMedia.name) ? (
              <SafeImage
                src={resolveMediaUrl ? resolveMediaUrl(attachedMedia.url) : attachedMedia.url}
                alt={attachedMedia.name}
                resolveUrl={false}
                className="w-7 h-7 rounded-lg object-cover border border-gray-200 dark:border-gray-700"
              />
            ) : (
              <Paperclip className="w-4 h-4 text-primary-500 shrink-0" />
            )}
            <span className="text-[11px] font-medium max-w-[160px] sm:max-w-xs truncate">
              {attachedMedia.name}
            </span>
            <button
              type="button"
              onClick={() => setAttachedMedia(null)}
              className="text-gray-400 hover:text-danger-500 p-0.5 rounded transition"
              title="Remove attachment"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Input Row */}
      <div className="flex items-start gap-2.5 sm:gap-3">
        {!isCompact && (
          <Avatar size="sm" className="shrink-0 mt-1 hidden sm:flex">
            <AvatarImage src={resolveMediaUrl ? resolveMediaUrl(currentUserAvatar) : currentUserAvatar} />
            <AvatarFallback>{(currentUserName || 'U')[0].toUpperCase()}</AvatarFallback>
          </Avatar>
        )}

        <div className="flex-1 min-w-0">
          <Textarea
            ref={textareaRef}
            placeholder={placeholder}
            value={content}
            onChange={e => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus={autoFocus}
            rows={isCompact ? 2 : 3}
            className={cn(
              'w-full text-xs sm:text-sm border-0 bg-transparent p-0 focus:ring-0 focus:outline-none resize-none placeholder:text-gray-400 dark:placeholder:text-gray-500 text-gray-900 dark:text-gray-100',
              isCompact && 'min-h-[50px]'
            )}
          />

          {/* Action Footer Bar */}
          <div className="flex items-center justify-between pt-2 mt-1 border-t border-gray-200/60 dark:border-gray-700/60">
            {/* Attachment & Emoji Triggers */}
            <div className="flex items-center gap-1 relative">
              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={handleFileChange}
              />

              {/* Attach File Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className={cn(
                  'p-1.5 rounded-xl transition text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800',
                  isUploading && 'opacity-60 cursor-not-allowed'
                )}
                title="Attach image or document"
              >
                {isUploading ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-primary-500" />
                ) : (
                  <Paperclip className="w-4 h-4" />
                )}
              </button>

              {/* Emoji & Sticker Button */}
              <button
                type="button"
                onClick={() => {
                  if (renderEmojiStickerPicker) {
                    setShowCustomPicker(prev => !prev);
                  } else {
                    setShowBuiltinPicker(prev => !prev);
                  }
                }}
                className={cn(
                  'p-1.5 rounded-xl transition text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800',
                  (showBuiltinPicker || showCustomPicker) && 'text-primary-600 bg-primary-50 dark:bg-primary-950/40'
                )}
                title="Insert emoji or sticker"
              >
                <Smile className="w-4 h-4" />
              </button>

              {/* Built-in Emoji & Sticker Popover (Fallback if custom picker not injected) */}
              {showBuiltinPicker && !renderEmojiStickerPicker && (
                <div
                  ref={pickerRef}
                  className="absolute left-0 bottom-full mb-2 z-40 w-72 p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 animate-in fade-in zoom-in-95 duration-150"
                >
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100 dark:border-gray-700 text-xs">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setBuiltinTab('emojis')}
                        className={cn(
                          'font-semibold px-2 py-0.5 rounded-lg transition',
                          builtinTab === 'emojis'
                            ? 'bg-primary-50 text-primary-600 dark:bg-primary-950 dark:text-primary-400'
                            : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                        )}
                      >
                        Emojis
                      </button>
                      <button
                        type="button"
                        onClick={() => setBuiltinTab('stickers')}
                        className={cn(
                          'font-semibold px-2 py-0.5 rounded-lg transition',
                          builtinTab === 'stickers'
                            ? 'bg-primary-50 text-primary-600 dark:bg-primary-950 dark:text-primary-400'
                            : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                        )}
                      >
                        Stickers
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBuiltinPicker(false)}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {builtinTab === 'emojis' ? (
                    <div className="grid grid-cols-5 gap-1.5 max-h-48 overflow-y-auto">
                      {CURATED_EMOJI_LIST.map(emoji => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            setContent(prev => prev + emoji);
                            setShowBuiltinPicker(false);
                            textareaRef.current?.focus();
                          }}
                          className="text-xl p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 hover:scale-125 transition-transform"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                      {SAMPLE_STICKERS.map(sticker => (
                        <button
                          key={sticker.name}
                          type="button"
                          onClick={() => {
                            setAttachedSticker(sticker);
                            setShowBuiltinPicker(false);
                          }}
                          className="flex flex-col items-center p-2 rounded-xl border border-gray-100 dark:border-gray-700 hover:bg-primary-50/50 dark:hover:bg-primary-950/30 transition hover:scale-105"
                        >
                          <SafeImage
                            src={resolveMediaUrl ? resolveMediaUrl(sticker.url) : sticker.url}
                            alt={sticker.name}
                            resolveUrl={false}
                            className="w-12 h-12 object-contain rounded-lg"
                          />
                          <span className="text-[10px] text-gray-600 dark:text-gray-300 font-medium mt-1">
                            {sticker.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Injected Full Custom Picker */}
              {showCustomPicker && renderEmojiStickerPicker && (
                <div className="relative z-40">
                  {renderEmojiStickerPicker({
                    isOpen: showCustomPicker,
                    onClose: () => setShowCustomPicker(false),
                    onSelectEmoji: (emoji) => {
                      setContent(prev => prev + emoji);
                      setShowCustomPicker(false);
                      textareaRef.current?.focus();
                    },
                    onSelectSticker: (sticker) => {
                      setAttachedSticker(sticker);
                      setShowCustomPicker(false);
                    },
                  })}
                </div>
              )}
            </div>

            {/* Right Buttons: Cancel (if reply) + Submit */}
            <div className="flex items-center gap-2">
              {onCancelReply && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onCancelReply}
                  className="h-7 px-2.5 text-xs text-gray-500 dark:text-gray-400"
                >
                  Cancel
                </Button>
              )}

              <Button
                variant="primary"
                size="sm"
                onClick={handleFormSubmit}
                disabled={!hasContentToSubmit || isSubmitting || isUploading}
                className="h-7 sm:h-8 px-3 sm:px-4 text-xs font-semibold rounded-xl"
                aria-label={replyingToAuthor ? 'Submit reply' : 'Post comment'}
              >
                {isSubmitting ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : (
                  <Send className="h-3.5 w-3.5 mr-1.5" />
                )}
                <span>{isSubmitting ? 'Posting...' : replyingToAuthor ? 'Reply' : 'Post Comment'}</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface CommentItemProps {
  comment: BlogComment;
  allCommentsMap?: Map<string, BlogComment>;
  currentUserId?: string | number;
  currentUserRole?: string;
  currentUserAvatar?: string;
  currentUserName?: string;
  onRequireAuth?: () => void;
  onLike: (commentId: string) => void;
  onDislike: (commentId: string) => void;
  onReport: (commentId: string) => void;
  onReply: (content: string, parentId: string, stickerUrl?: string, mediaUrl?: string) => Promise<void> | void;
  onToggleReaction: (commentId: string, emoji: string) => void;
  onDelete?: (commentId: string) => Promise<void> | void;
  onUploadMedia?: (file: File) => Promise<string>;
  renderEmojiStickerPicker?: BlogCommentSectionProps['renderEmojiStickerPicker'];
  level?: number;
  resolveMediaUrl?: (url?: string) => string;
}

const CommentItem: React.FC<CommentItemProps> = ({
  comment,
  allCommentsMap,
  currentUserId,
  currentUserRole,
  currentUserAvatar,
  currentUserName,
  onRequireAuth,
  onLike,
  onDislike,
  onReport,
  onReply,
  onToggleReaction,
  onDelete,
  onUploadMedia,
  renderEmojiStickerPicker,
  level = 0,
  resolveMediaUrl,
}) => {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [showReactionsToolbar, setShowReactionsToolbar] = useState(false);
  const [showPickerForReaction, setShowPickerForReaction] = useState(false);
  const [isRepliesExpanded, setIsRepliesExpanded] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { isBelow } = useBreakpoint();

  const checkAuth = (actionName = 'interact'): boolean => {
    if (!currentUserId) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        showToast.info(`Please sign in to ${actionName}`);
      }
      return false;
    }
    return true;
  };

  // Close reaction toolbar on click outside
  useEffect(() => {
    if (!showReactionsToolbar) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setShowReactionsToolbar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showReactionsToolbar]);

  const handleDelete = async () => {
    if (!onDelete) return;
    if (window.confirm('Are you sure you want to delete this comment?')) {
      setIsDeleting(true);
      try {
        await onDelete(comment.id);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const formatCommentTime = (dateString?: string) => {
    if (!dateString) return 'recently';
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
    return date.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: isBelow('sm') ? '2-digit' : 'numeric',
    });
  };

  // Reactions resolution
  const userReaction =
    comment.userReaction ||
    comment.reactions?.find(r =>
      Array.isArray(r.users) &&
      r.users.some(u =>
        typeof u === 'string'
          ? u === String(currentUserId)
          : String((u as any)?.userId || (u as any)?.id) === String(currentUserId)
      )
    )?.emoji ||
    null;

  const hasLoved =
    userReaction === '❤️' ||
    Boolean(
      comment.reactions?.some(
        r =>
          (r.emoji === '❤️' || r.emoji === 'heart') &&
          Array.isArray(r.users) &&
          r.users.some(u =>
            typeof u === 'string'
              ? u === String(currentUserId)
              : String((u as any)?.userId || (u as any)?.id) === String(currentUserId)
          )
      )
    );

  // Author & Permissions
  const authorName = comment.author?.name || comment.author?.username || 'Guest Reader';
  const authorRole = comment.author?.role;
  const isAuthor =
    currentUserId &&
    (String(comment.author?.id) === String(currentUserId) ||
      String(comment.userId) === String(currentUserId));
  const isAdmin =
    currentUserRole &&
    ['Admin', 'Manager', 'SuperAdmin', 'admin'].includes(String(currentUserRole));
  const canDelete = Boolean(onDelete && (isAuthor || isAdmin));

  // Determine parent comment author if reply
  const parentComment = comment.parentId && allCommentsMap ? allCommentsMap.get(String(comment.parentId)) : null;

  const renderRoleBadge = (role?: string) => {
    if (!role || role === 'Customer' || role === 'Reader' || role === 'Guest Reader') return null;
    const lower = role.toLowerCase();
    if (lower.includes('specialist') || lower.includes('employee')) {
      return (
        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
          Specialist
        </span>
      );
    }
    if (lower.includes('admin') || lower.includes('manager')) {
      return (
        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
          Admin
        </span>
      );
    }
    if (lower.includes('author') || lower.includes('editorial')) {
      return (
        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-primary-500/10 text-primary-600 dark:text-primary-400 border border-primary-500/20">
          Author
        </span>
      );
    }
    return (
      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-gray-500/10 text-gray-600 dark:text-gray-400 border border-gray-500/20">
        {role}
      </span>
    );
  };

  const childReplies = comment.replies || [];

  return (
    <div
      className={cn(
        'group transition-colors',
        level > 0 &&
          'ml-3 sm:ml-6 lg:ml-8 pl-3 sm:pl-4 border-l-2 border-primary-200/80 dark:border-primary-900/40 my-3'
      )}
    >
      <div className="flex items-start space-x-3 mb-2">
        <Avatar size={isBelow('sm') ? 'sm' : 'md'} className="shrink-0 mt-0.5">
          <AvatarImage src={resolveMediaUrl ? resolveMediaUrl(comment.author?.avatar) : comment.author?.avatar} />
          <AvatarFallback>{(authorName || 'G')[0].toUpperCase()}</AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          {/* Header with author, role badge, parent author (if reply), timestamp, moderation */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
            <span className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
              {authorName}
            </span>
            {renderRoleBadge(authorRole)}

            {parentComment && (
              <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                <CornerDownRight className="w-3 h-3 text-primary-500" />
                <span className="opacity-80">replied to</span>
                <strong className="text-gray-700 dark:text-gray-300">
                  @{parentComment.author?.name || parentComment.author?.username || 'Reader'}
                </strong>
              </span>
            )}

            <span className="text-xs text-gray-500 dark:text-gray-400">
              • {formatCommentTime(comment.createdAt)}
            </span>
            {comment.isReported && (
              <Badge variant="warning" className="text-[10px] py-0 px-1.5">
                Reported
              </Badge>
            )}
          </div>

          {/* Comment Content (preserved whitespace & break-words) */}
          {comment.content &&
            comment.content !== '✨ [Sticker]' &&
            comment.content !== '📎 [Media]' && (
              <div className="text-gray-800 dark:text-gray-200 mb-2 leading-relaxed text-sm sm:text-base break-words whitespace-pre-wrap">
                {comment.content}
              </div>
            )}

          {/* Attached Sticker Preview */}
          {comment.stickerUrl && (
            <div className="mb-2.5 pt-0.5">
              <SafeImage
                src={resolveMediaUrl ? resolveMediaUrl(comment.stickerUrl) : comment.stickerUrl}
                alt="Comment Sticker"
                resolveUrl={false}
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow select-none hover:scale-105 transition-transform rounded-xl"
              />
            </div>
          )}

          {/* Attached Media / Document Preview */}
          {comment.mediaUrl && (
            <div className="mb-2.5 pt-0.5">
              {isImageAttachment(comment.mediaUrl) ? (
                <div className="relative group/img max-w-sm">
                  <SafeImage
                    src={resolveMediaUrl ? resolveMediaUrl(comment.mediaUrl) : comment.mediaUrl}
                    alt="Comment attachment"
                    resolveUrl={false}
                    onClick={() => window.open(resolveMediaUrl ? resolveMediaUrl(comment.mediaUrl) : comment.mediaUrl, '_blank')}
                    className="max-h-56 sm:max-h-64 rounded-xl object-contain border border-gray-200 dark:border-gray-800 shadow-2xs cursor-pointer hover:opacity-95 transition"
                  />
                  <button
                    type="button"
                    onClick={() => window.open(resolveMediaUrl ? resolveMediaUrl(comment.mediaUrl) : comment.mediaUrl, '_blank')}
                    className="absolute bottom-2 right-2 p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-lg opacity-0 group-hover/img:opacity-100 transition shadow"
                    title="Open image in new tab"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <a
                  href={resolveMediaUrl ? resolveMediaUrl(comment.mediaUrl) : comment.mediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-800 dark:text-gray-200 transition"
                >
                  <Paperclip className="h-3.5 w-3.5 text-primary-600 dark:text-primary-400" />
                  <span>View attached file</span>
                </a>
              )}
            </div>
          )}

          {/* Comment Actions & Reaction Bar */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 text-xs select-none">
            {/* Quick Love Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (!checkAuth('like this comment')) return;
                onToggleReaction(comment.id, '❤️');
                onLike(comment.id);
              }}
              className={cn(
                'h-7 px-2 text-xs transition-colors rounded-lg',
                hasLoved
                  ? 'text-danger-600 dark:text-danger-400 font-bold bg-danger-50/50 dark:bg-danger-950/30'
                  : 'text-gray-500 dark:text-gray-400 hover:text-danger-600 dark:hover:text-danger-400'
              )}
            >
              <Heart
                className={cn(
                  'h-3.5 w-3.5 mr-1 transition-transform active:scale-125',
                  hasLoved && 'fill-danger-500 text-danger-500'
                )}
              />
              <span>{comment.likes || 0}</span>
            </Button>

            {/* Reaction Toolbar Trigger (SmilePlus) */}
            <div className="relative" ref={toolbarRef}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (!checkAuth('react to this comment')) return;
                  setShowReactionsToolbar(!showReactionsToolbar);
                }}
                className={cn(
                  'h-7 px-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg',
                  showReactionsToolbar && 'text-primary-600 bg-primary-50 dark:bg-primary-950/40'
                )}
                title="Add reaction"
              >
                <SmilePlus className="h-3.5 w-3.5" />
              </Button>

              {/* Floating Reaction Toolbar matching Look posts */}
              {showReactionsToolbar && (
                <div className="absolute left-0 bottom-full mb-1.5 z-30 flex items-center gap-1 p-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-xl animate-in fade-in zoom-in-95 duration-150">
                  {AVAILABLE_BLOG_REACTIONS.map(emoji => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        if (!checkAuth('react to this comment')) return;
                        onToggleReaction(comment.id, emoji);
                        setShowReactionsToolbar(false);
                      }}
                      className={cn(
                        'text-base p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-transform hover:scale-125 active:scale-95',
                        userReaction === emoji && 'bg-primary-50 dark:bg-primary-950/50'
                      )}
                      title={emoji}
                    >
                      {emoji}
                    </button>
                  ))}

                  <div className="w-[1px] h-4 bg-gray-200 dark:bg-gray-700 mx-0.5" />

                  {/* Trigger full emoji/sticker picker */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!checkAuth('react to this comment')) return;
                      setShowReactionsToolbar(false);
                      setShowPickerForReaction(true);
                    }}
                    className="p-1 rounded-lg text-gray-500 hover:text-primary-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                    title="More reactions..."
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Reaction Capsules Pills with Tooltips & Sticker support */}
            {(comment.reactions || [])
              .filter(r => r.count > 0)
              .map(r => {
                const isMine =
                  userReaction === r.emoji ||
                  Boolean(
                    currentUserId &&
                      Array.isArray(r.users) &&
                      r.users.some(u =>
                        typeof u === 'string'
                          ? u === String(currentUserId)
                          : String((u as any)?.userId) === String(currentUserId)
                      )
                  );

                const isSticker = isStickerReaction(r.emoji);
                const stickerSrc = isSticker ? getStickerUrlFromReaction(r.emoji) : '';

                // Extract participant names for tooltip
                const usernames = (r.users || [])
                  .map(u => (typeof u === 'string' ? u : (u as any)?.username || (u as any)?.name || 'User'))
                  .join(', ');

                return (
                  <button
                    key={r.emoji}
                    type="button"
                    onClick={() => {
                      if (!checkAuth('react to this comment')) return;
                      onToggleReaction(comment.id, r.emoji);
                    }}
                    title={usernames ? `Reacted by: ${usernames}` : undefined}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border transition-colors',
                      isMine
                        ? 'bg-primary-50 dark:bg-primary-950/50 border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300 font-bold shadow-2xs'
                        : 'bg-gray-100 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    )}
                  >
                    {isSticker ? (
                      <SafeImage
                        src={resolveMediaUrl ? resolveMediaUrl(stickerSrc) : stickerSrc}
                        alt="Reaction"
                        resolveUrl={false}
                        className="w-4 h-4 object-contain rounded drop-shadow-2xs"
                      />
                    ) : (
                      <span>{r.emoji}</span>
                    )}
                    <span>{r.count}</span>
                  </button>
                );
              })}

            {/* Reply Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (!checkAuth('reply to this comment')) return;
                setShowReplyForm(!showReplyForm);
              }}
              className={cn(
                'h-7 px-2 text-xs text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg',
                showReplyForm && 'text-primary-600 font-bold bg-primary-50 dark:bg-primary-950/40'
              )}
            >
              <Reply className="h-3.5 w-3.5 mr-1" />
              <span>{showReplyForm ? 'Cancel' : 'Reply'}</span>
            </Button>

            {/* Dislike Action */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (!checkAuth('dislike this comment')) return;
                onDislike(comment.id);
              }}
              className="h-7 px-1.5 text-xs text-gray-400 hover:text-danger-600 dark:hover:text-danger-400 rounded-lg"
              title="Dislike"
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </Button>

            {/* Report Action */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (!checkAuth('report this comment')) return;
                onReport(comment.id);
              }}
              className="h-7 px-1.5 text-xs text-gray-400 hover:text-warning-600 dark:hover:text-warning-400 rounded-lg"
              title="Report comment"
            >
              <Flag className="h-3.5 w-3.5" />
            </Button>

            {/* Delete Action (Author / Admin) */}
            {canDelete && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDelete}
                disabled={isDeleting}
                className="h-7 px-1.5 text-xs text-gray-400 hover:text-danger-600 dark:hover:text-danger-400 rounded-lg"
                title="Delete comment"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {/* Full Emoji & Sticker Picker for Comment Reactions */}
          {showPickerForReaction && renderEmojiStickerPicker && (
            <div className="relative z-40">
              {renderEmojiStickerPicker({
                isOpen: showPickerForReaction,
                onClose: () => setShowPickerForReaction(false),
                onSelectEmoji: (emoji) => {
                  onToggleReaction(comment.id, emoji);
                  setShowPickerForReaction(false);
                },
                onSelectSticker: (sticker) => {
                  const sUrl = sticker.url || sticker.imageUrl;
                  if (sUrl) {
                    onToggleReaction(comment.id, sUrl);
                  }
                  setShowPickerForReaction(false);
                },
              })}
            </div>
          )}

          {/* Rich Inline Reply Composer */}
          {showReplyForm && (
            <div className="mt-3">
              <CommentInputComposer
                currentUserAvatar={currentUserAvatar}
                currentUserName={currentUserName}
                placeholder={`Write a thoughtful reply to @${authorName}...`}
                replyingToAuthor={authorName}
                onCancelReply={() => setShowReplyForm(false)}
                onSubmit={async (content, stickerUrl, mediaUrl) => {
                  await onReply(content, comment.id, stickerUrl, mediaUrl);
                  setShowReplyForm(false);
                  setIsRepliesExpanded(true);
                }}
                onUploadMedia={onUploadMedia}
                renderEmojiStickerPicker={renderEmojiStickerPicker}
                autoFocus
                isCompact
                resolveMediaUrl={resolveMediaUrl}
              />
            </div>
          )}

          {/* Collapsible Replies Toggle */}
          {childReplies.length > 0 && (
            <button
              type="button"
              onClick={() => setIsRepliesExpanded(!isRepliesExpanded)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 mt-2 transition-colors cursor-pointer"
            >
              {isRepliesExpanded ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>Hide {childReplies.length} {childReplies.length === 1 ? 'reply' : 'replies'}</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span>View {childReplies.length} {childReplies.length === 1 ? 'reply' : 'replies'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Nested Replies Rendering */}
      {childReplies.length > 0 && isRepliesExpanded && (
        <div className="space-y-2">
          {childReplies.map(reply => (
            <CommentItem
              key={reply.id}
              comment={reply}
              allCommentsMap={allCommentsMap}
              currentUserId={currentUserId}
              currentUserRole={currentUserRole}
              currentUserAvatar={currentUserAvatar}
              currentUserName={currentUserName}
              onLike={onLike}
              onDislike={onDislike}
              onReport={onReport}
              onReply={onReply}
              onToggleReaction={onToggleReaction}
              onDelete={onDelete}
              onUploadMedia={onUploadMedia}
              renderEmojiStickerPicker={renderEmojiStickerPicker}
              onRequireAuth={onRequireAuth}
              level={level + 1}
              resolveMediaUrl={resolveMediaUrl}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const BlogCommentSection: React.FC<BlogCommentSectionProps> = ({
  postId,
  initialComments,
  currentUserId,
  currentUserRole,
  currentUserName,
  currentUserAvatar,
  onRequireAuth,
  onAddComment,
  onLikeComment,
  onDislikeComment,
  onReportComment,
  onToggleCommentReaction,
  onDeleteComment,
  onUploadMedia,
  renderEmojiStickerPicker,
  className = '',
  resolveMediaUrl: customResolveMediaUrl,
  apiBaseUrl,
}) => {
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
  const {
    comments,
    loading,
    error,
    addComment,
    likeComment,
    dislikeComment,
    reportComment,
    deleteComment,
    toggleReaction,
    getCommentCount,
  } = useComments({ postId, initialComments });

  // Build comment map for quick parent lookup in replies
  const allCommentsMap = useMemo(() => {
    const map = new Map<string, BlogComment>();
    const traverse = (items: BlogComment[]) => {
      for (const item of items) {
        if (!item) continue;
        map.set(String(item.id), item);
        if (item.replies && item.replies.length > 0) {
          traverse(item.replies);
        }
      }
    };
    traverse(comments);
    return map;
  }, [comments]);

  const handleSubmitComment = async (
    content: string,
    stickerUrl?: string,
    mediaUrl?: string
  ) => {
    if (!currentUserId) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        showToast.info('Please sign in to post a comment');
      }
      return;
    }

    if (onAddComment) {
      if (mediaUrl !== undefined) {
        await onAddComment(content, undefined, stickerUrl, mediaUrl);
      } else {
        await onAddComment(content, undefined, stickerUrl);
      }
    } else {
      await addComment(content, undefined, stickerUrl, mediaUrl);
    }
  };

  const handleReply = async (
    content: string,
    parentId: string,
    stickerUrl?: string,
    mediaUrl?: string
  ) => {
    if (!currentUserId) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        showToast.info('Please sign in to reply');
      }
      return;
    }

    if (onAddComment) {
      if (mediaUrl !== undefined) {
        await onAddComment(content, parentId, stickerUrl, mediaUrl);
      } else {
        await onAddComment(content, parentId, stickerUrl);
      }
    } else {
      await addComment(content, parentId, stickerUrl, mediaUrl);
    }
  };

  const handleLike = (commentId: string) => {
    if (!currentUserId) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        showToast.info('Please sign in to like this comment');
      }
      return;
    }
    likeComment(commentId);
    onLikeComment?.(commentId);
  };

  const handleDislike = (commentId: string) => {
    if (!currentUserId) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        showToast.info('Please sign in to dislike this comment');
      }
      return;
    }
    dislikeComment(commentId);
    onDislikeComment?.(commentId);
  };

  const handleReport = (commentId: string) => {
    if (!currentUserId) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        showToast.info('Please sign in to report a comment');
      }
      return;
    }
    reportComment(commentId);
    onReportComment?.(commentId);
  };

  const handleToggleReaction = (commentId: string, emoji: string) => {
    if (!currentUserId) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        showToast.info('Please sign in to react to this comment');
      }
      return;
    }
    toggleReaction(commentId, emoji, currentUserId);
    onToggleCommentReaction?.(commentId, emoji);
  };

  const handleDelete = async (commentId: string) => {
    if (onDeleteComment) {
      await onDeleteComment(commentId);
    }
    deleteComment(commentId);
  };

  return (
    <div className={`mt-8 sm:mt-12 ${className}`}>
      <Card className="border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-2xl shadow-xs">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center text-lg sm:text-xl text-gray-900 dark:text-gray-100 font-bold">
            <MessageCircle className="h-5 w-5 mr-2 text-primary-600 dark:text-primary-400" />
            Comments & Discussion ({getCommentCount()})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Main Comment Input Composer or Sign-in Prompt */}
          <div className="mb-6 sm:mb-8">
            {!currentUserId ? (
              <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-primary-50/70 via-gray-50 to-primary-50/40 dark:from-primary-950/30 dark:via-gray-800/50 dark:to-primary-950/20 border border-primary-100 dark:border-primary-900/40 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left transition-all">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/60 flex items-center justify-center text-primary-600 dark:text-primary-400 shrink-0 shadow-2xs">
                    <LogIn className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100">
                      Join the discussion
                    </h4>
                    <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                      Sign in to share your thoughts, reply to authors, and react to insights.
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    if (onRequireAuth) {
                      onRequireAuth();
                    } else {
                      showToast.info('Please sign in to comment');
                    }
                  }}
                  className="shrink-0 rounded-xl px-4 py-2 font-semibold text-xs sm:text-sm shadow-sm hover:shadow"
                >
                  Sign in to Comment
                </Button>
              </div>
            ) : (
              <CommentInputComposer
                currentUserAvatar={currentUserAvatar}
                currentUserName={currentUserName}
                placeholder="Share your thoughts, insights, or ask a question..."
                onSubmit={handleSubmitComment}
                onUploadMedia={onUploadMedia}
                renderEmojiStickerPicker={renderEmojiStickerPicker}
                resolveMediaUrl={resolveMedia}
              />
            )}
          </div>

          {/* Error State */}
          {error && (
            <Alert variant="danger" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Comments List */}
          <div className="space-y-4 sm:space-y-6">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-primary-600 mx-auto"></div>
                <p className="text-gray-600 dark:text-gray-400 mt-2 text-sm sm:text-base">
                  Loading discussion...
                </p>
              </div>
            ) : comments.length === 0 ? (
              <div className="text-center py-8 bg-gray-50/60 dark:bg-gray-800/40 rounded-2xl border border-dashed border-gray-200 dark:border-gray-800">
                <MessageCircle className="h-10 w-10 sm:h-12 sm:w-12 text-gray-400 dark:text-gray-600 mx-auto mb-3" />
                <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">
                  No comments yet
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm">
                  Be the first to share your thoughts or start the conversation!
                </p>
              </div>
            ) : (
              comments.map(comment => (
                <CommentItem
                  key={comment.id}
                  comment={comment}
                  allCommentsMap={allCommentsMap}
                  currentUserId={currentUserId}
                  currentUserRole={currentUserRole}
                  currentUserAvatar={currentUserAvatar}
                  currentUserName={currentUserName}
                  onRequireAuth={onRequireAuth}
                  onLike={handleLike}
                  onDislike={handleDislike}
                  onReport={handleReport}
                  onReply={handleReply}
                  onToggleReaction={handleToggleReaction}
                  onDelete={handleDelete}
                  onUploadMedia={onUploadMedia}
                  renderEmojiStickerPicker={renderEmojiStickerPicker}
                  resolveMediaUrl={resolveMedia}
                />
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
