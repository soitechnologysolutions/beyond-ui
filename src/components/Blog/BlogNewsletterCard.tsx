import React, { useState } from 'react';
import { Mail, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '../Button';
import { Card, CardHeader, CardTitle, CardContent } from '../Card';
import { cn } from '../../utils/cn';
import type { BlogNewsletterProps } from './types';

export const BlogNewsletterCard: React.FC<BlogNewsletterProps> = ({
  title = 'Stay Updated',
  description = 'Get the latest insights, strategies, and guides delivered straight to your inbox.',
  placeholder = 'Enter your business email',
  buttonText = 'Subscribe',
  successTitle = 'You are on the list!',
  successMessage = 'Thank you for subscribing! We will keep you updated with our latest stories and publications.',
  onSubscribe,
  loading: controlledLoading,
  variant = 'card',
  className = '',
  compact = false,
}) => {
  const [email, setEmail] = useState('');
  const [internalLoading, setInternalLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [customSuccessMessage, setCustomSuccessMessage] = useState('');

  const isLoading = controlledLoading ?? internalLoading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setStatus('error');
      setErrorMessage('Please enter your email address.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setStatus('error');
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setErrorMessage('');
    setInternalLoading(true);

    try {
      if (onSubscribe) {
        const result = await onSubscribe(cleanEmail);
        if (result && typeof result === 'object') {
          if (result.success) {
            setStatus('success');
            if (result.message) {
              setCustomSuccessMessage(result.message);
            }
          } else {
            setStatus('error');
            setErrorMessage(result.message || 'Failed to subscribe. Please try again.');
          }
        } else {
          setStatus('success');
        }
      } else {
        // Fallback default simulation if no handler provided
        await new Promise(resolve => setTimeout(resolve, 600));
        setStatus('success');
      }
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err?.message || 'Something went wrong. Please try again later.');
    } finally {
      setInternalLoading(false);
    }
  };

  const handleReset = () => {
    setStatus('idle');
    setEmail('');
    setErrorMessage('');
    setCustomSuccessMessage('');
  };

  // Render Banner Variant (used in hero or bottom of blog directory)
  if (variant === 'banner') {
    return (
      <div
        className={cn(
          'relative overflow-hidden rounded-3xl border border-gray-200 dark:border-gray-800 bg-gradient-to-br from-primary-50/70 via-white to-primary-100/30 dark:from-gray-900 dark:via-gray-900/90 dark:to-primary-950/30 p-6 sm:p-10 shadow-xs',
          className
        )}
      >
        {status === 'success' ? (
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <div className="w-12 h-12 rounded-full bg-success-100 dark:bg-success-950/60 flex items-center justify-center shrink-0 text-success-600 dark:text-success-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h4 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                {successTitle}
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {customSuccessMessage || successMessage}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleReset} className="shrink-0 mt-2 sm:mt-0">
              Subscribe another email
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-primary-100 dark:bg-primary-950/70 text-primary-700 dark:text-primary-300 mb-1">
                <Mail className="w-3.5 h-3.5" />
                Newsletter
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
                {title}
              </h3>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 max-w-xl">
                {description}
              </p>
            </div>
            <div className="lg:col-span-5">
              <form onSubmit={handleSubmit} className="space-y-2">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={email}
                    onChange={e => {
                      setEmail(e.target.value);
                      if (status === 'error') setStatus('idle');
                    }}
                    placeholder={placeholder}
                    disabled={isLoading}
                    aria-label="Email address"
                    className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors disabled:opacity-60"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={isLoading}
                    className="shrink-0 rounded-xl px-5 py-2.5"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Subscribing...
                      </span>
                    ) : (
                      buttonText
                    )}
                  </Button>
                </div>
                {status === 'error' && (
                  <p className="flex items-center gap-1.5 text-xs text-danger-600 dark:text-danger-400 mt-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {errorMessage}
                  </p>
                )}
                <p className="text-[11px] text-gray-500 dark:text-gray-400 text-center sm:text-left">
                  Zero spam. Unsubscribe anytime with 1-click.
                </p>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Render Inline Variant (used at bottom of blog post before comments/related posts)
  if (variant === 'inline') {
    return (
      <div
        className={cn(
          'rounded-2xl border border-gray-200 dark:border-gray-800 bg-gradient-to-br from-gray-50/80 via-white to-primary-50/20 dark:from-gray-900 dark:via-gray-900/90 dark:to-primary-950/20 p-6 sm:p-8 my-8 shadow-xs',
          className
        )}
      >
        {status === 'success' ? (
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <div className="w-12 h-12 rounded-full bg-success-100 dark:bg-success-950/60 flex items-center justify-center shrink-0 text-success-600 dark:text-success-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h4 className="text-base sm:text-lg font-bold text-gray-900 dark:text-gray-100">
                {successTitle}
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {customSuccessMessage || successMessage}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleReset} className="shrink-0 mt-2 sm:mt-0">
              Subscribe another email
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0 mt-0.5">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-gray-100">
                  {title}
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                  {description}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  value={email}
                  onChange={e => {
                    setEmail(e.target.value);
                    if (status === 'error') setStatus('idle');
                  }}
                  placeholder={placeholder}
                  disabled={isLoading}
                  aria-label="Email address"
                  className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors disabled:opacity-60"
                />
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isLoading}
                  className="shrink-0 rounded-xl px-5 py-2.5 w-full sm:w-auto"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Subscribing...
                    </span>
                  ) : (
                    buttonText
                  )}
                </Button>
              </div>
              {status === 'error' && (
                <p className="flex items-center gap-1.5 text-xs text-danger-600 dark:text-danger-400 mt-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errorMessage}
                </p>
              )}
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                No spam ever. Unsubscribe anytime in one click.
              </p>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Render Default Card Variant (used in desktop sidebar)
  return (
    <Card
      className={cn(
        'border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-xs',
        className
      )}
    >
      <CardHeader className={compact ? 'p-4 pb-2' : 'p-5 pb-3'}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <CardTitle className="text-base font-semibold text-gray-900 dark:text-gray-100">
            {title}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className={compact ? 'p-4 pt-1 space-y-3' : 'p-5 pt-1 space-y-3'}>
        {status === 'success' ? (
          <div className="py-2 text-center space-y-2">
            <div className="w-10 h-10 mx-auto rounded-full bg-success-100 dark:bg-success-950/60 text-success-600 dark:text-success-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {successTitle}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              {customSuccessMessage || successMessage}
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-primary-600 dark:text-primary-400 hover:underline pt-1 inline-block cursor-pointer"
            >
              Subscribe another email
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
              {description}
            </p>
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <input
                type="email"
                value={email}
                onChange={e => {
                  setEmail(e.target.value);
                  if (status === 'error') setStatus('idle');
                }}
                placeholder={placeholder}
                disabled={isLoading}
                aria-label="Email address"
                className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors disabled:opacity-60"
              />
              <Button
                type="submit"
                variant="primary"
                className="w-full"
                size="sm"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Subscribing...
                  </span>
                ) : (
                  buttonText
                )}
              </Button>
              {status === 'error' && (
                <p className="flex items-center gap-1 text-[11px] text-danger-600 dark:text-danger-400">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errorMessage}
                </p>
              )}
            </form>
          </>
        )}
      </CardContent>
    </Card>
  );
};
