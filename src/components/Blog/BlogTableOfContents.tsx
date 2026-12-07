import React, { useState } from 'react';
import { Hash, ChevronDown, ListTree, BookOpen } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../Card';
import { Badge } from '../Badge';
import { cn } from '../../utils/cn';
import type { TableOfContentsItem } from './types';

export interface BlogTableOfContentsProps {
  items: TableOfContentsItem[];
  activeSection?: string;
  onItemClick?: (item: TableOfContentsItem) => void;
  variant?: 'sidebar' | 'mobile' | 'inline' | 'sticky';
  title?: string;
  defaultOpen?: boolean;
  collapsible?: boolean;
  className?: string;
  maxHeadingLevel?: number;
  showSectionCount?: boolean;
}

export const BlogTableOfContents: React.FC<BlogTableOfContentsProps> = ({
  items = [],
  activeSection = '',
  onItemClick,
  variant = 'sidebar',
  title = 'Table of Contents',
  defaultOpen = false,
  collapsible = true,
  className = '',
  maxHeadingLevel = 4,
  showSectionCount = true,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const filteredItems = items.filter(
    item => typeof item.level !== 'number' || item.level <= maxHeadingLevel
  );

  const activeItem = filteredItems.find(item => item.anchor === activeSection);

  const handleSelect = (item: TableOfContentsItem) => {
    if (onItemClick) {
      onItemClick(item);
    } else {
      const element = document.getElementById(item.anchor);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    // On mobile view, collapse after tap to let reader view the target section
    if (variant === 'mobile' || variant === 'sticky') {
      setIsOpen(false);
    }
  };

  if (filteredItems.length === 0) {
    return null;
  }

  // 1. MOBILE ACCORDION / EXPANDABLE CARD VARIANT (Placed before article content on mobile)
  if (variant === 'mobile') {
    return (
      <div
        className={cn(
          'w-full rounded-xl border border-gray-200 dark:border-gray-800 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xs shadow-xs overflow-hidden transition-all duration-200',
          className
        )}
      >
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className="w-full flex items-center justify-between p-3.5 sm:p-4 text-left hover:bg-gray-50/80 dark:hover:bg-gray-800/50 transition-colors cursor-pointer group"
        >
          <div className="flex items-center space-x-2.5 min-w-0 pr-2">
            <div className="w-7 h-7 rounded-lg bg-primary-50 dark:bg-primary-950/80 border border-primary-200/60 dark:border-primary-800/60 flex items-center justify-center shrink-0">
              <ListTree className="h-4 w-4 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                  {title}
                </span>
                {showSectionCount && (
                  <Badge
                    variant="outline"
                    className="text-[10px] sm:text-xs px-1.5 py-0 border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 shrink-0 font-medium"
                  >
                    {filteredItems.length} {filteredItems.length === 1 ? 'part' : 'parts'}
                  </Badge>
                )}
              </div>
              {activeItem && !isOpen && (
                <p className="text-xs text-primary-600 dark:text-primary-400 truncate mt-0.5 font-medium">
                  {activeItem.title}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-1.5 shrink-0">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 hidden xs:inline">
              {isOpen ? 'Collapse' : 'Expand'}
            </span>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-gray-500 dark:text-gray-400 transition-transform duration-200 group-hover:text-primary-600 dark:group-hover:text-primary-400',
                isOpen && 'transform rotate-180'
              )}
            />
          </div>
        </button>

        {isOpen && (
          <div className="border-t border-gray-100 dark:border-gray-800/80 px-3.5 py-3 sm:px-4 sm:py-3.5 bg-gray-50/50 dark:bg-gray-950/40 max-h-80 overflow-y-auto">
            <nav className="space-y-1">
              {filteredItems.map(item => {
                const isActive = activeSection === item.anchor;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className={cn(
                      'block w-full text-left px-3 py-2 text-xs sm:text-sm rounded-lg transition-all duration-150 cursor-pointer',
                      isActive
                        ? 'bg-primary-50 dark:bg-primary-950/70 text-primary-700 dark:text-primary-300 border-l-2 border-primary-600 font-semibold shadow-2xs'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100/70 dark:hover:bg-gray-800/50',
                      item.level === 1 && 'font-medium',
                      item.level === 2 && 'ml-3 text-[11px] sm:text-xs',
                      item.level === 3 && 'ml-6 text-[11px] sm:text-xs',
                      item.level >= 4 && 'ml-9 text-[11px] sm:text-xs'
                    )}
                  >
                    <span className="line-clamp-2">{item.title}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </div>
    );
  }

  // 2. STICKY MOBILE TOP BAR VARIANT
  if (variant === 'sticky') {
    return (
      <div
        className={cn(
          'w-full sticky top-14 sm:top-16 z-30 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 px-4 py-2 shadow-2xs',
          className
        )}
      >
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className="w-full flex items-center justify-between text-left text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200 py-1"
        >
          <div className="flex items-center space-x-2 truncate">
            <BookOpen className="h-4 w-4 text-primary-600 dark:text-primary-400 shrink-0" />
            <span className="font-semibold text-gray-900 dark:text-white shrink-0">
              {title}:
            </span>
            <span className="truncate text-gray-600 dark:text-gray-400">
              {activeItem?.title || 'Jump to section...'}
            </span>
          </div>
          <ChevronDown
            className={cn(
              'h-4 w-4 text-gray-500 transition-transform duration-200 shrink-0 ml-2',
              isOpen && 'transform rotate-180'
            )}
          />
        </button>

        {isOpen && (
          <div className="mt-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xl p-3 max-h-72 overflow-y-auto">
            <nav className="space-y-1">
              {filteredItems.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={cn(
                    'block w-full text-left px-3 py-1.5 text-xs rounded-lg transition-colors cursor-pointer',
                    activeSection === item.anchor
                      ? 'bg-primary-50 dark:bg-primary-950/70 text-primary-700 dark:text-primary-300 font-semibold'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                  )}
                >
                  {item.title}
                </button>
              ))}
            </nav>
          </div>
        )}
      </div>
    );
  }

  // 3. INLINE CONTENT CARD VARIANT
  if (variant === 'inline') {
    return (
      <Card
        className={cn(
          'border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/60 my-6',
          className
        )}
      >
        <CardHeader className="py-3 px-4 sm:px-6">
          <CardTitle className="flex items-center justify-between text-sm sm:text-base text-gray-900 dark:text-gray-100">
            <div className="flex items-center">
              <Hash className="h-4 w-4 mr-2 text-primary-600 dark:text-primary-400" />
              <span>{title}</span>
            </div>
            {showSectionCount && (
              <Badge variant="outline" className="text-xs">
                {filteredItems.length} sections
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
          <nav className="space-y-1 max-h-80 overflow-y-auto">
            {filteredItems.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item)}
                className={cn(
                  'block w-full text-left px-3 py-1.5 text-xs sm:text-sm rounded-lg transition-colors cursor-pointer',
                  activeSection === item.anchor
                    ? 'bg-primary-50 dark:bg-primary-950/70 text-primary-700 dark:text-primary-300 font-medium'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-white dark:hover:bg-gray-800/80',
                  item.level === 2 && 'ml-4',
                  item.level === 3 && 'ml-8',
                  item.level >= 4 && 'ml-12'
                )}
              >
                {item.title}
              </button>
            ))}
          </nav>
        </CardContent>
      </Card>
    );
  }

  // 4. DESKTOP SIDEBAR CARD VARIANT (Default)
  return (
    <Card
      className={cn(
        'lg:sticky lg:top-4 border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xs',
        className
      )}
    >
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-base text-gray-900 dark:text-gray-100">
          <div className="flex items-center">
            <Hash className="h-4 w-4 mr-2 text-primary-600 dark:text-primary-400" />
            <span>{title}</span>
          </div>
          {showSectionCount && (
            <Badge
              variant="outline"
              className="text-xs border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400"
            >
              {filteredItems.length}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="max-h-80 lg:max-h-96 overflow-y-auto pr-1">
        <nav className="space-y-1">
          {filteredItems.map(item => {
            const isActive = activeSection === item.anchor;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item)}
                className={cn(
                  'block w-full text-left px-3 py-2 text-sm rounded-lg transition-all duration-200 cursor-pointer',
                  isActive
                    ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 border-l-2 border-primary-600 font-medium'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800/60',
                  item.level === 1 && 'font-medium',
                  item.level === 2 && 'ml-4 text-xs',
                  item.level === 3 && 'ml-8 text-xs',
                  item.level >= 4 && 'ml-12 text-xs'
                )}
              >
                <span className="line-clamp-2">{item.title}</span>
              </button>
            );
          })}
        </nav>
      </CardContent>
    </Card>
  );
};
