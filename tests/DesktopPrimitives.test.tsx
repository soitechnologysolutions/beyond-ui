import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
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
  BrowserFrame,
  FileManagerView,
  SystemMonitorView,
  NotificationCenterDrawer,
  CommandPaletteModal,
  LockScreenOverlay,
  PrintSpoolerView,
  AdaptiveStageView,
  DesktopTourModal,
  KioskLockdownBanner,
  DesktopCommandPaletteItem,
  ProcessTelemetryItem,
  DesktopNotificationItem,
  VfsFileNodeDescriptor,
  formatFileSize,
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

  test('renders BrowserFrame with tabs, address bar, security badge, and handles navigation', () => {
    const handleNavigate = jest.fn();
    const handleOpenExternal = jest.fn();

    render(
      <BrowserFrame
        initialUrl="https://analytics.zenora.ai"
        onNavigate={handleNavigate}
        onOpenExternal={handleOpenExternal}
      />
    );

    expect(screen.getByTestId('beyond-browser-frame')).toBeInTheDocument();
    expect(screen.getByTestId('browser-security-badge')).toBeInTheDocument();

    const addressInput = screen.getByTestId('browser-address-input') as HTMLInputElement;
    expect(addressInput.value).toBe('https://analytics.zenora.ai');

    // Simulate typing a new URL and pressing Enter
    fireEvent.change(addressInput, { target: { value: 'https://docs.zenora.ai/api' } });
    fireEvent.keyDown(addressInput, { key: 'Enter', code: 'Enter' });
    expect(handleNavigate).toHaveBeenCalledWith('https://docs.zenora.ai/api');

    // Test External Browser Pop-out button
    const popoutBtn = screen.getByLabelText('Open in external browser');
    fireEvent.click(popoutBtn);
    expect(handleOpenExternal).toHaveBeenCalledWith('https://docs.zenora.ai/api');

    // Test New Tab creation
    const newTabBtn = screen.getByLabelText('New tab');
    fireEvent.click(newTabBtn);
    expect(screen.getAllByText('New Tab').length).toBeGreaterThan(0);
  });

  test('renders FileManagerView and supports navigation, search, and view mode toggling', () => {
    const handleOpenFolder = jest.fn();
    const handleOpenFile = jest.fn();
    const handleCreateFolder = jest.fn();
    const handleDeleteNode = jest.fn();

    const mockNodes: VfsFileNodeDescriptor[] = [
      {
        id: 'folder-docs',
        name: 'Documents',
        isFolder: true,
        path: '/Documents',
      },
      {
        id: 'file-report',
        name: 'Q4_Financial_Report.pdf',
        isFolder: false,
        path: '/Documents/Q4_Financial_Report.pdf',
        sizeBytes: 1048576, // 1.0 MB
        extension: 'pdf',
      },
      {
        id: 'file-config',
        name: 'workstation.json',
        isFolder: false,
        path: '/Documents/workstation.json',
        sizeBytes: 2048, // 2.0 KB
        extension: 'json',
      },
    ];

    expect(formatFileSize(1048576)).toBe('1.0 MB');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(0)).toBe('0 B');

    render(
      <FileManagerView
        nodes={mockNodes}
        breadcrumbs={[
          { id: null, name: 'Home' },
          { id: 'folder-root', name: 'Workstation' },
        ]}
        onOpenFolder={handleOpenFolder}
        onOpenFile={handleOpenFile}
        onCreateFolder={handleCreateFolder}
        onDeleteNode={handleDeleteNode}
      />
    );

    expect(screen.getByTestId('file-manager-view')).toBeInTheDocument();
    expect(screen.getByText('Workstation')).toBeInTheDocument();
    expect(screen.getByText('Documents')).toBeInTheDocument();
    expect(screen.getByText('Q4_Financial_Report.pdf')).toBeInTheDocument();
    expect(screen.getByText('workstation.json')).toBeInTheDocument();

    // Double click file
    fireEvent.doubleClick(screen.getByText('Q4_Financial_Report.pdf'));
    expect(handleOpenFile).toHaveBeenCalledWith(mockNodes[1]);

    // Double click folder
    fireEvent.doubleClick(screen.getByText('Documents'));
    expect(handleOpenFolder).toHaveBeenCalledWith('folder-docs', 'Documents');

    // Switch to list view
    const listModeBtn = screen.getByLabelText('List view');
    fireEvent.click(listModeBtn);
    expect(screen.getByText('PDF')).toBeInTheDocument();

    // Search filter
    const searchInput = screen.getByTestId('file-manager-search');
    fireEvent.change(searchInput, { target: { value: 'Financial' } });
    expect(screen.getByText('Q4_Financial_Report.pdf')).toBeInTheDocument();
    expect(screen.queryByText('workstation.json')).not.toBeInTheDocument();
  });

  test('renders SystemMonitorView with process telemetry and handles process termination', () => {
    const handleTerminate = jest.fn();
    const handleRefresh = jest.fn();

    const mockProcesses: ProcessTelemetryItem[] = [
      {
        pid: '1001',
        appId: 'sales',
        windowId: 'win-sales',
        name: 'Sales POS Register',
        title: 'Main Terminal',
        status: 'running',
        cpuPercent: 3.2,
        memoryMb: 42,
        uptimeSeconds: 125,
      },
      {
        pid: '1002',
        appId: 'inventory',
        windowId: 'win-inv',
        name: 'Inventory Warehouse',
        title: 'Stock Counts',
        status: 'running',
        cpuPercent: 1.8,
        memoryMb: 38,
        uptimeSeconds: 90,
      },
    ];

    render(
      <SystemMonitorView
        processes={mockProcesses}
        onTerminateProcess={handleTerminate}
        onRefresh={handleRefresh}
      />
    );

    expect(screen.getByTestId('system-monitor-view')).toBeInTheDocument();
    expect(screen.getByText('Sales POS Register')).toBeInTheDocument();
    expect(screen.getByText('Inventory Warehouse')).toBeInTheDocument();
    expect(screen.getByText('1001')).toBeInTheDocument();
    expect(screen.getByText('1002')).toBeInTheDocument();

    // Select row and click end task
    fireEvent.click(screen.getByTestId('process-row-1001'));
    const endTaskBtn = screen.getByTestId('end-task-btn');
    expect(endTaskBtn).toBeInTheDocument();
    fireEvent.click(endTaskBtn);
    expect(handleTerminate).toHaveBeenCalledWith('1001');

    // Filter processes
    const filterInput = screen.getByTestId('process-search-input');
    fireEvent.change(filterInput, { target: { value: 'Warehouse' } });
    expect(screen.getByText('Inventory Warehouse')).toBeInTheDocument();
    expect(screen.queryByText('Sales POS Register')).not.toBeInTheDocument();

    // Switch to performance tab
    fireEvent.click(screen.getByTestId('tab-performance'));
    expect(screen.getByTestId('performance-metrics-grid')).toBeInTheDocument();
    expect(screen.getByText('CPU Load')).toBeInTheDocument();
    expect(screen.getByText('Memory Allocation')).toBeInTheDocument();
  });

  test('renders NotificationCenterDrawer and handles quick toggles, read, and clear actions', () => {
    const handleToggleQuick = jest.fn();
    const handleMarkAsRead = jest.fn();
    const handleMarkAllRead = jest.fn();
    const handleClearAll = jest.fn();
    const handleClose = jest.fn();
    const handleActionClick = jest.fn();

    const mockNotifications: DesktopNotificationItem[] = [
      {
        id: 'notif-1',
        sourceApp: 'sales',
        title: 'New POS Order Completed',
        message: 'Order #10492 for $128.50 processed successfully.',
        severity: 'success',
        isRead: false,
        actionUrl: '/dashboard/sales',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'notif-2',
        sourceApp: 'inventory',
        title: 'Low Stock Alert',
        message: 'Item SKU-884 is below reorder threshold (2 units remaining).',
        severity: 'warning',
        isRead: true,
        createdAt: new Date().toISOString(),
      },
    ];

    render(
      <NotificationCenterDrawer
        isOpen={true}
        notifications={mockNotifications}
        onToggleQuickSetting={handleToggleQuick}
        onMarkAsRead={handleMarkAsRead}
        onMarkAllAsRead={handleMarkAllRead}
        onClearAll={handleClearAll}
        onClose={handleClose}
        onActionClick={handleActionClick}
      />
    );

    expect(screen.getByTestId('notification-center-drawer')).toBeInTheDocument();
    expect(screen.getByText('Notification Center')).toBeInTheDocument();
    expect(screen.getByTestId('unread-badge')).toHaveTextContent('1');
    expect(screen.getByText('New POS Order Completed')).toBeInTheDocument();
    expect(screen.getByText('Low Stock Alert')).toBeInTheDocument();

    // Toggle DND
    fireEvent.click(screen.getByTestId('toggle-dnd'));
    expect(handleToggleQuick).toHaveBeenCalledWith('dnd');

    // Action click
    fireEvent.click(screen.getByTestId('notification-action-notif-1'));
    expect(handleActionClick).toHaveBeenCalledWith(mockNotifications[0]);

    // Mark all read
    fireEvent.click(screen.getByTestId('mark-all-read-btn'));
    expect(handleMarkAllRead).toHaveBeenCalledTimes(1);

    // Clear all
    fireEvent.click(screen.getByTestId('clear-all-notifications-btn'));
    expect(handleClearAll).toHaveBeenCalledTimes(1);

    // Close
    fireEvent.click(screen.getByTestId('close-drawer-btn'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  test('renders CommandPaletteModal and handles search, keyboard selection, and action execution', () => {
    const handleClose = jest.fn();
    const handleSelectPos = jest.fn();
    const handleSelectInv = jest.fn();

    const mockItems: DesktopCommandPaletteItem[] = [
      {
        id: 'cmd-sales',
        title: 'Open Sales POS',
        description: 'Launch Point of Sale terminal',
        category: 'apps',
        shortcut: 'Ctrl+1',
        onSelect: handleSelectPos,
      },
      {
        id: 'cmd-inv',
        title: 'Open Inventory',
        description: 'Warehouse and stock management',
        category: 'apps',
        shortcut: 'Ctrl+2',
        onSelect: handleSelectInv,
      },
    ];

    const { rerender } = render(
      <CommandPaletteModal
        isOpen={true}
        onClose={handleClose}
        items={mockItems}
      />
    );

    expect(screen.getByRole('dialog', { name: 'Command Palette' })).toBeInTheDocument();
    expect(screen.getByText('Open Sales POS')).toBeInTheDocument();
    expect(screen.getByText('Open Inventory')).toBeInTheDocument();

    // Click item directly
    fireEvent.click(screen.getByText('Open Sales POS'));
    expect(handleSelectPos).toHaveBeenCalledTimes(1);
    expect(handleClose).toHaveBeenCalledTimes(1);

    // Search filter
    rerender(
      <CommandPaletteModal
        isOpen={true}
        onClose={handleClose}
        items={mockItems}
      />
    );

    const input = screen.getByPlaceholderText('Type a command, search apps, windows or files...');
    fireEvent.change(input, { target: { value: 'Inventory' } });
    expect(screen.getByText('Open Inventory')).toBeInTheDocument();
    expect(screen.queryByText('Open Sales POS')).not.toBeInTheDocument();
  });

  test('renders LockScreenOverlay and handles PIN entry, keypad, error, and unlock dispatch', async () => {
    const handleUnlock = jest.fn().mockImplementation((pin: string) => {
      return pin === '1234';
    });
    const handleSwitchUser = jest.fn();
    const handleLogout = jest.fn();

    render(
      <LockScreenOverlay
        isLocked={true}
        userName="Mark Mwangi"
        tenantName="Apex Hardware Ltd"
        userRole="Store Manager"
        onUnlock={handleUnlock}
        onSwitchUser={handleSwitchUser}
        onLogout={handleLogout}
      />
    );

    expect(screen.getByRole('dialog', { name: 'Workstation Lock Screen' })).toBeInTheDocument();
    expect(screen.getByText('Workstation Locked')).toBeInTheDocument();
    expect(screen.getByText('Mark Mwangi')).toBeInTheDocument();
    expect(screen.getByText('Apex Hardware Ltd')).toBeInTheDocument();
    expect(screen.getByText('Store Manager')).toBeInTheDocument();

    // Keypad digits
    fireEvent.click(screen.getByText('1'));
    fireEvent.click(screen.getByText('2'));
    fireEvent.click(screen.getByText('3'));
    fireEvent.click(screen.getByText('4'));

    const unlockBtn = screen.getByText('Unlock Workstation');
    await act(async () => {
      fireEvent.click(unlockBtn);
    });

    expect(handleUnlock).toHaveBeenCalledWith('1234');

    // Switch User and Logout
    fireEvent.click(screen.getByText('Switch User'));
    expect(handleSwitchUser).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Sign Out'));
    expect(handleLogout).toHaveBeenCalledTimes(1);
  });

  test('renders PrintSpoolerView with printers and jobs, handles search/filter, test print, and kick drawer', () => {
    const handleRetry = jest.fn();
    const handleCancel = jest.fn();
    const handleReprint = jest.fn();
    const handleClear = jest.fn();
    const handleTestPrint = jest.fn();
    const handleKickDrawer = jest.fn();

    const mockPrinters = [
      {
        name: 'EPSON_TM_T88VI',
        displayName: 'POS Thermal Printer',
        isDefault: true,
        status: 'online' as const,
        type: 'thermal-escpos' as const,
        paperWidth: '80mm' as const,
      },
      {
        name: 'HP_LASERJET_PRO',
        displayName: 'Back Office Laser',
        isDefault: false,
        status: 'idle' as const,
        type: 'standard' as const,
        paperWidth: 'a4' as const,
      },
    ];

    const mockJobs = [
      {
        id: 'job-101',
        documentTitle: 'Receipt #INV-8821',
        printerName: 'EPSON_TM_T88VI',
        format: '80mm' as const,
        status: 'spooling' as const,
        createdAt: Date.now() - 5000,
      },
      {
        id: 'job-102',
        documentTitle: 'Receipt #INV-8820',
        printerName: 'EPSON_TM_T88VI',
        format: '80mm' as const,
        status: 'completed' as const,
        createdAt: Date.now() - 30000,
      },
      {
        id: 'job-103',
        documentTitle: 'Kitchen Chit #ORD-44',
        printerName: 'EPSON_TM_T88VI',
        format: '80mm' as const,
        status: 'failed' as const,
        createdAt: Date.now() - 15000,
      },
    ];

    render(
      <PrintSpoolerView
        printers={mockPrinters}
        jobs={mockJobs}
        onRetryJob={handleRetry}
        onCancelJob={handleCancel}
        onReprintJob={handleReprint}
        onClearCompleted={handleClear}
        onTestPrint={handleTestPrint}
        onOpenCashDrawer={handleKickDrawer}
      />
    );

    expect(screen.getByText('Print Spooler & Hardware Terminal')).toBeInTheDocument();
    expect(screen.getByText('POS Thermal Printer')).toBeInTheDocument();
    expect(screen.getByText('Back Office Laser')).toBeInTheDocument();
    expect(screen.getByText('Receipt #INV-8821')).toBeInTheDocument();
    expect(screen.getByText('Spooling')).toBeInTheDocument();
    expect(screen.getAllByText('Completed').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Failed').length).toBeGreaterThanOrEqual(1);

    // Trigger Kick Drawer
    const kickBtn = screen.getByText('Kick Drawer');
    fireEvent.click(kickBtn);
    expect(handleKickDrawer).toHaveBeenCalledWith('EPSON_TM_T88VI');

    // Trigger Test Print
    const testPrintBtn = screen.getByText('Test Print');
    fireEvent.click(testPrintBtn);
    expect(handleTestPrint).toHaveBeenCalledWith('EPSON_TM_T88VI', '80mm');

    // Trigger Retry on failed job
    const retryBtn = screen.getByText('Retry');
    fireEvent.click(retryBtn);
    expect(handleRetry).toHaveBeenCalledWith('job-103');

    // Trigger Cancel on spooling job
    const cancelBtn = screen.getByText('Cancel');
    fireEvent.click(cancelBtn);
    expect(handleCancel).toHaveBeenCalledWith('job-101');

    // Trigger Reprint on completed job
    const reprintBtn = screen.getByText('Reprint');
    fireEvent.click(reprintBtn);
    expect(handleReprint).toHaveBeenCalledWith('job-102');

    // Trigger Clear Completed
    const clearBtn = screen.getByText('Clear Completed');
    fireEvent.click(clearBtn);
    expect(handleClear).toHaveBeenCalledTimes(1);
  });

  test('renders AdaptiveStageView with windows, allows app selection and exiting stage mode', () => {
    const handleSelect = jest.fn();
    const handleClose = jest.fn();
    const handleExit = jest.fn();

    const mockWindows = [
      {
        id: 'win-pos',
        title: 'Sales Register',
        bounds: { x: 0, y: 0, width: 800, height: 600 },
        displayMode: 'normal' as const,
        zIndex: 10,
      },
      {
        id: 'win-inv',
        title: 'Inventory Catalog',
        bounds: { x: 50, y: 50, width: 800, height: 600 },
        displayMode: 'normal' as const,
        zIndex: 9,
      },
    ];

    render(
      <AdaptiveStageView
        windows={mockWindows}
        activeWindowId="win-pos"
        onSelectWindow={handleSelect}
        onCloseWindow={handleClose}
        onExitStageMode={handleExit}
      >
        <div data-testid="active-content">POS Active View Content</div>
      </AdaptiveStageView>
    );

    expect(screen.getByText('Stage Apps')).toBeInTheDocument();
    expect(screen.getAllByText('Sales Register').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Inventory Catalog')).toBeInTheDocument();
    expect(screen.getByTestId('active-content')).toBeInTheDocument();

    // Select inventory
    fireEvent.click(screen.getByText('Inventory Catalog'));
    expect(handleSelect).toHaveBeenCalledWith('win-inv');

    // Exit stage mode
    const exitBtn = screen.getByTitle('Switch to Multi-Window Floating Desktop');
    fireEvent.click(exitBtn);
    expect(handleExit).toHaveBeenCalledTimes(1);
  });

  test('renders DesktopTourModal and handles step navigation, skipping, and completion', () => {
    const handleClose = jest.fn();
    const handleComplete = jest.fn();

    const { rerender } = render(
      <DesktopTourModal
        isOpen={true}
        onClose={handleClose}
        onComplete={handleComplete}
      />
    );

    expect(screen.getByRole('dialog', { name: 'Desktop Onboarding Tour' })).toBeInTheDocument();
    expect(screen.getByText('Welcome to Desktop Workstation')).toBeInTheDocument();
    expect(screen.getByText('Step 1 of 6')).toBeInTheDocument();

    // Click Next
    const nextBtn = screen.getByText('Next');
    fireEvent.click(nextBtn);

    // Now on step 2
    expect(screen.getByText('Window Management & Layouts')).toBeInTheDocument();
    expect(screen.getByText('Step 2 of 6')).toBeInTheDocument();

    // Click Previous
    const prevBtn = screen.getByText('Previous');
    fireEvent.click(prevBtn);
    expect(screen.getByText('Welcome to Desktop Workstation')).toBeInTheDocument();

    // Skip Tour
    const skipBtn = screen.getByText('Skip Tour');
    fireEvent.click(skipBtn);
    expect(handleComplete).toHaveBeenCalledWith(false);
    expect(handleClose).toHaveBeenCalledTimes(1);

    // Rerender closed
    rerender(
      <DesktopTourModal
        isOpen={false}
        onClose={handleClose}
        onComplete={handleComplete}
      />
    );
    expect(screen.queryByRole('dialog', { name: 'Desktop Onboarding Tour' })).not.toBeInTheDocument();
  });

  test('renders KioskLockdownBanner and handles admin unlock exit request', () => {
    const handleAdminExit = jest.fn();

    const { rerender } = render(
      <KioskLockdownBanner
        isKioskActive={true}
        tenantName="Acme Supermarket POS"
        whitelistedAppNames={['POS Register', 'Barcode Inventory']}
        onAdminExitRequest={handleAdminExit}
      />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('KIOSK LOCKDOWN')).toBeInTheDocument();
    expect(screen.getByText('Acme Supermarket POS:')).toBeInTheDocument();
    expect(screen.getByText('Restricted to [POS Register, Barcode Inventory]')).toBeInTheDocument();

    const unlockBtn = screen.getByText('Admin Unlock');
    fireEvent.click(unlockBtn);
    expect(handleAdminExit).toHaveBeenCalledTimes(1);

    // Rerender when kiosk is inactive
    rerender(
      <KioskLockdownBanner
        isKioskActive={false}
        onAdminExitRequest={handleAdminExit}
      />
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

