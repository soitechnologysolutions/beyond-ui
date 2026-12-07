import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BlogCommentSection } from '../src/components/Blog/BlogCommentSection';
import type { BlogComment } from '../src/components/Blog/types';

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
});
