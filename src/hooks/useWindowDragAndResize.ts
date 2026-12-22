import React, { useState, useRef, useCallback, useEffect } from 'react';
import { WindowBounds } from '../components/Desktop/types';

export type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export interface UseWindowDragAndResizeOptions {
  initialBounds: WindowBounds;
  minWidth?: number;
  minHeight?: number;
  snapThreshold?: number;
  onBoundsChange?: (bounds: WindowBounds) => void;
  onSnap?: (snapDirection: 'left' | 'right' | 'top') => void;
}

export function useWindowDragAndResize({
  initialBounds,
  minWidth = 360,
  minHeight = 240,
  snapThreshold = 20,
  onBoundsChange,
  onSnap,
}: UseWindowDragAndResizeOptions) {
  const [bounds, setBounds] = useState<WindowBounds>(initialBounds);
  const [isInteracting, setIsInteracting] = useState<boolean>(false);
  const [interactionType, setInteractionType] = useState<'move' | 'resize' | null>(null);

  const interactionRef = useRef<{
    startX: number;
    startY: number;
    initialBounds: WindowBounds;
    direction?: ResizeDirection;
  } | null>(null);

  const startDrag = useCallback(
    (e: React.PointerEvent) => {
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      interactionRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        initialBounds: { ...bounds },
      };
      setInteractionType('move');
      setIsInteracting(true);
    },
    [bounds]
  );

  const startResize = useCallback(
    (e: React.PointerEvent, direction: ResizeDirection) => {
      e.stopPropagation();
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      interactionRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        initialBounds: { ...bounds },
        direction,
      };
      setInteractionType('resize');
      setIsInteracting(true);
    },
    [bounds]
  );

  useEffect(() => {
    if (!isInteracting) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!interactionRef.current) return;
      const { startX, startY, initialBounds: orig, direction } = interactionRef.current;
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      if (!direction) {
        // Dragging window position
        const nextX = Math.max(10, Math.min(orig.x + deltaX, window.innerWidth - 100));
        const nextY = Math.max(10, Math.min(orig.y + deltaY, window.innerHeight - 60));

        // Check edge snap thresholds
        if (e.clientX < snapThreshold) {
          onSnap?.('left');
        } else if (e.clientX > window.innerWidth - snapThreshold) {
          onSnap?.('right');
        } else if (e.clientY < snapThreshold) {
          onSnap?.('top');
        }

        const newB = { ...orig, x: nextX, y: nextY };
        setBounds(newB);
        onBoundsChange?.(newB);
      } else {
        // 8-Direction Resizing
        let nextW = orig.width;
        let nextH = orig.height;
        let nextX = orig.x;
        let nextY = orig.y;

        if (direction.includes('e')) {
          nextW = Math.max(minWidth, orig.width + deltaX);
        }
        if (direction.includes('s')) {
          nextH = Math.max(minHeight, orig.height + deltaY);
        }
        if (direction.includes('w')) {
          const proposedW = orig.width - deltaX;
          if (proposedW >= minWidth) {
            nextW = proposedW;
            nextX = orig.x + deltaX;
          }
        }
        if (direction.includes('n')) {
          const proposedH = orig.height - deltaY;
          if (proposedH >= minHeight) {
            nextH = proposedH;
            nextY = orig.y + deltaY;
          }
        }

        const newB = { x: nextX, y: nextY, width: nextW, height: nextH };
        setBounds(newB);
        onBoundsChange?.(newB);
      }
    };

    const handlePointerUp = () => {
      interactionRef.current = null;
      setIsInteracting(false);
      setInteractionType(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isInteracting, minHeight, minWidth, onBoundsChange, onSnap, snapThreshold]);

  return {
    bounds,
    setBounds,
    isInteracting,
    interactionType,
    startDrag,
    startResize,
  };
}
