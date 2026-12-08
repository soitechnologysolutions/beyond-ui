import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  StorageGatewayBadge,
  QrCodeDisplay,
  formatStorageProviderLabel,
} from '../src/components/QrCode';

describe('QrCode Components', () => {
  describe('StorageGatewayBadge', () => {
    test('formats provider labels correctly', () => {
      expect(formatStorageProviderLabel('local')).toBe('Local Storage Gateway');
      expect(formatStorageProviderLabel('gcp')).toBe('Google Cloud Storage');
      expect(formatStorageProviderLabel('s3')).toBe('AWS S3 Bucket');
      expect(formatStorageProviderLabel('cloudinary')).toBe('Cloudinary CDN');
      expect(formatStorageProviderLabel(undefined)).toBe('Local Storage Gateway');
    });

    test('renders with Google Cloud Storage provider', () => {
      render(<StorageGatewayBadge provider="gcp" />);
      expect(screen.getByText('Google Cloud Storage')).toBeInTheDocument();
    });

    test('renders with AWS S3 provider', () => {
      render(<StorageGatewayBadge provider="s3" />);
      expect(screen.getByText('AWS S3 Bucket')).toBeInTheDocument();
    });

    test('renders with Local Storage provider by default', () => {
      render(<StorageGatewayBadge />);
      expect(screen.getByText('Local Storage Gateway')).toBeInTheDocument();
    });
  });

  describe('QrCodeDisplay', () => {
    const mockProps = {
      id: 'qr-123',
      title: 'Reception Desk Check-In',
      description: 'Quick check-in menu for spa guests',
      shortCode: 'rec-desk-99',
      targetUrl: 'https://zenora.test/reception/menu',
      redirectUrl: 'https://cloud.beyondsoftwares.com/q/rec-desk-99',
      imageUrl: 'https://storage.googleapis.com/test-bucket/qr-codes/qr-rec-desk-99.png',
      dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      type: 'dynamic' as const,
      status: 'active',
      scansCount: 42,
      storageProvider: 'gcp',
      storageKey: 'qr-codes/qr-rec-desk-99.png',
    };

    test('renders titles, destination targetUrl, and dynamic tracking redirect', () => {
      render(<QrCodeDisplay {...mockProps} />);

      expect(screen.getByText('Reception Desk Check-In')).toBeInTheDocument();
      expect(screen.getByText('Quick check-in menu for spa guests')).toBeInTheDocument();
      expect(screen.getByText('https://zenora.test/reception/menu')).toBeInTheDocument();
      expect(screen.getByText('https://cloud.beyondsoftwares.com/q/rec-desk-99')).toBeInTheDocument();
      expect(screen.getByText('42 scans')).toBeInTheDocument();
      expect(screen.getByText('Google Cloud Storage')).toBeInTheDocument();
    });

    test('renders QR image with cloud storage imageUrl', () => {
      render(<QrCodeDisplay {...mockProps} />);
      const img = screen.getByRole('img', { name: 'Reception Desk Check-In' });
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('src', mockProps.imageUrl);
    });

    test('falls back to dataUrl when image encounters an error', () => {
      render(<QrCodeDisplay {...mockProps} />);
      const img = screen.getByRole('img', { name: 'Reception Desk Check-In' });

      fireEvent.error(img);
      expect(img).toHaveAttribute('src', mockProps.dataUrl);
    });

    test('handles download and regenerate actions', () => {
      const onDownload = jest.fn();
      const onRegenerate = jest.fn();

      render(
        <QrCodeDisplay
          {...mockProps}
          onDownload={onDownload}
          onRegenerate={onRegenerate}
        />
      );

      const downloadPngBtn = screen.getByRole('button', { name: /download png/i });
      fireEvent.click(downloadPngBtn);
      expect(onDownload).toHaveBeenCalledWith('png');

      const downloadSvgBtn = screen.getByRole('button', { name: /download svg/i });
      fireEvent.click(downloadSvgBtn);
      expect(onDownload).toHaveBeenCalledWith('svg');

      const refreshBtn = screen.getByRole('button', { name: /refresh asset/i });
      fireEvent.click(refreshBtn);
      expect(onRegenerate).toHaveBeenCalledTimes(1);
    });

    test('handles copy target and redirect URLs', () => {
      const onCopy = jest.fn();
      // Mock clipboard
      Object.assign(navigator, {
        clipboard: {
          writeText: jest.fn().mockImplementation(() => Promise.resolve()),
        },
      });

      render(<QrCodeDisplay {...mockProps} onCopy={onCopy} />);

      const copyTargetBtn = screen.getByRole('button', { name: /copy target/i });
      fireEvent.click(copyTargetBtn);
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(mockProps.targetUrl);
      expect(onCopy).toHaveBeenCalledWith(mockProps.targetUrl, 'target');

      const copyRedirectBtn = screen.getByRole('button', { name: /copy link/i });
      fireEvent.click(copyRedirectBtn);
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(mockProps.redirectUrl);
      expect(onCopy).toHaveBeenCalledWith(mockProps.redirectUrl, 'redirect');
    });
  });
});
