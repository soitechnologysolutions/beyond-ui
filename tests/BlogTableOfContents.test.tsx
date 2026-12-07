import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BlogTableOfContents } from '../src/components/Blog/BlogTableOfContents';
import { BlogLayout, useBlogLayout } from '../src/components/Blog/BlogLayout';
import type { TableOfContentsItem } from '../src/components/Blog/types';

const mockTocItems: TableOfContentsItem[] = [
  { id: '1', title: 'Phase 1: Workspace Setup', level: 2, anchor: 'phase-1' },
  { id: '2', title: 'Phase 2: Branding', level: 2, anchor: 'phase-2' },
  { id: '3', title: 'Sub-step: Logo Upload', level: 3, anchor: 'logo-upload' },
  { id: '4', title: 'Deep technical detail', level: 5, anchor: 'deep-detail' },
];

describe('BlogTableOfContents', () => {
  test('renders sidebar table of contents and filtered items by maxHeadingLevel', () => {
    render(
      <BlogTableOfContents
        items={mockTocItems}
        title="Quick Navigation"
        maxHeadingLevel={3}
      />
    );

    expect(screen.getByText('Quick Navigation')).toBeInTheDocument();
    expect(screen.getByText('Phase 1: Workspace Setup')).toBeInTheDocument();
    expect(screen.getByText('Phase 2: Branding')).toBeInTheDocument();
    expect(screen.getByText('Sub-step: Logo Upload')).toBeInTheDocument();
    expect(screen.queryByText('Deep technical detail')).not.toBeInTheDocument();
  });

  test('calls onItemClick when a section is clicked', async () => {
    const user = userEvent.setup();
    const handleItemClick = jest.fn();

    render(
      <BlogTableOfContents
        items={mockTocItems}
        onItemClick={handleItemClick}
      />
    );

    const sectionBtn = screen.getByText('Phase 1: Workspace Setup');
    await user.click(sectionBtn);

    expect(handleItemClick).toHaveBeenCalledTimes(1);
    expect(handleItemClick).toHaveBeenCalledWith(mockTocItems[0]);
  });

  test('mobile variant toggles accordion on click', async () => {
    const user = userEvent.setup();

    render(
      <BlogTableOfContents
        items={mockTocItems}
        variant="mobile"
        defaultOpen={false}
        title="Table of Contents"
      />
    );

    // Initially collapsed, items are not visible
    expect(screen.queryByText('Phase 1: Workspace Setup')).not.toBeInTheDocument();

    // Click expand button
    const expandBtn = screen.getByRole('button', { name: /table of contents/i });
    await user.click(expandBtn);

    // Now items are visible
    expect(screen.getByText('Phase 1: Workspace Setup')).toBeInTheDocument();
  });

  test('BlogLayout provides context with TOC options', () => {
    const TestConsumer = () => {
      const layout = useBlogLayout();
      return (
        <div>
          <span data-testid="toc-pos">{layout?.tocPosition}</span>
          <span data-testid="mobile-toc-pos">{layout?.mobileTocPosition}</span>
          <span data-testid="show-toc">{String(layout?.showTableOfContents)}</span>
        </div>
      );
    };

    render(
      <BlogLayout
        tocPosition="left"
        mobileTocPosition="top"
        showTableOfContents={true}
      >
        <TestConsumer />
      </BlogLayout>
    );

    expect(screen.getByTestId('toc-pos')).toHaveTextContent('left');
    expect(screen.getByTestId('mobile-toc-pos')).toHaveTextContent('top');
    expect(screen.getByTestId('show-toc')).toHaveTextContent('true');
  });
});
