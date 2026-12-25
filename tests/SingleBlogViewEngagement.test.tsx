import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.setTimeout(20000);

jest.mock('react-markdown', () => ({
  __esModule: true,
  default: ({ children }: any) => <div data-testid="markdown-content">{children}</div>,
}));

jest.mock('remark-gfm', () => ({
  __esModule: true,
  default: () => {},
}));

jest.mock('../src/components/CodeHighlight/CodeHighlight', () => ({
  CodeHighlight: ({ code }: any) => <pre>{code}</pre>,
}));

jest.mock('../src/components/Diagram/MermaidDiagram', () => ({
  MermaidDiagram: () => <div>Diagram</div>,
}));

import { SingleBlogView } from '../src/components/Blog/SingleBlogView';
import type { BlogPost } from '../src/components/Blog/types';

const mockPost: BlogPost = {
  id: 'post-100',
  slug: 'beyond-saas-guide',
  title: 'Comprehensive Guide to Zenora SaaS Architecture',
  summary: 'Architectural patterns for scalable multi-tenant platforms.',
  content: '## Introduction\nWelcome to our scalable platform guide.\n## Architecture\nDeep dive.',
  publishedAt: new Date().toISOString(),
  readTime: 5,
  category: 'Engineering',
  tags: ['Architecture', 'SaaS'],
  stats: {
    likes: 15,
    comments: 4,
    shares: 8,
  },
  reactions: [
    { emoji: '❤️', count: 10, users: ['user-1'] },
    { emoji: '🔥', count: 5, users: ['user-2'] },
  ],
  userReaction: '❤️',
  hasLiked: true,
  author: {
    id: 'author-1',
    name: 'Mark Lead Architect',
    role: 'Staff Architect',
  },
};

describe('SingleBlogView Engagement & Reactions', () => {
  it('renders article stats, like status, and reaction pills', () => {
    render(
      <SingleBlogView
        post={mockPost}
        currentUserId="user-1"
        currentUserRole="Admin"
      />
    );

    expect(
      screen.getByRole('heading', {
        name: 'Comprehensive Guide to Zenora SaaS Architecture',
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText('15').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('4').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('8').length).toBeGreaterThanOrEqual(1);

    // Reaction pills
    expect(screen.getByRole('button', { name: /❤️ 10/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /🔥 5/i })).toBeInTheDocument();

    // Liked button state
    expect(screen.getByRole('button', { name: /❤️ Liked/i })).toBeInTheDocument();
  });

  it('calls onTogglePostReaction when clicking a reaction capsule', async () => {
    const user = userEvent.setup();
    const handleTogglePostReaction = jest.fn();

    render(
      <SingleBlogView
        post={mockPost}
        currentUserId="user-1"
        onTogglePostReaction={handleTogglePostReaction}
      />
    );

    const firePill = screen.getByRole('button', { name: /🔥 5/i });
    await user.click(firePill);

    expect(handleTogglePostReaction).toHaveBeenCalledWith('post-100', '🔥');
  });

  it('allows picking a reaction from the emoji popup toolbar', async () => {
    const user = userEvent.setup();
    const handleTogglePostReaction = jest.fn();

    render(
      <SingleBlogView
        post={mockPost}
        currentUserId="user-1"
        onTogglePostReaction={handleTogglePostReaction}
      />
    );

    const emojiTrigger = screen.getByTitle('React with emoji');
    await user.click(emojiTrigger);

    const rocketEmojiBtn = screen.getByTitle('🚀');
    await user.click(rocketEmojiBtn);

    expect(handleTogglePostReaction).toHaveBeenCalledWith('post-100', '🚀');
  });

  it('triggers onSharePost when clicking the Share button in footer', async () => {
    const user = userEvent.setup();
    const handleSharePost = jest.fn();

    render(
      <SingleBlogView
        post={mockPost}
        currentUserId="user-1"
        onSharePost={handleSharePost}
      />
    );

    const shareBtn = screen.getByRole('button', { name: /^Share$/i });
    await user.click(shareBtn);

    expect(handleSharePost).toHaveBeenCalledWith('post-100', 'modal');
  });

  it('triggers onOpenShareStudio when clicking top Share Studio button', async () => {
    const user = userEvent.setup();
    const handleOpenShareStudio = jest.fn();

    render(
      <SingleBlogView
        post={mockPost}
        currentUserId="user-1"
        onOpenShareStudio={handleOpenShareStudio}
      />
    );

    const topShareStudioBtn = screen.getByRole('button', { name: /Launch Share & SEO Studio/i });
    expect(topShareStudioBtn).toBeInTheDocument();
    await user.click(topShareStudioBtn);

    expect(handleOpenShareStudio).toHaveBeenCalledWith(mockPost);
  });

  it('triggers onSharePost with studio platform when clicking top Share Studio button and onOpenShareStudio is not provided', async () => {
    const user = userEvent.setup();
    const handleSharePost = jest.fn();

    render(
      <SingleBlogView
        post={mockPost}
        currentUserId="user-1"
        onSharePost={handleSharePost}
      />
    );

    const topShareStudioBtn = screen.getByRole('button', { name: /Launch Share & SEO Studio/i });
    await user.click(topShareStudioBtn);

    expect(handleSharePost).toHaveBeenCalledWith('post-100', 'studio');
  });

  it('calls onRequireAuth when unauthenticated user attempts to like or react', async () => {
    const user = userEvent.setup();
    const handleRequireAuth = jest.fn();
    const handleTogglePostReaction = jest.fn();

    render(
      <SingleBlogView
        post={mockPost}
        currentUserId={undefined}
        onRequireAuth={handleRequireAuth}
        onTogglePostReaction={handleTogglePostReaction}
      />
    );

    // Click the like button
    const likeBtn = screen.getByRole('button', { name: /❤️ Liked/i });
    await user.click(likeBtn);

    expect(handleRequireAuth).toHaveBeenCalled();
    expect(handleTogglePostReaction).not.toHaveBeenCalled();

    // Click reaction pill
    const firePill = screen.getByRole('button', { name: /🔥 5/i });
    await user.click(firePill);
    expect(handleRequireAuth).toHaveBeenCalledTimes(2);
  });

  it('respects hideTitle and hideBreadcrumbs props for host page embedding', () => {
    const { rerender } = render(
      <SingleBlogView
        post={mockPost}
        hideTitle={true}
        hideBreadcrumbs={true}
      />
    );

    // Title heading should not be rendered
    expect(
      screen.queryByRole('heading', {
        name: 'Comprehensive Guide to Zenora SaaS Architecture',
      })
    ).not.toBeInTheDocument();

    // Breadcrumb / Back button should not be rendered
    expect(screen.queryByText('Back to Articles')).not.toBeInTheDocument();
    expect(screen.queryByText('Journal')).not.toBeInTheDocument();

    // Rerender with custom breadcrumb text
    rerender(
      <SingleBlogView
        post={mockPost}
        hideTitle={false}
        hideBreadcrumbs={false}
        backButtonText="Back to Portfolio"
        breadcrumbRootText="Portfolio"
      />
    );

    expect(
      screen.getByRole('heading', {
        name: 'Comprehensive Guide to Zenora SaaS Architecture',
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Back to Portfolio')).toBeInTheDocument();
    expect(screen.getByText('Portfolio')).toBeInTheDocument();
  });
});
