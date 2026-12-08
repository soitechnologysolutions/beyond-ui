import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BlogCommentSection } from '../src/components/Blog/BlogCommentSection';
import type { BlogComment } from '../src/components/Blog/types';

jest.setTimeout(20000);

const mockComments: BlogComment[] = [
  {
    id: 'c1',
    postId: 'post-1',
    userId: 'user-100',
    content: 'Great insight on multi-tenant onboarding!',
    createdAt: new Date().toISOString(),
    likes: 3,
    userReaction: '❤️',
    reactions: [
      { emoji: '❤️', count: 2, users: ['user-100'] },
      { emoji: '🔥', count: 1, users: ['user-200'] },
    ],
    author: {
      name: 'Alice Johnson',
      role: 'Staff Specialist',
      avatar: 'https://avatar.example.com/alice.jpg',
    },
    replies: [
      {
        id: 'c2',
        postId: 'post-1',
        parentId: 'c1',
        userId: 'user-101',
        content: 'Totally agree, the isolation model was crucial.',
        createdAt: new Date().toISOString(),
        likes: 1,
        author: {
          name: 'Bob Smith',
          role: 'Platform Admin',
        },
      },
    ],
  },
];

describe('BlogCommentSection Component', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('renders top-level comments and replies count', () => {
    render(
      <BlogCommentSection
        postId="post-1"
        initialComments={mockComments}
        currentUserId="user-100"
      />
    );

    expect(screen.getByText(/Comments & Discussion/i)).toBeInTheDocument();
    expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    expect(screen.getByText('Specialist')).toBeInTheDocument();
    expect(
      screen.getByText('Great insight on multi-tenant onboarding!')
    ).toBeInTheDocument();
  });

  it('renders nested replies and toggles visibility', async () => {
    const user = userEvent.setup();
    render(
      <BlogCommentSection
        postId="post-1"
        initialComments={mockComments}
        currentUserId="user-100"
      />
    );

    // Reply is visible initially
    expect(screen.getByText('Bob Smith')).toBeInTheDocument();
    expect(
      screen.getByText('Totally agree, the isolation model was crucial.')
    ).toBeInTheDocument();

    // Toggle hide replies
    const hideBtn = screen.getByText(/Hide 1 reply/i);
    await user.click(hideBtn);

    expect(
      screen.queryByText('Totally agree, the isolation model was crucial.')
    ).not.toBeInTheDocument();

    // Toggle view replies
    const viewBtn = screen.getByText(/View 1 reply/i);
    await user.click(viewBtn);

    expect(
      screen.getByText('Totally agree, the isolation model was crucial.')
    ).toBeInTheDocument();
  });

  it('renders reaction pills with active styling and allows toggling', async () => {
    const user = userEvent.setup();
    const handleToggleCommentReaction = jest.fn();

    render(
      <BlogCommentSection
        postId="post-1"
        initialComments={mockComments}
        currentUserId="user-100"
        onToggleCommentReaction={handleToggleCommentReaction}
      />
    );

    // Reaction pills should be present
    const heartPill = screen.getByRole('button', { name: /❤️ 2/i });
    expect(heartPill).toBeInTheDocument();

    await user.click(heartPill);
    expect(handleToggleCommentReaction).toHaveBeenCalledWith('c1', '❤️');
  });

  it('allows opening reaction toolbar and selecting an emoji', async () => {
    const user = userEvent.setup();
    const handleToggleCommentReaction = jest.fn();

    render(
      <BlogCommentSection
        postId="post-1"
        initialComments={mockComments}
        currentUserId="user-100"
        onToggleCommentReaction={handleToggleCommentReaction}
      />
    );

    const reactTrigger = screen.getAllByTitle('Add reaction')[0];
    await user.click(reactTrigger);

    // Click 🚀 in reaction picker
    const rocketBtn = screen.getByTitle('🚀');
    await user.click(rocketBtn);

    expect(handleToggleCommentReaction).toHaveBeenCalledWith('c1', '🚀');
  });

  it('opens inline reply composer and posts reply to comment', async () => {
    const user = userEvent.setup();
    const handleAddComment = jest.fn().mockResolvedValue(undefined);

    render(
      <BlogCommentSection
        postId="post-1"
        initialComments={mockComments}
        currentUserId="user-100"
        onAddComment={handleAddComment}
      />
    );

    const replyButtons = screen.getAllByRole('button', { name: /^reply$/i });
    await user.click(replyButtons[0]);

    expect(screen.getByText(/Replying to @Alice Johnson/i)).toBeInTheDocument();

    const replyInput = screen.getByPlaceholderText(
      /Write a thoughtful reply to @Alice Johnson/i
    );
    await user.type(replyInput, 'Thanks for sharing!');

    const sendReplyBtn = screen.getByRole('button', { name: /submit reply/i });
    await user.click(sendReplyBtn);

    expect(handleAddComment).toHaveBeenCalledWith(
      'Thanks for sharing!',
      'c1',
      undefined
    );
  });

  it('shows delete button for comment author and calls onDeleteComment', async () => {
    const user = userEvent.setup();
    const handleDeleteComment = jest.fn().mockResolvedValue(undefined);
    jest.spyOn(window, 'confirm').mockReturnValue(true);

    render(
      <BlogCommentSection
        postId="post-1"
        initialComments={mockComments}
        currentUserId="user-100"
        onDeleteComment={handleDeleteComment}
      />
    );

    const deleteBtn = screen.getByTitle('Delete comment');
    expect(deleteBtn).toBeInTheDocument();

    await user.click(deleteBtn);
    expect(handleDeleteComment).toHaveBeenCalledWith('c1');
  });

  it('allows picking a sticker from built-in picker and submits comment with stickerUrl', async () => {
    const user = userEvent.setup();
    const handleAddComment = jest.fn().mockResolvedValue(undefined);

    render(
      <BlogCommentSection
        postId="post-1"
        initialComments={[]}
        currentUserId="user-100"
        onAddComment={handleAddComment}
      />
    );

    // Open emoji/sticker picker
    const pickerTrigger = screen.getByTitle('Insert emoji or sticker');
    await user.click(pickerTrigger);

    // Switch to Stickers tab
    const stickersTabBtn = screen.getByRole('button', { name: /^stickers$/i });
    await user.click(stickersTabBtn);

    // Select Sparkles sticker
    const sparklesSticker = screen.getByRole('button', { name: /sparkles/i });
    await user.click(sparklesSticker);

    // Sticker preview chip should be displayed
    expect(screen.getByText('Sparkles')).toBeInTheDocument();

    // Type comment text
    const textarea = screen.getByPlaceholderText(/Share your thoughts/i);
    await user.type(textarea, 'Amazing article!');

    // Submit comment
    const submitBtn = screen.getByRole('button', { name: /post comment/i });
    await user.click(submitBtn);

    expect(handleAddComment).toHaveBeenCalledWith(
      'Amazing article!',
      undefined,
      expect.stringContaining('images.unsplash.com')
    );
  });

  it('handles media upload and allows removing attached media', async () => {
    const user = userEvent.setup();
    const handleUploadMedia = jest.fn().mockResolvedValue('https://storage.example.com/blog-comments/chart.png');
    const handleAddComment = jest.fn().mockResolvedValue(undefined);

    render(
      <BlogCommentSection
        postId="post-1"
        initialComments={[]}
        currentUserId="user-100"
        onUploadMedia={handleUploadMedia}
        onAddComment={handleAddComment}
      />
    );

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeInTheDocument();

    const file = new File(['dummy content'], 'chart.png', { type: 'image/png' });
    await user.upload(fileInput, file);

    expect(handleUploadMedia).toHaveBeenCalledWith(file);

    // Attached file preview should appear
    expect(await screen.findByText('chart.png')).toBeInTheDocument();

    // Remove attached media
    const removeMediaBtn = screen.getByTitle('Remove attachment');
    await user.click(removeMediaBtn);

    expect(screen.queryByText('chart.png')).not.toBeInTheDocument();
  });

  it('renders sticker reactions as image thumbnails in reaction capsules', () => {
    const commentWithStickerReaction: BlogComment = {
      id: 'c-sticker',
      postId: 'post-1',
      userId: 'user-300',
      content: 'Loving the vibe here!',
      createdAt: new Date().toISOString(),
      userReaction: 'sticker:https://cdn.example.com/zen-bloom.png',
      reactions: [
        {
          emoji: 'sticker:https://cdn.example.com/zen-bloom.png',
          count: 4,
          users: ['user-100', 'user-200'],
        },
      ],
      author: {
        name: 'Clara Oswald',
        role: 'Wellness Director',
      },
    };

    render(
      <BlogCommentSection
        postId="post-1"
        initialComments={[commentWithStickerReaction]}
        currentUserId="user-100"
      />
    );

    const stickerImg = screen.getByRole('img', { name: /reaction/i });
    expect(stickerImg).toBeInTheDocument();
    expect(stickerImg).toHaveAttribute(
      'src',
      'https://cdn.example.com/zen-bloom.png'
    );
    expect(screen.getByText('4')).toBeInTheDocument();
  });

  it('displays sign-in prompt when unauthenticated and calls onRequireAuth when clicked', async () => {
    const user = userEvent.setup();
    const handleRequireAuth = jest.fn();

    render(
      <BlogCommentSection
        postId="post-1"
        initialComments={mockComments}
        currentUserId={undefined}
        onRequireAuth={handleRequireAuth}
      />
    );

    expect(screen.getByText(/Join the discussion/i)).toBeInTheDocument();
    const signInBtn = screen.getByRole('button', { name: /Sign in to Comment/i });
    await user.click(signInBtn);

    expect(handleRequireAuth).toHaveBeenCalled();
  });

  it('calls onRequireAuth when unauthenticated user attempts to interact with existing comments', async () => {
    const user = userEvent.setup();
    const handleRequireAuth = jest.fn();
    const handleLikeComment = jest.fn();

    render(
      <BlogCommentSection
        postId="post-1"
        initialComments={mockComments}
        currentUserId={undefined}
        onRequireAuth={handleRequireAuth}
        onLikeComment={handleLikeComment}
      />
    );

    // Attempt to like a comment (the love button with count 3)
    const loveBtn = screen.getByRole('button', { name: /3/i });
    await user.click(loveBtn);

    expect(handleRequireAuth).toHaveBeenCalled();
    expect(handleLikeComment).not.toHaveBeenCalled();

    // Attempt to reply
    const replyBtn = screen.getAllByRole('button', { name: /^Reply$/i })[0];
    await user.click(replyBtn);
    expect(handleRequireAuth).toHaveBeenCalledTimes(2);
  });
});
