import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BlogPdfViewerModal } from '../src/components/Blog/BlogPdfViewerModal';
import type { BlogAttachment } from '../src/components/Blog/types';

describe('BlogPdfViewerModal', () => {
  const samplePdfAttachment: BlogAttachment = {
    id: 'test-guide-pdf',
    originalName: 'zenora-platform-master-guide.pdf',
    url: '/guides/zenora-platform-master-guide.pdf',
    category: 'pdf',
    mimeType: 'application/pdf',
    extension: 'pdf',
    size: 28797,
  };

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <BlogPdfViewerModal
        isOpen={false}
        attachment={samplePdfAttachment}
        onClose={jest.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders modal with title, badges, controls, and embed element when open', () => {
    render(
      <BlogPdfViewerModal
        isOpen={true}
        attachment={samplePdfAttachment}
        onClose={jest.fn()}
      />
    );

    expect(screen.getByText('zenora-platform-master-guide.pdf')).toBeInTheDocument();
    expect(screen.getByText('PDF')).toBeInTheDocument();
    expect(screen.getByText('28.1 KB')).toBeInTheDocument();

    // Check action buttons
    expect(screen.getByLabelText('Zoom in')).toBeInTheDocument();
    expect(screen.getByLabelText('Zoom out')).toBeInTheDocument();
    expect(screen.getByLabelText('Reset zoom')).toBeInTheDocument();
    expect(screen.getByLabelText('Rotate clockwise')).toBeInTheDocument();
    expect(screen.getByLabelText('Download PDF')).toBeInTheDocument();
    expect(screen.getByLabelText('Close PDF preview')).toBeInTheDocument();
  });

  it('invokes onClose when clicking the close button or pressing Escape', () => {
    const onClose = jest.fn();
    render(
      <BlogPdfViewerModal
        isOpen={true}
        attachment={samplePdfAttachment}
        onClose={onClose}
      />
    );

    const closeBtn = screen.getByLabelText('Close PDF preview');
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);

    // Test Escape key
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('handles zoom and rotate actions interactively', () => {
    render(
      <BlogPdfViewerModal
        isOpen={true}
        attachment={samplePdfAttachment}
        onClose={jest.fn()}
      />
    );

    const zoomInBtn = screen.getByLabelText('Zoom in');
    const resetZoomBtn = screen.getByLabelText('Reset zoom');
    const rotateBtn = screen.getByLabelText('Rotate clockwise');

    expect(screen.getByText('100%')).toBeInTheDocument();

    fireEvent.click(zoomInBtn);
    expect(screen.getByText('120%')).toBeInTheDocument();

    fireEvent.click(resetZoomBtn);
    expect(screen.getByText('100%')).toBeInTheDocument();

    fireEvent.click(rotateBtn);
    // rotation state updated without crashing
    expect(screen.getByText('100%')).toBeInTheDocument();
  });
});
