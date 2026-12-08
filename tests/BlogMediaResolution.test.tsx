import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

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
import { AllBlogsView } from '../src/components/Blog/AllBlogsView';
import { BlogCommentSection } from '../src/components/Blog/BlogCommentSection';
import type { BlogPost, BlogComment } from '../src/components/Blog/types';

const mockPostWithRelativeMedia: BlogPost = {
  id: 'post-media-1',
  slug: 'test-media-resolution',
  title: 'Testing Media Resolution in Blog Post',
  excerpt: 'Testing media resolution across all elements.',
  content: 'Article content with images.',
  coverImage: '/uploads/covers/2026/architecture.png',
  publishedAt: new Date().toISOString(),
  readingTime: 4,
  featured: true,
  status: 'published',
  tags: ['Engineering'],
  category: 'Tech',
  seoMeta: {},
  stats: {
    views: 100,
    likes: 10,
    comments: 1,
    shares: 2,
  },
  author: {
    id: 'author-10',
    name: 'Jane Doe',
    avatar: '/uploads/avatars/jane.jpg',
  },
  attachments: [
    {
      id: 'att-1',
      url: '/uploads/attachments/document.pdf',
      originalName: 'System Architecture.pdf',
      category: 'pdf',
      size: 1024 * 50,
    },
    {
      id: 'att-2',
      url: '/uploads/attachments/diagram.png',
      originalName: 'Diagram.png',
      category: 'image',
    },
  ],
};

const mockCommentWithMedia: BlogComment = {
  id: 'comment-1',
  postId: 'post-media-1',
  content: 'Here is an attached diagram',
  createdAt: new Date().toISOString(),
  likes: 2,
  dislikes: 0,
  isModerated: false,
  isReported: false,
  mediaUrl: '/uploads/comments/diagram.png',
  stickerUrl: '/uploads/stickers/celebrate.gif',
  author: {
    id: 'author-comment-1',
    name: 'Alice',
    avatar: '/uploads/avatars/alice.png',
  },
};

describe('Blog Media Resolution across Beyond UI Components', () => {
  const API_HOST = 'https://api.zenora.io';

  test('SingleBlogView resolves cover image, author avatar, and attachments with resolveMediaUrl', () => {
    const customResolver = jest.fn((url?: string) => `${API_HOST}${url}`);

    render(
      <SingleBlogView
        post={mockPostWithRelativeMedia}
        resolveMediaUrl={customResolver}
      />
    );

    // Verify customResolver was called
    expect(customResolver).toHaveBeenCalledWith('/uploads/covers/2026/architecture.png');
    expect(customResolver).toHaveBeenCalledWith('/uploads/avatars/jane.jpg');
    expect(customResolver).toHaveBeenCalledWith('/uploads/attachments/document.pdf');
    expect(customResolver).toHaveBeenCalledWith('/uploads/attachments/diagram.png');

    // Verify cover image src
    const coverImage = screen.getByRole('img', { name: mockPostWithRelativeMedia.title });
    expect(coverImage).toHaveAttribute(
      'src',
      'https://api.zenora.io/uploads/covers/2026/architecture.png'
    );

    // Verify download link for PDF
    const downloadPdfLink = screen.getByRole('link', { name: /download/i });
    expect(downloadPdfLink).toHaveAttribute(
      'href',
      'https://api.zenora.io/uploads/attachments/document.pdf'
    );
  });

  test('AllBlogsView resolves post cover images and author avatars', () => {
    const customResolver = jest.fn((url?: string) => `${API_HOST}${url}`);

    render(
      <AllBlogsView
        posts={[mockPostWithRelativeMedia]}
        resolveMediaUrl={customResolver}
      />
    );

    expect(customResolver).toHaveBeenCalledWith('/uploads/covers/2026/architecture.png');
    expect(customResolver).toHaveBeenCalledWith('/uploads/avatars/jane.jpg');
  });

  test('BlogCommentSection resolves comment author avatar, sticker, and media attachment', () => {
    const customResolver = jest.fn((url?: string) => `${API_HOST}${url}`);

    render(
      <BlogCommentSection
        postId="post-media-1"
        initialComments={[mockCommentWithMedia]}
        currentUserId="user-2"
        resolveMediaUrl={customResolver}
      />
    );

    expect(customResolver).toHaveBeenCalledWith('/uploads/avatars/alice.png');
    expect(customResolver).toHaveBeenCalledWith('/uploads/stickers/celebrate.gif');
    expect(customResolver).toHaveBeenCalledWith('/uploads/comments/diagram.png');

    // Comment attachment image
    const attachmentImg = screen.getByRole('img', { name: 'Comment attachment' });
    expect(attachmentImg).toHaveAttribute(
      'src',
      'https://api.zenora.io/uploads/comments/diagram.png'
    );

    // Comment sticker image
    const stickerImg = screen.getByRole('img', { name: 'Comment Sticker' });
    expect(stickerImg).toHaveAttribute(
      'src',
      'https://api.zenora.io/uploads/stickers/celebrate.gif'
    );
  });
});
