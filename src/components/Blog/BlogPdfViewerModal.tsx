import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  Download,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  RotateCw,
  FileText,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { Button } from '../Button';
import { Badge } from '../Badge';
import { cn } from '../../utils/cn';
import type { BlogAttachment } from './types';

export interface BlogPdfViewerModalProps {
  isOpen: boolean;
  attachment: BlogAttachment | null;
  onClose: () => void;
  title?: string;
  className?: string;
  resolveMediaUrl?: (url?: string) => string;
}

export const BlogPdfViewerModal: React.FC<BlogPdfViewerModalProps> = ({
  isOpen,
  attachment,
  onClose,
  title,
  className,
  resolveMediaUrl,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<number | boolean>(false);

  // Reset state whenever a new attachment is opened
  useEffect(() => {
    if (isOpen) {
      setZoom(1);
      setRotation(0);
      // Lock body scroll
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen, attachment?.url]);

  // Handle Escape key to close
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleKeyDown]);

  if (!isOpen || !attachment) return null;

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.2, 2.5));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.2, 0.5));
  const handleResetZoom = () => {
    setZoom(1);
    setRotation(0);
  };
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);
  const toggleFullscreen = () => setIsFullscreen(prev => !prev);

  const displayTitle = title || attachment.originalName || 'Document Preview';
  const rawPdfUrl = attachment.url;
  const pdfUrl = resolveMediaUrl ? resolveMediaUrl(rawPdfUrl) : rawPdfUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-viewer-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 md:p-6 bg-black/75 backdrop-blur-sm transition-all animate-in fade-in duration-200"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'relative flex flex-col bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xl transition-all overflow-hidden',
          isFullscreen
            ? 'w-screen h-screen rounded-none'
            : 'w-full h-full sm:max-w-5xl sm:h-[92vh] sm:rounded-2xl',
          className
        )}
      >
        {/* Modal Header */}
        <header className="flex items-center justify-between px-3 sm:px-6 py-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50/90 dark:bg-gray-900/90 backdrop-blur shrink-0 gap-2">
          {/* File Info */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="h-8 w-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200/50 dark:border-rose-900/40">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="pdf-viewer-modal-title"
                className="text-xs sm:text-sm font-bold text-gray-900 dark:text-gray-100 truncate"
              >
                {displayTitle}
              </h2>
              <div className="flex items-center gap-2 text-[10px] sm:text-xs text-gray-500 dark:text-gray-400">
                <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-bold uppercase text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800">
                  PDF
                </Badge>
                {attachment.size ? (
                  <span>{(attachment.size / 1024).toFixed(1)} KB</span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* Zoom Controls (hidden on very small screens) */}
            <div className="hidden sm:flex items-center gap-1 bg-white dark:bg-gray-800 rounded-lg p-0.5 border border-gray-200 dark:border-gray-700">
              <button
                type="button"
                onClick={handleZoomOut}
                aria-label="Zoom out"
                title="Zoom out"
                className="p-1.5 rounded text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                aria-label="Reset zoom"
                title="Reset zoom"
                className="px-2 py-1 text-[11px] font-semibold text-gray-700 dark:text-gray-200 hover:text-primary-600 dark:hover:text-primary-400 transition"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                aria-label="Zoom in"
                title="Zoom in"
                className="p-1.5 rounded text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>

            {/* Rotate */}
            <button
              type="button"
              onClick={handleRotate}
              aria-label="Rotate clockwise"
              title="Rotate clockwise"
              className="p-1.5 sm:p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            >
              <RotateCw className="h-4 w-4" />
            </button>

            {/* Fullscreen Toggle (desktop only) */}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="hidden md:inline-flex p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            {/* Open in New Tab */}
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open PDF in new browser tab"
              title="Open in new tab"
              className="p-1.5 sm:p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            >
              <ExternalLink className="h-4 w-4" />
            </a>

            {/* Direct Download Button */}
            <a
              href={pdfUrl}
              download={attachment.originalName || 'document.pdf'}
              aria-label="Download PDF"
              title="Download PDF"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Download</span>
            </a>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF preview"
              className="p-1.5 sm:p-2 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Modal Viewer Body */}
        <main className="relative flex-1 bg-gray-100 dark:bg-gray-950 overflow-auto flex items-center justify-center p-1 sm:p-4">
          <div
            className="w-full h-full flex items-center justify-center transition-transform duration-200"
            style={{
              transform: `scale(${zoom}) rotate(${rotation}deg)`,
              transformOrigin: 'center center',
            }}
          >
            <object
              data={`${pdfUrl}#toolbar=1&navpanes=0`}
              type="application/pdf"
              className="w-full h-full rounded-lg shadow-inner bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
              aria-label={`PDF document: ${displayTitle}`}
            >
              {/* Fallback iframe & message for browsers that do not render PDF in <object> */}
              <iframe
                src={`${pdfUrl}#toolbar=1`}
                title={displayTitle}
                className="w-full h-full rounded-lg bg-white"
              >
                <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
                  <div className="h-16 w-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                    <FileText className="h-8 w-8" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-gray-100 mb-1">
                      Unable to embed PDF directly
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md">
                      Your browser does not support inline PDF previews. You can download the file or open it in a new window.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <a
                      href={pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
                    >
                      Open in New Tab
                    </a>
                    <a
                      href={pdfUrl}
                      download={attachment.originalName}
                      className="px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 transition"
                    >
                      Download PDF
                    </a>
                  </div>
                </div>
              </iframe>
            </object>
          </div>
        </main>
      </div>
    </div>
  );
};
