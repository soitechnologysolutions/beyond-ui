import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BlogNewsletterCard } from '../src/components/Blog/BlogNewsletterCard';

describe('BlogNewsletterCard Component', () => {
  test('renders card variant with default title, description, and inputs', () => {
    render(<BlogNewsletterCard />);

    expect(screen.getByText('Stay Updated')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /email address/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /subscribe/i })).toBeInTheDocument();
  });

  test('validates email and shows error when empty or invalid', async () => {
    const handleSubscribe = jest.fn();

    render(<BlogNewsletterCard onSubscribe={handleSubscribe} />);

    const form = screen.getByRole('button', { name: /subscribe/i }).closest('form')!;
    fireEvent.submit(form);

    expect(screen.getByText(/please enter your email address/i)).toBeInTheDocument();
    expect(handleSubscribe).not.toHaveBeenCalled();

    const input = screen.getByRole('textbox', { name: /email address/i });
    fireEvent.change(input, { target: { value: 'invalid-email' } });
    fireEvent.submit(form);

    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(handleSubscribe).not.toHaveBeenCalled();
  });

  test('submits valid email, displays success state, and allows resetting', async () => {
    const handleSubscribe = jest.fn().mockResolvedValue({
      success: true,
      message: 'Welcome to the inner circle!',
    });

    render(<BlogNewsletterCard onSubscribe={handleSubscribe} />);

    const input = screen.getByRole('textbox', { name: /email address/i });
    const form = screen.getByRole('button', { name: /subscribe/i }).closest('form')!;

    fireEvent.change(input, { target: { value: 'reader@zenora.app' } });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(handleSubscribe).toHaveBeenCalledWith('reader@zenora.app');
      expect(screen.getByText('Welcome to the inner circle!')).toBeInTheDocument();
    });

    const resetBtn = screen.getByRole('button', { name: /subscribe another email/i });
    fireEvent.click(resetBtn);

    expect(screen.getByRole('textbox', { name: /email address/i })).toBeInTheDocument();
  });

  test('renders inline variant with mobile-first layout', () => {
    render(
      <BlogNewsletterCard
        variant="inline"
        title="Join 10,000+ Practitioners"
        description="Weekly updates on operations, clinical tech, and growth."
      />
    );

    expect(screen.getByText('Join 10,000+ Practitioners')).toBeInTheDocument();
    expect(screen.getByText(/weekly updates on operations/i)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /email address/i })).toBeInTheDocument();
  });

  test('renders banner variant with full-width layout', () => {
    render(
      <BlogNewsletterCard
        variant="banner"
        title="Zenora Insights Journal"
        description="Strategic playbooks for ambitious founders."
      />
    );

    expect(screen.getByText('Zenora Insights Journal')).toBeInTheDocument();
    expect(screen.getByText(/strategic playbooks for ambitious founders/i)).toBeInTheDocument();
    expect(screen.getByText(/zero spam/i)).toBeInTheDocument();
  });
});
