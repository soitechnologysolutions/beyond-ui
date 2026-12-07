import React, { useState, useRef, useEffect } from 'react';
import {
  MessageCircle,
  ThumbsDown,
  Flag,
  Reply,
  Send,
  Heart,
  SmilePlus,
  Trash2,
  ChevronDown,
  ChevronUp,
  X,
  Paperclip,
} from 'lucide-react';
import { Button } from '../Button';
import { Card, CardHeader, CardTitle, CardContent } from '../Card';
import { Textarea } from '../Textarea';
import { Avatar, AvatarImage, AvatarFallback } from '../Avatar';
import { Badge } from '../Badge';
import { Alert, AlertDescription } from '../Alert';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useComments } from './hooks/useComments';
import { cn } from '../../utils/cn';
import type { BlogComment } from './types';

export const AVAILABLE_BLOG_REACTIONS = ['❤️', '👍', '🔥', '👏', '🎉', '💡', '🚀'];

export interface BlogCommentSectionProps {
  postId: string;
  initialComments?: BlogComment[];
  currentUserId?: string | number;
  currentUserRole?: string;
  onAddComment?: (content: string, parentId?: string, stickerUrl?: string) => Promise<void>;
  onLikeComment?: (commentId: string) => void;
  onDislikeComment?: (commentId: string) => void;
  onReportComment?: (commentId: string) => void;
  onToggleCommentReaction?: (commentId: string, emoji: string) => void;
  onDeleteComment?: (commentId: string) => Promise<void>;
  className?: string;
}

interface CommentItemProps {
  comment: BlogComment;
  currentUserId?: string | number;
  currentUserRole?: string;
  onLike: (commentId: string) => void;
  onDislike: (commentId: string) => void;
  onReport: (commentId: string) => void;
  onReply: (content: string, parentId: string, stickerUrl?: string) => Promise<void> | void;
  onToggleReaction: (commentId: string, emoji: string) => void;
  onDelete?: (commentId: string) => Promise<void> | void;
  level?: number;
}

