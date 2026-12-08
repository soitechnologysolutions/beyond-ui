import React from 'react';
import { render, screen } from '@testing-library/react';
import {
  StorageGatewayBadge,
  formatStorageProviderLabel,
} from '../src/components/QrCode';

describe('StorageGatewayBadge Component', () => {
  test('formats provider labels correctly', () => {
    expect(typeof formatStorageProviderLabel).toBe('function');
    expect(formatStorageProviderLabel('gcp')).toBe('Google Cloud Storage');
    expect(formatStorageProviderLabel('google')).toBe('Google Cloud Storage');
    expect(formatStorageProviderLabel('gcs')).toBe('Google Cloud Storage');
    expect(formatStorageProviderLabel('s3')).toBe('AWS S3 Bucket');
    expect(formatStorageProviderLabel('aws')).toBe('AWS S3 Bucket');
    expect(formatStorageProviderLabel('cloudinary')).toBe('Cloudinary CDN');
    expect(formatStorageProviderLabel('local')).toBe('Local Storage Gateway');
    expect(formatStorageProviderLabel(undefined)).toBe('Local Storage Gateway');
  });

  test('renders StorageGatewayBadge with GCP provider', () => {
    render(<StorageGatewayBadge provider="gcp" size="sm" />);
    expect(screen.getByText('Google Cloud Storage')).toBeInTheDocument();
  });

  test('renders StorageGatewayBadge with S3 provider', () => {
    render(<StorageGatewayBadge provider="s3" size="md" />);
    expect(screen.getByText('AWS S3 Bucket')).toBeInTheDocument();
  });

  test('renders StorageGatewayBadge with Cloudinary provider', () => {
    render(<StorageGatewayBadge provider="cloudinary" size="lg" />);
    expect(screen.getByText('Cloudinary CDN')).toBeInTheDocument();
  });

  test('renders with custom label override', () => {
    render(<StorageGatewayBadge provider="local" label="Custom Dedicated Storage" />);
    expect(screen.getByText('Custom Dedicated Storage')).toBeInTheDocument();
  });

  test('supports hiding icon via showIcon=false', () => {
    const { container } = render(<StorageGatewayBadge provider="local" showIcon={false} />);
    expect(screen.getByText('Local Storage Gateway')).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeNull();
  });
});
