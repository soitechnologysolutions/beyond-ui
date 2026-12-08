import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import {
  extractHashtags,
  formatShareSnippet,
  buildShareGatewayUrl,
  buildSocialShareUrls,
} from '../src/utils/socialShare';
import { SocialShareStudioModal } from '../src/components/Blog/SocialShareStudioModal';

describe('Social Sharing and Crawler Gateway Helpers', () => {
  describe('extractHashtags', () => {
    it('normalizes tags array and prefixes with hashtag', () => {
      const result = extractHashtags(['engineering', '#tech', ' ai ']);
      expect(result).toEqual(['#engineering', '#tech', '#ai']);
    });

    it('handles comma/space delimited string', () => {
      const result = extractHashtags('wellness, #spa, health');
      expect(result).toEqual(['#wellness', '#spa', '#health']);
    });

    it('returns empty array on undefined or null input', () => {
      expect(extractHashtags(undefined)).toEqual([]);
    });
  });

  describe('formatShareSnippet', () => {
    it('formats a rich text snippet with bold title, description, hashtags, and gateway URL', () => {
      const snippet = formatShareSnippet({
        title: 'Mastering Modern Scalable Architecture',
        description: 'A deep dive into high-throughput systems and distributed databases.',
        tags: ['Scalability', 'Cloud'],
        url: 'https://zenora.app/share/blog/mastering-modern-scalable-architecture',
        boldTitle: true,
      });

      expect(snippet).toContain('*Mastering Modern Scalable Architecture*');
      expect(snippet).toContain('A deep dive into high-throughput systems and distributed databases.');
      expect(snippet).toContain('#Scalability #Cloud');
      expect(snippet).toContain('https://zenora.app/share/blog/mastering-modern-scalable-architecture');
    });

    it('formats for whatsapp mode', () => {
      const snippet = formatShareSnippet({
        title: 'Launch Announcement',
        description: 'Exciting news from our team!',
        url: 'https://zenora.app/share/blog/launch',
        mode: 'whatsapp',
      });

      expect(snippet).toContain('*Launch Announcement*');
      expect(snippet).toContain('https://zenora.app/share/blog/launch');
    });
  });

  describe('buildShareGatewayUrl', () => {
    it('constructs crawler gateway URL with frontend origin parameter', () => {
      const url = buildShareGatewayUrl({
        baseUrl: 'https://api.zenora.ke',
        type: 'blog',
        id: 'scaling-systems',
        frontendOrigin: 'https://zenora.ke',
      });

      expect(url).toBe('https://api.zenora.ke/share/blog/scaling-systems?origin=https%3A%2F%2Fzenora.ke');
    });

    it('strips trailing slashes and /api suffix from base URL', () => {
      const url = buildShareGatewayUrl({
        baseUrl: 'https://api.zenora.ke/api/',
        type: 'blog',
        id: 'article-1',
        frontendOrigin: 'https://zenora.ke',
      });

      expect(url).toBe('https://api.zenora.ke/share/blog/article-1?origin=https%3A%2F%2Fzenora.ke');
    });
  });

  describe('buildSocialShareUrls', () => {
    it('builds share URLs for WhatsApp, Twitter, Telegram, Facebook, LinkedIn, Email with full context', () => {
      const urls = buildSocialShareUrls({
        title: 'Breakthrough in AI',
        description: 'New model released today.',
        tags: ['AI', 'Tech'],
        shareUrl: 'https://api.zenora.ke/share/blog/ai-breakthrough',
      });

      expect(urls.whatsapp).toContain('api.whatsapp.com/send?text=');
      expect(decodeURIComponent(urls.whatsapp)).toContain('*Breakthrough in AI*');
      expect(decodeURIComponent(urls.whatsapp)).toContain('https://api.zenora.ke/share/blog/ai-breakthrough');

      expect(urls.twitter).toContain('twitter.com/intent/tweet?text=');
      expect(decodeURIComponent(urls.twitter)).toContain('https://api.zenora.ke/share/blog/ai-breakthrough');

      expect(urls.telegram).toContain('t.me/share/url?url=');
      expect(urls.facebook).toContain('facebook.com/sharer/sharer.php?u=');
      expect(urls.linkedin).toContain('linkedin.com/sharing/share-offsite/?url=');
      expect(urls.email).toContain('mailto:?subject=');
    });
  });
});

