import React, { useRef, useState, useCallback, useEffect } from 'react';
import { WindowFrameProps, WindowBounds } from './types';
import { WindowTitleBar } from './WindowTitleBar';

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export const WindowFrame: React.FC<WindowFrameProps> = ({
  window,
  onFocus,
  onClose,
  onMinimize,
  onMaximize,
  onRestore,
  onSnapLeft,
  onSnapRight,
  onBoundsChange,
  headerActions,
  children,
  className = '',
  controlsStyle = 'windows',
}) => {
  const { id, title, icon, bounds, minBounds, displayMode, zIndex, isFocused } = window;
  const frameRef = useRef<HTMLDivElement>(null);

  const [isInteracting, setIsInteracting] = useState<boolean>(false);
  const dragStartRef = useRef<{
    startX: number;
    startY: number;
    initialBounds: WindowBounds;
    direction?: ResizeDirection;
  } | null>(null);

  // Handle pointer drag (move)
  const handleTitleBarPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (displayMode === 'maximized') return;
      onFocus?.();

      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      dragStartRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        initialBounds: { ...bounds },
      };
      setIsInteracting(true);
    },
    [bounds, displayMode, onFocus]
  );

  // Handle pointer resize
  const handleResizePointerDown = useCallback(
    (e: React.PointerEvent, direction: ResizeDirection) => {
      if (displayMode === 'maximized') return;
      e.stopPropagation();
      e.preventDefault();
      onFocus?.();

      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      dragStartRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        initialBounds: { ...bounds },
        direction,
      };
      setIsInteracting(true);
    },
    [bounds, displayMode, onFocus]
  );

  useEffect(() => {
    if (!isInteracting) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragStartRef.current) return;
      const { startX, startY, initialBounds, direction } = dragStartRef.current;
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      if (!direction) {
        // Drag window position
        const nextX = Math.max(10, Math.min(initialBounds.x + deltaX, (typeof globalThis.window !== 'undefined' ? globalThis.window.innerWidth : 1024) - 100));
        const nextY = Math.max(10, Math.min(initialBounds.y + deltaY, (typeof globalThis.window !== 'undefined' ? globalThis.window.innerHeight : 768) - 60));
        onBoundsChange?.({
          ...initialBounds,
          x: nextX,
          y: nextY,
        });
      } else {
        // Resize window
        const minW = minBounds?.width || 360;
        const minH = minBounds?.height || 240;

        let nextW = initialBounds.width;
        let nextH = initialBounds.height;
        let nextX = initialBounds.x;
        let nextY = initialBounds.y;

        if (direction.includes('e')) {
          nextW = Math.max(minW, initialBounds.width + deltaX);
        }
        if (direction.includes('s')) {
          nextH = Math.max(minH, initialBounds.height + deltaY);
        }
        if (direction.includes('w')) {
          const proposedW = initialBounds.width - deltaX;
          if (proposedW >= minW) {
            nextW = proposedW;
            nextX = initialBounds.x + deltaX;
          }
        }
        if (direction.includes('n')) {
          const proposedH = initialBounds.height - deltaY;
          if (proposedH >= minH) {
            nextH = proposedH;
            nextY = initialBounds.y + deltaY;
          }
        }

        onBoundsChange?.({
          x: nextX,
          y: nextY,
          width: nextW,
          height: nextH,
        });
      }
    };

    const handlePointerUp = () => {
      dragStartRef.current = null;
      setIsInteracting(false);
    };

    if (typeof globalThis.window !== 'undefined') {
      globalThis.window.addEventListener('pointermove', handlePointerMove);
      globalThis.window.addEventListener('pointerup', handlePointerUp);
    }

    return () => {
      if (typeof globalThis.window !== 'undefined') {
        globalThis.window.removeEventListener('pointermove', handlePointerMove);
        globalThis.window.removeEventListener('pointerup', handlePointerUp);
      }
    };
  }, [isInteracting, minBounds, onBoundsChange]);

  if (displayMode === 'minimized') {
    return null;
  }

  // Calculate layout coordinates based on displayMode
  let inlineStyle: React.CSSProperties = {
    zIndex,
  };

  if (displayMode === 'maximized') {
    inlineStyle = {
      ...inlineStyle,
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      borderRadius: 0,
    };
  } else if (displayMode === 'snapped-left') {
    inlineStyle = {
      ...inlineStyle,
      top: 0,
      left: 0,
      width: '50%',
      height: '100%',
      borderRadius: 0,
    };
  } else if (displayMode === 'snapped-right') {
    inlineStyle = {
      ...inlineStyle,
      top: 0,
      left: '50%',
      width: '50%',
      height: '100%',
      borderRadius: 0,
    };
  } else {
    inlineStyle = {
      ...inlineStyle,
      top: bounds.y,
      left: bounds.x,
      width: bounds.width,
      height: bounds.height,
    };
  }

  return (
    <div
      ref={frameRef}
      id={`beyond-window-${id}`}
      onPointerDown={onFocus}
      style={inlineStyle}
      className={`absolute flex flex-col rounded-lg overflow-hidden shadow-2xl transition-shadow ${
        isFocused
          ? 'ring-1 ring-blue-500/50 shadow-blue-950/40 bg-zinc-900'
          : 'ring-1 ring-zinc-800 shadow-black/50 bg-zinc-900/95 opacity-95'
      } ${className}`}
    >
      {/* Title Bar */}
      <WindowTitleBar
        title={title}
        icon={icon}
        displayMode={displayMode}
        isFocused={isFocused}
        onMinimize={onMinimize}
        onMaximize={displayMode === 'maximized' ? onRestore : onMaximize}
        onClose={onClose}
        onSnapLeft={onSnapLeft}
        onSnapRight={onSnapRight}
        headerActions={headerActions}
        onPointerDown={handleTitleBarPointerDown}
        controlsStyle={controlsStyle}
      />

      {/* Window Body Canvas */}
      <div className="relative flex-1 overflow-auto bg-zinc-950 text-zinc-100">
        {children}
        {/* Pointer events shield when dragging or resizing to prevent iframe/input capture */}
        {isInteracting && <div className="absolute inset-0 z-50 cursor-move bg-transparent" />}
      </div>

      {/* 8-Direction Resize Handles (Disabled when maximized/snapped) */}
      {displayMode === 'normal' && (
        <>
          <div
            onPointerDown={(e) => handleResizePointerDown(e, 'n')}
            className="absolute top-0 left-2 right-2 h-1.5 cursor-ns-resize"
          />
          <div
            onPointerDown={(e) => handleResizePointerDown(e, 's')}
            className="absolute bottom-0 left-2 right-2 h-1.5 cursor-ns-resize"
          />
          <div
            onPointerDown={(e) => handleResizePointerDown(e, 'w')}
            className="absolute top-2 bottom-2 left-0 w-1.5 cursor-ew-resize"
          />
          <div
            onPointerDown={(e) => handleResizePointerDown(e, 'e')}
            className="absolute top-2 bottom-2 right-0 w-1.5 cursor-ew-resize"
          />
          <div
            onPointerDown={(e) => handleResizePointerDown(e, 'nw')}
            className="absolute top-0 left-0 w-3 h-3 cursor-nwse-resize"
          />
          <div
            onPointerDown={(e) => handleResizePointerDown(e, 'ne')}
            className="absolute top-0 right-0 w-3 h-3 cursor-nesw-resize"
          />
          <div
            onPointerDown={(e) => handleResizePointerDown(e, 'sw')}
            className="absolute bottom-0 left-0 w-3 h-3 cursor-nesw-resize"
          />
          <div
            onPointerDown={(e) => handleResizePointerDown(e, 'se')}
            className="absolute bottom-0 right-0 w-3 h-3 cursor-nwse-resize"
          />
        </>
      )}
    </div>
  );
};
