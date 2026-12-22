import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import {
  WindowControls,
  WindowTitleBar,
  WindowFrame,
  DesktopIcon,
  Dock,
  Taskbar,
  DesktopCanvas,
  MicroAppContainer,
  WorkspaceSnapshotGallery,
  WorkstationStatusBar,
  BaseWindowDescriptor,
  WorkspaceSnapshotDefinition,
} from '../src/components/Desktop';

describe('Beyond UI Desktop Primitives', () => {
  const mockWindow: BaseWindowDescriptor = {
    id: 'test-win-1',
    title: 'Test Business Application',
    bounds: { x: 50, y: 50, width: 800, height: 500 },
    displayMode: 'normal',
    zIndex: 100,
    isFocused: true,
  };

  test('renders WindowControls and handles user clicks', () => {
    const handleClose = jest.fn();
    const handleMinimize = jest.fn();
    const handleMaximize = jest.fn();

    render(
      <WindowControls
        displayMode="normal"
        onClose={handleClose}
        onMinimize={handleMinimize}
        onMaximize={handleMaximize}
        controlsStyle="windows"
      />
    );

    const closeBtn = screen.getByLabelText('Close');
    const minBtn = screen.getByLabelText('Minimize');
    const maxBtn = screen.getByLabelText('Maximize');

    expect(closeBtn).toBeInTheDocument();
    expect(minBtn).toBeInTheDocument();
    expect(maxBtn).toBeInTheDocument();

    fireEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);

    fireEvent.click(minBtn);
    expect(handleMinimize).toHaveBeenCalledTimes(1);

    fireEvent.click(maxBtn);
    expect(handleMaximize).toHaveBeenCalledTimes(1);
  });

  test('renders WindowTitleBar with title and action buttons', () => {
    const handleClose = jest.fn();

    render(
      <WindowTitleBar
        title="POS Terminal"
        displayMode="normal"
        isFocused={true}
        onClose={handleClose}
        controlsStyle="windows"
      />
    );

    expect(screen.getByText('POS Terminal')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Close'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  test('renders WindowFrame containing child content', () => {
    render(
      <WindowFrame window={mockWindow}>
        <div data-testid="window-content">Virtual App Body</div>
      </WindowFrame>
    );

    expect(screen.getByText('Test Business Application')).toBeInTheDocument();
    expect(screen.getByTestId('window-content')).toBeInTheDocument();
  });

  test('does not render WindowFrame when displayMode is minimized', () => {
    const minimizedWindow: BaseWindowDescriptor = {
      ...mockWindow,
      displayMode: 'minimized',
    };

    render(
      <WindowFrame window={minimizedWindow}>
        <div data-testid="window-content">Hidden Body</div>
      </WindowFrame>
    );

    expect(screen.queryByTestId('window-content')).not.toBeInTheDocument();
  });

  test('renders DesktopIcon and responds to click and double click', () => {
    const handleSelect = jest.fn();
    const handleDoubleClick = jest.fn();

    render(
      <DesktopIcon
        id="sales-pos"
        title="Sales POS"
        icon={<span data-testid="app-icon">POS</span>}
        isSelected={false}
        onSelect={handleSelect}
        onDoubleClick={handleDoubleClick}
      />
    );

    expect(screen.getByText('Sales POS')).toBeInTheDocument();
    const btn = screen.getByRole('button');

    fireEvent.click(btn);
    expect(handleSelect).toHaveBeenCalledWith('sales-pos');

    fireEvent.doubleClick(btn);
    expect(handleDoubleClick).toHaveBeenCalledWith('sales-pos');
  });

  test('renders Dock with items and responds to clicks', () => {
    const handleClick = jest.fn();

    render(
      <Dock
        items={[
          {
            id: 'inventory',
            title: 'Inventory App',
            icon: <span>Inv</span>,
            isOpen: true,
            isFocused: true,
            onClick: handleClick,
          },
        ]}
      />
    );

    const dockBtn = screen.getByLabelText('Inventory App');
    expect(dockBtn).toBeInTheDocument();
    fireEvent.click(dockBtn);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  test('renders Taskbar with tabs and triggers start button', () => {
    const handleStart = jest.fn();
    const handleTabClick = jest.fn();

    render(
      <Taskbar
        startLabel="Start Zenora"
        onStartClick={handleStart}
        tabs={[
          {
            id: 'win-1',
            title: 'Sales Register',
            isFocused: true,
            onClick: handleTabClick,
          },
        ]}
      />
    );

    expect(screen.getByText('Start Zenora')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Start Zenora'));
    expect(handleStart).toHaveBeenCalledTimes(1);

    expect(screen.getByText('Sales Register')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Sales Register'));
    expect(handleTabClick).toHaveBeenCalledTimes(1);
  });

  test('renders DesktopCanvas with children', () => {
    render(
      <DesktopCanvas wallpaperPreset="cyber">
        <div data-testid="canvas-child">Desktop Canvas Content</div>
      </DesktopCanvas>
    );

    expect(screen.getByTestId('canvas-child')).toBeInTheDocument();
  });

  test('renders MicroAppContainer with sandboxed iframe and handles load', () => {
    const handleLoad = jest.fn();

    render(
      <MicroAppContainer
        url="https://partner-app.zenora.ai"
        title="Partner ERP Extension"
        onLoad={handleLoad}
      />
    );

    const iframe = screen.getByTitle('Partner ERP Extension');
    expect(iframe).toBeInTheDocument();
    expect(iframe).toHaveAttribute('src', 'https://partner-app.zenora.ai');
    expect(iframe).toHaveAttribute('sandbox');

    fireEvent.load(iframe);
    expect(handleLoad).toHaveBeenCalledTimes(1);
  });

  test('renders WorkspaceSnapshotGallery and handles apply and delete', () => {
    const handleApply = jest.fn();
    const handleDelete = jest.fn();

    const mockSnapshots: WorkspaceSnapshotDefinition[] = [
      {
        id: 'pos-setup',
        name: 'POS Terminal Setup',
        description: 'Cashier dual register with live stock display',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        windows: [
          {
            appId: 'sales',
            title: 'Sales Register',
            bounds: { x: 0, y: 0, width: 800, height: 600 },
            displayMode: 'normal',
            zIndex: 100,
          },
        ],
      },
    ];

    render(
      <WorkspaceSnapshotGallery
        snapshots={mockSnapshots}
        onApplySnapshot={handleApply}
        onDeleteSnapshot={handleDelete}
      />
    );

    expect(screen.getByText('POS Terminal Setup')).toBeInTheDocument();
    expect(screen.getByText('1 window')).toBeInTheDocument();

    const applyBtn = screen.getByText('Apply Layout');
    fireEvent.click(applyBtn);
    expect(handleApply).toHaveBeenCalledWith(mockSnapshots[0]);

    const deleteBtn = screen.getByText('Delete');
    fireEvent.click(deleteBtn);
    expect(handleDelete).toHaveBeenCalledWith('pos-setup');
  });

  test('renders WorkstationStatusBar with sync status and handles manual trigger', () => {
    const handleTriggerSync = jest.fn();

    const { rerender } = render(
      <WorkstationStatusBar
        profileName="Front-Desk Workstation"
        deviceName="POS Terminal 1"
        syncStatus="synced"
        lastSyncedAt={new Date('2026-12-22T10:30:00')}
        onTriggerSync={handleTriggerSync}
      />
    );

    expect(screen.getByText('Front-Desk Workstation')).toBeInTheDocument();
    expect(screen.getByText('(POS Terminal 1)')).toBeInTheDocument();
    expect(screen.getByText('Cloud Synced')).toBeInTheDocument();

    const syncBtn = screen.getByText('Sync Now');
    fireEvent.click(syncBtn);
    expect(handleTriggerSync).toHaveBeenCalledTimes(1);

    // Rerender with offline status and queued mutations
    rerender(
      <WorkstationStatusBar
        profileName="Front-Desk Workstation"
        deviceName="POS Terminal 1"
        syncStatus="offline"
        pendingSyncCount={3}
        compact
      />
    );

    expect(screen.getByText('Offline (3 queued)')).toBeInTheDocument();
  });
});