describe('SocialShareStudioModal', () => {
  const mockItem = {
    id: 'post-123',
    slug: 'future-of-cloud',
    title: 'The Future of Cloud Computing',
    excerpt: 'Exploring serverless and multi-cloud architectures in 2026.',
    tags: ['Cloud', 'DevOps'],
    coverImage: '/uploads/covers/cloud.png',
  };

  const defaultProps = {
    open: true,
    onOpenChange: jest.fn(),
    item: mockItem,
    type: 'blog',
    tenantName: 'Beyond Enterprise',
    tenantSubdomain: 'beyond',
    apiBaseUrl: 'https://api.beyond.ke',
    frontendOrigin: 'https://beyond.ke',
  };

  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn().mockImplementation(() => Promise.resolve()),
      },
    });
  });

  it('renders only Social Crawler Gateway link in fast link bar', () => {
    render(<SocialShareStudioModal {...defaultProps} />);

    expect(screen.getByText('Social Crawler Gateway')).toBeInTheDocument();
    expect(screen.getByText('WhatsApp & OG Bot Ready')).toBeInTheDocument();

    const expectedGatewayUrl = 'https://api.beyond.ke/share/blog/future-of-cloud?origin=https%3A%2F%2Fbeyond.ke';
    expect(screen.getByText(expectedGatewayUrl)).toBeInTheDocument();

    // Verify there is NO direct page canonical link competing or confusing the crawler
    expect(screen.queryByText('Direct Frontend Link')).not.toBeInTheDocument();
  });

  it('copies full share snippet with title, description, tags and gateway URL on primary copy click', async () => {
    render(<SocialShareStudioModal {...defaultProps} />);

    const copySnippetBtn = screen.getByTitle(
      'Copies title, text description, tags, and gateway link formatted for chat and social feeds'
    );
    await act(async () => {
      fireEvent.click(copySnippetBtn);
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(1);
    const copiedText = (navigator.clipboard.writeText as jest.Mock).mock.calls[0][0];

    expect(copiedText).toContain('The Future of Cloud Computing');
    expect(copiedText).toContain('Exploring serverless and multi-cloud architectures in 2026.');
    expect(copiedText).toContain('#Cloud #DevOps');
    expect(copiedText).toContain('https://api.beyond.ke/share/blog/future-of-cloud?origin=https%3A%2F%2Fbeyond.ke');
  });

  it('copies URL only when clicking the secondary link copy button', async () => {
    render(<SocialShareStudioModal {...defaultProps} />);

    const copyUrlBtn = screen.getByTitle('Copies only the crawler gateway URL');
    await act(async () => {
      fireEvent.click(copyUrlBtn);
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(1);
    const copiedText = (navigator.clipboard.writeText as jest.Mock).mock.calls[0][0];
    expect(copiedText).toBe('https://api.beyond.ke/share/blog/future-of-cloud?origin=https%3A%2F%2Fbeyond.ke');
  });

  it('switches to One-Click Share tab and displays all social channels and rich snippet preview box', async () => {
    render(<SocialShareStudioModal {...defaultProps} />);

    const shareTab = screen.getByRole('tab', { name: /One-Click Share/i });
    await act(async () => {
      fireEvent.click(shareTab);
    });

    expect(screen.getByText('Full Share Snippet Preview')).toBeInTheDocument();
    expect(screen.getByText('Exact text copied to clipboard')).toBeInTheDocument();

    // Check share channels
    expect(screen.getByText('WhatsApp')).toBeInTheDocument();
    expect(screen.getByText('X / Twitter')).toBeInTheDocument();
    expect(screen.getByText('LinkedIn')).toBeInTheDocument();
    expect(screen.getByText('Facebook')).toBeInTheDocument();
    expect(screen.getByText('Telegram')).toBeInTheDocument();
    expect(screen.getByText('Email')).toBeInTheDocument();
  });

  it('resolves relative /uploads/ cover photo paths to full API URL for preview cards', async () => {
    const uploadedItem = {
      ...mockItem,
      coverImage: '/uploads/blog/summer-retreat-cover.jpg',
      imageUrl: undefined,
      seoMeta: undefined,
    };

    render(
      <SocialShareStudioModal
        {...defaultProps}
        item={uploadedItem}
        apiBaseUrl="https://api.zenora.ke"
      />
    );

    // Find the preview card image
    const previewImages = screen.getAllByRole('img');
    const hasResolvedImage = previewImages.some(img =>
      img.getAttribute('src')?.startsWith('https://api.zenora.ke/uploads/blog/summer-retreat-cover.jpg')
    );
    expect(hasResolvedImage).toBe(true);
  });

  it('handles transitioning item from null to an item without violating Rules of Hooks', () => {
    const { rerender } = render(
      <SocialShareStudioModal
        {...defaultProps}
        item={null}
      />
    );
    expect(screen.queryByText('Social Share & SEO Studio')).not.toBeInTheDocument();

    rerender(
      <SocialShareStudioModal
        {...defaultProps}
        item={mockItem}
      />
    );
    expect(screen.getByText('Social Share & SEO Studio')).toBeInTheDocument();
  });
});
