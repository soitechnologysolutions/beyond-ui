import React from 'react';

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowMinBounds {
  width: number;
  height: number;
}

export type WindowDisplayMode = 'normal' | 'minimized' | 'maximized' | 'snapped-left' | 'snapped-right';

export interface BaseWindowDescriptor {
  id: string;
  title: string;
  icon?: string | React.ReactNode;
  bounds: WindowBounds;
  minBounds?: WindowMinBounds;
  displayMode: WindowDisplayMode;
  zIndex: number;
  isFocused?: boolean;
}

export interface WindowFrameProps {
  window: BaseWindowDescriptor;
  onFocus?: () => void;
  onClose?: () => void;
  onMinimize?: () => void;
  onMaximize?: () => void;
  onRestore?: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
  onBoundsChange?: (newBounds: WindowBounds) => void;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  controlsStyle?: 'windows' | 'mac';
}

export interface WindowTitleBarProps {
  title: string;
  icon?: React.ReactNode;
  displayMode: WindowDisplayMode;
  isFocused?: boolean;
  onMinimize?: () => void;
  onMaximize?: () => void;
  onClose?: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
  headerActions?: React.ReactNode;
  onPointerDown?: (e: React.PointerEvent) => void;
  controlsStyle?: 'windows' | 'mac';
  className?: string;
}

export interface WindowControlsProps {
  displayMode: WindowDisplayMode;
  onMinimize?: () => void;
  onMaximize?: () => void;
  onClose?: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
  controlsStyle?: 'windows' | 'mac';
  className?: string;
}

export interface DesktopIconProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  isSelected?: boolean;
  onSelect?: (id: string) => void;
  onDoubleClick?: (id: string) => void;
  className?: string;
}

export interface DockItem {
  id: string;
  title: string;
  icon: React.ReactNode;
  isOpen?: boolean;
  isFocused?: boolean;
  badge?: number | string;
  onClick?: () => void;
}

export interface DockProps {
  items: DockItem[];
  position?: 'bottom' | 'top' | 'left' | 'right';
  className?: string;
}

export interface TaskbarTab {
  id: string;
  title: string;
  icon?: React.ReactNode;
  isOpen?: boolean;
  isFocused?: boolean;
  isMinimized?: boolean;
  onClick?: () => void;
  onClose?: () => void;
}

export interface TaskbarProps {
  tabs: TaskbarTab[];
  startLabel?: string;
  startIcon?: React.ReactNode;
  onStartClick?: () => void;
  systemTray?: React.ReactNode;
  position?: 'top' | 'bottom';
  className?: string;
}

export interface DesktopCanvasProps {
  wallpaperUrl?: string;
  wallpaperPreset?: string;
  children: React.ReactNode;
  onContextMenu?: (e: React.MouseEvent) => void;
  className?: string;
}

export interface DesktopCommandPaletteItem {
  id: string;
  title: string;
  description?: string;
  category?: string;
  icon?: React.ReactNode;
  shortcut?: string;
  onSelect: () => void;
}

export interface DesktopEventMessage<T = any> {
  topic: string;
  payload: T;
  timestamp: number;
  sourceWindowId?: string;
}

export interface DesktopPreferencesDefinition {
  wallpaper: string;
  taskbarPosition: 'bottom' | 'top';
  dockVisible: boolean;
  dockPosition: 'bottom' | 'left';
  windowSnapping: boolean;
  autoRestoreSession: boolean;
  soundEffects: boolean;
}

export interface MicroAppManifest {
  id: string;
  name: string;
  version: string;
  description?: string;
  category?: string;
  entrypoint: string;
  executionMode: 'in-process' | 'sandboxed-iframe';
  permissions?: string[];
  defaultBounds?: { width: number; height: number };
  minBounds?: { width: number; height: number };
  icon?: string | React.ReactNode;
}

export interface WorkspaceSnapshotDefinition {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
  windows: Array<{
    appId: string;
    title: string;
    bounds: WindowBounds;
    displayMode: WindowDisplayMode;
    zIndex: number;
  }>;
}

export interface MicroAppRpcMessage<T = any> {
  id: string;
  type: 'request' | 'response' | 'event';
  action: string;
  payload?: T;
  error?: string;
  sourceAppId?: string;
}

export interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: DesktopCommandPaletteItem[];
  searchPlaceholder?: string;
  className?: string;
}

export interface LockScreenOverlayProps {
  isLocked: boolean;
  userName: string;
  userAvatar?: string;
  tenantName?: string;
  userRole?: string;
  onUnlock: (pinOrPassword: string) => boolean | Promise<boolean>;
  onSwitchUser?: () => void;
  onLogout?: () => void;
  className?: string;
}


