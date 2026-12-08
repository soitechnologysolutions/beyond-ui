import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { SafeImage } from '../src/components/SafeImage';
import { resolveMediaUrl, safeMediaUrl } from '../src/utils/media';

describe('Media Resolution Utilities', () => {
  const originalWindow = { ...window };

  afterEach(() => {
    delete (window as any).__BEYOND_MEDIA_BASE_URL__;
    delete (window as any).__API_BASE_URL__;
  });

  test('resolveMediaUrl preserves fully qualified and data URLs', () => {
    expect(resolveMediaUrl('https://cdn.example.com/photo.jpg')).toBe(
      'https://cdn.example.com/photo.jpg'
    );
    expect(resolveMediaUrl('http://example.com/photo.jpg')).toBe(
      'http://example.com/photo.jpg'
    );
    expect(resolveMediaUrl('data:image/png;base64,abc123')).toBe(
      'data:image/png;base64,abc123'
    );
    expect(resolveMediaUrl('blob:http://localhost/uuid-123')).toBe(
      'blob:http://localhost/uuid-123'
    );
  });

  test('resolveMediaUrl returns empty string for empty, null, or undefined', () => {
    expect(resolveMediaUrl(null)).toBe('');
    expect(resolveMediaUrl(undefined)).toBe('');
    expect(resolveMediaUrl('')).toBe('');
    expect(resolveMediaUrl('   ')).toBe('');
  });

  test('resolveMediaUrl resolves relative paths using customBaseUrl', () => {
    expect(resolveMediaUrl('/uploads/blog/cover.jpg', 'https://api.beyond.com')).toBe(
      'https://api.beyond.com/uploads/blog/cover.jpg'
    );
    expect(resolveMediaUrl('uploads/blog/cover.jpg', 'https://api.beyond.com/api/')).toBe(
      'https://api.beyond.com/uploads/blog/cover.jpg'
    );
  });

  test('resolveMediaUrl falls back to window global variables when customBaseUrl is not passed', () => {
    (window as any).__BEYOND_MEDIA_BASE_URL__ = 'https://media.beyond.com';
    expect(resolveMediaUrl('/uploads/comment.png')).toBe(
      'https://media.beyond.com/uploads/comment.png'
    );

    delete (window as any).__BEYOND_MEDIA_BASE_URL__;
    (window as any).__API_BASE_URL__ = 'https://api.beyond.com/api';
    expect(resolveMediaUrl('/uploads/comment.png')).toBe(
      'https://api.beyond.com/uploads/comment.png'
    );
  });

  test('safeMediaUrl returns fallback when input is empty or invalid', () => {
    expect(safeMediaUrl('', '/placeholder.jpg')).toBe('/placeholder.jpg');
    expect(safeMediaUrl(null, '/placeholder.jpg')).toBe('/placeholder.jpg');
    expect(safeMediaUrl('/uploads/img.jpg', '/placeholder.jpg', 'https://cdn.com')).toBe(
      'https://cdn.com/uploads/img.jpg'
    );
  });
});

describe('SafeImage Component', () => {
  test('renders image with resolved src when relative path is provided', () => {
    render(
      <SafeImage
        src="/uploads/2026/01/sample.jpg"
        alt="Sample Image"
        apiBaseUrl="https://api.beyond.com"
      />
    );

    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', 'https://api.beyond.com/uploads/2026/01/sample.jpg');
    expect(img).toHaveAttribute('alt', 'Sample Image');
  });

  test('renders fallback placeholder without crashing when src is null or empty', () => {
    render(<SafeImage src="" alt="Missing Illustration" />);

    // Should render semantic placeholder with aria-label
    const placeholder = screen.getByLabelText('Missing Illustration');
    expect(placeholder).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: '' })).not.toBeInTheDocument();
  });

  test('renders custom fallback node when provided and src is missing or fails', () => {
    render(
      <SafeImage
        src={null}
        alt="Avatar"
        fallback={<div data-testid="custom-avatar-fallback">AB</div>}
      />
    );

    expect(screen.getByTestId('custom-avatar-fallback')).toHaveTextContent('AB');
  });

  test('switches to fallbackSrc if primary image encounters an error', () => {
    render(
      <SafeImage
        src="https://broken.example.com/broken.jpg"
        fallbackSrc="https://cdn.example.com/backup.jpg"
        alt="Resilient Image"
      />
    );

    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', 'https://broken.example.com/broken.jpg');

    // Trigger error on primary src
    fireEvent.error(img);

    // It should now attempt to load fallbackSrc
    expect(img).toHaveAttribute('src', 'https://cdn.example.com/backup.jpg');
  });

  test('renders placeholder after fallbackSrc fails as well', () => {
    render(
      <SafeImage
        src="https://broken.example.com/broken.jpg"
        fallbackSrc="https://broken.example.com/backup-broken.jpg"
        alt="Final Fallback"
      />
    );

    const img = screen.getByRole('img');
    // Error 1: primary src fails
    fireEvent.error(img);
    // Error 2: fallbackSrc fails
    fireEvent.error(img);

    // Should display placeholder
    expect(screen.getByLabelText('Final Fallback')).toBeInTheDocument();
  });
});