const CommentItem: React.FC<CommentItemProps> = ({
  comment,
  currentUserId,
  currentUserRole,
  onLike,
  onDislike,
  onReport,
  onReply,
  onToggleReaction,
  onDelete,
  level = 0,
}) => {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReactionsToolbar, setShowReactionsToolbar] = useState(false);
  const [isRepliesExpanded, setIsRepliesExpanded] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { isBelow } = useBreakpoint();

  // Close reaction toolbar on click outside
  useEffect(() => {
    if (!showReactionsToolbar) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setShowReactionsToolbar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showReactionsToolbar]);

  const handleReplySubmit = async () => {
    if (!replyContent.trim()) return;

    setIsSubmitting(true);
    try {
      await onReply(replyContent, comment.id);
      setReplyContent('');
      setShowReplyForm(false);
      setIsRepliesExpanded(true);
    } finally {
      setIsSubmitting(false);
    }
  };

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
          <AvatarImage src={comment.author?.avatar} />
          <AvatarFallback>{(authorName || 'G')[0].toUpperCase()}</AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          {/* Header with author, role badge, timestamp, moderation */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1.5">
            <span className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
              {authorName}
            </span>
            {renderRoleBadge(authorRole)}
            <span className="text-xs text-gray-500 dark:text-gray-400">
              • {formatCommentTime(comment.createdAt)}
            </span>
            {comment.isReported && (
              <Badge variant="warning" className="text-[10px] py-0 px-1.5">
                Reported
              </Badge>
            )}
          </div>

          {/* Comment Content */}
          <div className="text-gray-800 dark:text-gray-200 mb-2 leading-relaxed text-sm sm:text-base break-words">
            {comment.content}
          </div>

          {/* Optional Sticker or Media Attachment */}
          {comment.stickerUrl && (
            <div className="mb-2">
              <img
                src={comment.stickerUrl}
                alt="Comment Sticker"
                className="max-h-24 max-w-24 object-contain rounded-xl drop-shadow-xs"
              />
            </div>
          )}
          {comment.mediaUrl && (
            <div className="mb-2">
              <a
                href={comment.mediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary-600 dark:text-primary-400 font-medium underline"
              >
                <Paperclip className="h-3 w-3" />
                View attachment
              </a>
            </div>
          )}

          {/* Comment Actions & Reaction Bar */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-3 text-xs">
            {/* Quick Love Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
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

            {/* Reaction Picker Button */}
            <div className="relative" ref={toolbarRef}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowReactionsToolbar(!showReactionsToolbar)}
                className="h-7 px-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg"
                title="Add reaction"
              >
                <SmilePlus className="h-3.5 w-3.5" />
              </Button>

              {/* Reaction Toolbar Popup */}
              {showReactionsToolbar && (
                <div className="absolute left-0 bottom-full mb-1 z-30 flex items-center gap-1 p-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-lg animate-in fade-in zoom-in-95">
                  {AVAILABLE_BLOG_REACTIONS.map(emoji => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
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
                </div>
              )}
            </div>

            {/* Reaction Capsules Pills */}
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
                          : String(u?.userId) === String(currentUserId)
                      )
                  );

                return (
                  <button
                    key={r.emoji}
                    type="button"
                    onClick={() => onToggleReaction(comment.id, r.emoji)}
                    className={cn(
                      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border transition-colors',
                      isMine
                        ? 'bg-primary-50 dark:bg-primary-950/50 border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300 font-bold'
                        : 'bg-gray-100 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    )}
                  >
                    <span>{r.emoji}</span>
                    <span>{r.count}</span>
                  </button>
                );
              })}

            {/* Reply Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowReplyForm(!showReplyForm)}
              className="h-7 px-2 text-xs text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg"
            >
              <Reply className="h-3.5 w-3.5 mr-1" />
              <span>Reply</span>
            </Button>

            {/* Dislike Action */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDislike(comment.id)}
              className="h-7 px-1.5 text-xs text-gray-400 hover:text-danger-600 dark:hover:text-danger-400 rounded-lg"
              title="Dislike"
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </Button>

            {/* Report Action */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onReport(comment.id)}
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

          {/* Inline Reply Form */}
          {showReplyForm && (
            <div className="mt-3 p-3 bg-gray-50/80 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                <span className="font-semibold text-primary-600 dark:text-primary-400">
                  Replying to @{authorName}
                </span>
                <button
                  type="button"
                  onClick={() => setShowReplyForm(false)}
                  className="hover:text-gray-900 dark:hover:text-gray-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <Textarea
                placeholder={`Write a thoughtful reply to @${authorName}...`}
                value={replyContent}
                onChange={e => setReplyContent(e.target.value)}
                className="text-xs sm:text-sm bg-white dark:bg-gray-900"
                rows={2}
                autoFocus
              />
              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowReplyForm(false)}
                  className="text-xs h-7 px-3"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleReplySubmit}
                  disabled={!replyContent.trim() || isSubmitting}
                  className="text-xs h-7 px-3 font-semibold"
                  aria-label="Submit reply"
                >
                  <Send className="h-3 w-3 mr-1" />
                  {isSubmitting ? 'Replying...' : 'Reply'}
                </Button>
              </div>
            </div>
          )}

          {/* Collapsible Replies Toggle */}
          {childReplies.length > 0 && (
            <button
              type="button"
              onClick={() => setIsRepliesExpanded(!isRepliesExpanded)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 mt-2 transition-colors"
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
              currentUserId={currentUserId}
              currentUserRole={currentUserRole}
              onLike={onLike}
              onDislike={onDislike}
              onReport={onReport}
              onReply={onReply}
              onToggleReaction={onToggleReaction}
              onDelete={onDelete}
              level={level + 1}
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
  onAddComment,
  onLikeComment,
  onDislikeComment,
  onReportComment,
  onToggleCommentReaction,
  onDeleteComment,
  className = '',
}) => {
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { isBelow } = useBreakpoint();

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

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;

    setIsSubmitting(true);
    try {
      if (onAddComment) {
        await onAddComment(newComment);
      } else {
        await addComment(newComment);
      }
      setNewComment('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReply = async (content: string, parentId: string, stickerUrl?: string) => {
    if (onAddComment) {
      await onAddComment(content, parentId, stickerUrl);
    } else {
      await addComment(content, parentId, stickerUrl);
    }
  };

  const handleLike = (commentId: string) => {
    likeComment(commentId);
    onLikeComment?.(commentId);
  };

  const handleDislike = (commentId: string) => {
    dislikeComment(commentId);
    onDislikeComment?.(commentId);
  };

  const handleReport = (commentId: string) => {
    reportComment(commentId);
    onReportComment?.(commentId);
  };

  const handleToggleReaction = (commentId: string, emoji: string) => {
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
          {/* Main Comment Form */}
          <div className="mb-6 sm:mb-8">
            <div className="flex items-start space-x-3">
              <Avatar size={isBelow('sm') ? 'sm' : 'md'} className="shrink-0 mt-0.5">
                <AvatarFallback>
                  {currentUserId ? 'U' : 'G'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <Textarea
                  placeholder="Share your thoughts, insights, or ask a question..."
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  className="mb-3 text-sm sm:text-base bg-gray-50/50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700"
                  rows={isBelow('sm') ? 3 : 4}
                />
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                    Be constructive and respectful in community discussions.
                  </p>
                  <Button
                    variant="primary"
                    onClick={handleSubmitComment}
                    disabled={!newComment.trim() || isSubmitting}
                    size={isBelow('sm') ? 'sm' : 'md'}
                    className="w-full sm:w-auto font-semibold"
                  >
                    <Send className="h-3.5 w-3.5 mr-2" />
                    {isSubmitting ? 'Posting...' : 'Post Comment'}
                  </Button>
                </div>
              </div>
            </div>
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
                  currentUserId={currentUserId}
                  currentUserRole={currentUserRole}
                  onLike={handleLike}
                  onDislike={handleDislike}
                  onReport={handleReport}
                  onReply={handleReply}
                  onToggleReaction={handleToggleReaction}
                  onDelete={handleDelete}
                />
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
