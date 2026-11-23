import * as React from "react";
import { cn } from "../../utils/cn";
import { Sidebar, type MenuItem, type SidebarProfileSectionProps } from "../Sidebar";
import {
  DashboardHeader,
  type BreadcrumbItem,
  type ResponsiveShow,
  type DashboardHeaderProps,
} from "../DashboardHeader";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import type { DropdownItem, DropdownProps } from "../Dropdown";
import type { NightModeSwitchProps } from "../NightModeSwitch";

interface DashboardLayoutProps {
  children: React.ReactNode;
  className?: string;
  sidebarMenuItems?: MenuItem[];
  activeSidebarItem?: string;
  breadcrumbs?: BreadcrumbItem[];
  onSidebarItemClick?: (itemId: string) => void;
  showSearch?: ResponsiveShow;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  sidebarClassName?: string;
  disableSidebarMargin?: boolean;
  /** Sidebar header title (default: "Beyond") */
  sidebarTitle?: React.ReactNode;
  /** Sidebar header letter (default: "B") */
  sidebarTitleLetter?: React.ReactNode;
  /** Custom logo or icon for SidebarHeader */
  sidebarLogo?: React.ReactNode;
  /** Optional className for SidebarHeader */
  sidebarHeaderClassName?: string;
  /** Props for ProfileButton in Sidebar */
  profileButtonProps?: import("../Sidebar/ProfileButton").ProfileButtonProps;
  /** Props for LogoutButton in Sidebar */
  logoutButtonProps?: import("../Sidebar/LogoutButton").LogoutButtonProps;
  /** Props for Sidebar profile section (avatar, name, email, etc.) */
  profileSectionProps?: SidebarProfileSectionProps;
  /** Extra content to render in sidebar profile section */
  profileSectionExtra?: React.ReactNode;
  /** Optional direct profile name (forwarded to Sidebar and DashboardHeader) */
  name?: string;
  /** Optional direct profile email (forwarded to Sidebar and DashboardHeader) */
  email?: string;
  /** Optional direct profile avatar URL (forwarded to Sidebar and DashboardHeader) */
  avatarUrl?: string;
  /** Optional direct profile avatar fallback initials (forwarded to Sidebar and DashboardHeader) */
  avatarFallback?: string;
  /** Whether to display the sidebar profile section (supports boolean or { mobile, desktop }, default: true) */
  showProfileSection?: ResponsiveShow;
  /** Custom dropdown items for profile dropdown (forwarded to DashboardHeader and Sidebar) */
  profileDropdownItems?: DropdownItem[];
  /** Additional props for profile dropdown (forwarded to DashboardHeader and Sidebar) */
  profileDropdownProps?: Partial<DropdownProps>;
  /** Whether clicking profile opens dropdown menu (forwarded to DashboardHeader and Sidebar) */
  showProfileDropdown?: boolean;
  /** Whether to show dropdown arrow beside avatar/profile (forwarded to DashboardHeader and Sidebar) */
  showProfileDropdownArrow?: boolean;
  /** Whether to reverse profile dropdown arrow in sidebar (default: true) */
  sidebarProfileDropdownArrowReverse?: boolean;
  /** Explicit direction for sidebar dropdown arrow ("down" | "up") */
  sidebarProfileDropdownArrowDirection?: "down" | "up";
  /** Whether to reverse profile dropdown arrow in header (default: false) */
  profileDropdownArrowReverse?: boolean;
  /** Explicit direction for header dropdown arrow ("down" | "up") */
  profileDropdownArrowDirection?: "down" | "up";

  /** Whether to show breadcrumbs in DashboardHeader (supports boolean or { mobile, desktop }) */
  showBreadcrumbs?: ResponsiveShow;
  /** Whether to show notifications in DashboardHeader (supports boolean or { mobile, desktop }) */
  showNotifications?: ResponsiveShow;
  /** Whether to show notifications in Sidebar (supports boolean or { mobile, desktop }) */
  sidebarShowNotifications?: ResponsiveShow;
  /** Unread notification badge count (forwarded to Sidebar and DashboardHeader) */
  notificationCount?: number;
  /** Callback when notification icon is clicked (forwarded to Sidebar and DashboardHeader) */
  onNotificationClick?: () => void;

  /** Whether to show settings in DashboardHeader (supports boolean or { mobile, desktop }) */
  showSettings?: ResponsiveShow;
  /** Whether to show settings in Sidebar (supports boolean or { mobile, desktop }) */
  sidebarShowSettings?: ResponsiveShow;
  /** Callback when settings icon is clicked (forwarded to Sidebar and DashboardHeader) */
  onSettingsClick?: () => void;

  /** Placement of quick action icons in sidebar ("above-profile" | "in-profile", default: "in-profile") */
  sidebarIconsPlacement?: "above-profile" | "in-profile";
  /** Custom action icons or buttons to display in sidebar */
  sidebarActions?: React.ReactNode;
  /** Whether to show the quick action / theme icons bar panel in sidebar (supports boolean or { mobile, desktop }) */
  showSidebarIcons?: ResponsiveShow;
  /** Alias for showSidebarIcons */
  sidebarShowIcons?: ResponsiveShow;
  /** Alias for showSidebarIcons */
  showSidebarIconPanel?: ResponsiveShow;
  /** Alias for showSidebarIcons */
  sidebarShowIconPanel?: ResponsiveShow;
  /** Whether to show the collapse/expand chevron button in sidebar header (supports boolean or { mobile, desktop }) */
  showCollapseButton?: ResponsiveShow;
  /** Alias for showCollapseButton */
  sidebarShowCollapseButton?: ResponsiveShow;
  /** Alias for showCollapseButton */
  collapsible?: ResponsiveShow;
  /** Alias for showCollapseButton */
  sidebarCollapsible?: ResponsiveShow;

  /** Whether to show profile in DashboardHeader (supports boolean or { mobile, desktop }) */
  showProfile?: ResponsiveShow;
  /** Explicit alias for showProfile in DashboardHeader */
  headerShowProfile?: ResponsiveShow;
  /** Explicit alias for showProfileSection in Sidebar */
  sidebarShowProfile?: ResponsiveShow;
  /** Explicit alias for showProfileSection in Sidebar */
  sidebarShowProfileSection?: ResponsiveShow;
  /** Whether to show menu button in DashboardHeader (supports boolean or { mobile, desktop }) */
  showMenuButton?: ResponsiveShow;

  /** Whether to show dark mode switch in DashboardHeader (default: false) */
  showDarkMode?: ResponsiveShow;
  /** Whether to show dark mode switch in Sidebar profile section */
  sidebarShowDarkMode?: ResponsiveShow;
  /** Callback when dark mode toggle is clicked */
  onDarkModeToggle?: () => void;
  /** Optional props to pass to NightModeSwitch */
  darkModeSwitchProps?: Partial<NightModeSwitchProps>;

  /** Props to customize DashboardHeader */
  dashboardHeaderProps?: DashboardHeaderProps;
  /** Whether to enable icon mode on mobile (sidebar stays visible at w-16 and expands via arrow opener) */
  mobileIconMode?: boolean;
  /** Alias for mobileIconMode */
  enableMobileIconMode?: boolean;
}

const DashboardLayout = React.forwardRef<HTMLDivElement, DashboardLayoutProps>(
  ({
    children,
    className,
    sidebarMenuItems,
    activeSidebarItem,
    breadcrumbs,
    onSidebarItemClick,
    showSearch,
    searchPlaceholder,
    onSearchChange,
    sidebarClassName,
    disableSidebarMargin,
    sidebarTitle,
    sidebarTitleLetter,
    sidebarLogo,
    sidebarHeaderClassName,
    profileButtonProps,
    logoutButtonProps,
    profileSectionProps,
    profileSectionExtra,
    name,
    email,
    avatarUrl,
    avatarFallback,
    showProfileSection = true,
    sidebarShowProfile,
    sidebarShowProfileSection,
    profileDropdownItems,
    profileDropdownProps,
    showProfileDropdown = true,
    showProfileDropdownArrow = true,
    sidebarProfileDropdownArrowReverse = true,
    sidebarProfileDropdownArrowDirection,
    profileDropdownArrowReverse = false,
    profileDropdownArrowDirection,
    showBreadcrumbs,
    showNotifications,
    sidebarShowNotifications,
    notificationCount,
    onNotificationClick,
    showSettings,
    sidebarShowSettings,
    onSettingsClick,
    sidebarIconsPlacement,
    sidebarActions,
    showSidebarIcons,
    sidebarShowIcons,
    showSidebarIconPanel,
    sidebarShowIconPanel,
    showCollapseButton,
    sidebarShowCollapseButton,
    collapsible,
    sidebarCollapsible,
    showProfile,
    headerShowProfile,
    showMenuButton,
    showDarkMode,
    sidebarShowDarkMode,
    onDarkModeToggle,
    darkModeSwitchProps,
    dashboardHeaderProps,
    mobileIconMode,
    enableMobileIconMode,
    ...props
  }, ref) => {
    const resolvedMobileIconMode = Boolean(mobileIconMode ?? enableMobileIconMode);

    const mergedProfileSectionProps: SidebarProfileSectionProps | undefined =
      profileSectionProps || name || email || avatarUrl || avatarFallback
        ? {
            ...profileSectionProps,
            ...(name !== undefined ? { name } : {}),
            ...(email !== undefined ? { email } : {}),
            ...(avatarUrl !== undefined ? { avatarUrl } : {}),
            ...(avatarFallback !== undefined ? { avatarFallback } : {}),
          }
        : undefined;

    const resolvedShowProfile =
      dashboardHeaderProps?.showProfile ??
      headerShowProfile ??
      (showProfile !== undefined
        ? showProfile
        : typeof showProfileSection === "object" &&
          showProfileSection?.mobile === true &&
          showProfileSection?.desktop === false
        ? { mobile: false, desktop: true }
        : true);

    const resolvedShowProfileSection =
      sidebarShowProfileSection ??
      sidebarShowProfile ??
      showProfileSection;

    const resolvedSidebarShowNotifications =
      sidebarShowNotifications !== undefined
        ? sidebarShowNotifications
        : typeof showNotifications === "object" &&
          showNotifications?.mobile === false &&
          showNotifications?.desktop === true
        ? { mobile: true, desktop: false }
        : undefined;

    const resolvedSidebarShowSettings =
      sidebarShowSettings !== undefined
        ? sidebarShowSettings
        : typeof showSettings === "object" &&
          showSettings?.mobile === false &&
          showSettings?.desktop === true
        ? { mobile: true, desktop: false }
        : undefined;

    const resolvedSidebarShowDarkMode =
      sidebarShowDarkMode !== undefined
        ? sidebarShowDarkMode
        : typeof showDarkMode === "object" &&
          showDarkMode?.mobile === false &&
          showDarkMode?.desktop === true
        ? { mobile: true, desktop: false }
        : undefined;

    const resolvedSidebarShowIcons =
      sidebarShowIconPanel ??
      sidebarShowIcons ??
      showSidebarIconPanel ??
      showSidebarIcons;

    const resolvedSidebarShowCollapseButton =
      sidebarShowCollapseButton ??
      showCollapseButton ??
      sidebarCollapsible ??
      collapsible;

    const { currentBreakpoint } = useBreakpoint();

    const [sidebarCollapsed, setSidebarCollapsed] = React.useState(() => {
      if (typeof window !== "undefined") {
        return window.innerWidth < 1024;
      }
      return true; // Default to mobile/hidden on SSR
    });

    React.useEffect(() => {
      if (typeof window !== "undefined") {
        setSidebarCollapsed(window.innerWidth < 1024);
      }
    }, [currentBreakpoint]);

    const toggleSidebar = () => {
      setSidebarCollapsed(prev => !prev);
    };

    return (
      <div ref={ref} className={cn("bg-gray-50 dark:bg-gray-900 w-full h-screen overflow-hidden", className)} {...props}>
        {/* Fixed Sidebar */}
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
          mobileIconMode={resolvedMobileIconMode}
          menuItems={sidebarMenuItems}
          activeItem={activeSidebarItem}
          onItemClick={(id) => {
            onSidebarItemClick?.(id);
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              setSidebarCollapsed(true);
            }
          }}
          className={cn(
            sidebarClassName,
            "max-lg:z-50"
          )}
          title={sidebarTitle}
          titleLetter={sidebarTitleLetter}
          logo={sidebarLogo}
          headerClassName={sidebarHeaderClassName}
          style={{
            zIndex: 50,
          }}
          profileButtonProps={profileButtonProps}
          logoutButtonProps={logoutButtonProps}
          profileSectionProps={mergedProfileSectionProps}
          profileSectionExtra={profileSectionExtra}
          showProfileSection={resolvedShowProfileSection}
          showDarkMode={resolvedSidebarShowDarkMode}
          showNotifications={resolvedSidebarShowNotifications}
          notificationCount={notificationCount}
          onNotificationClick={onNotificationClick}
          showSettings={resolvedSidebarShowSettings}
          onSettingsClick={onSettingsClick}
          sidebarIconsPlacement={sidebarIconsPlacement}
          sidebarActions={sidebarActions}
          showSidebarIcons={resolvedSidebarShowIcons}
          showSidebarIconPanel={resolvedSidebarShowIcons}
          showCollapseButton={resolvedSidebarShowCollapseButton}
          collapsible={resolvedSidebarShowCollapseButton}
          onDarkModeToggle={onDarkModeToggle}
          darkModeSwitchProps={darkModeSwitchProps}
          profileDropdownItems={profileDropdownItems}
          profileDropdownProps={profileDropdownProps}
          showProfileDropdown={showProfileDropdown}
          showProfileDropdownArrow={showProfileDropdownArrow}
          profileDropdownArrowReverse={
            sidebarProfileDropdownArrowReverse ?? true
          }
          profileDropdownArrowDirection={
            sidebarProfileDropdownArrowDirection
          }
        />

        {/* Fixed Header */}
        <DashboardHeader
          sidebarCollapsed={sidebarCollapsed}
          onMenuToggle={toggleSidebar}
          breadcrumbs={breadcrumbs}
          showSearch={showSearch}
          searchPlaceholder={searchPlaceholder}
          onSearchChange={onSearchChange}
          showBreadcrumbs={showBreadcrumbs}
          showNotifications={showNotifications}
          notificationCount={notificationCount}
          onNotificationClick={onNotificationClick}
          showSettings={showSettings}
          onSettingsClick={onSettingsClick}
          showProfile={resolvedShowProfile}
          showMenuButton={showMenuButton}
          profileSectionProps={mergedProfileSectionProps}
          name={mergedProfileSectionProps?.name}
          email={mergedProfileSectionProps?.email}
          avatarUrl={mergedProfileSectionProps?.avatarUrl || mergedProfileSectionProps?.avatar}
          avatarFallback={mergedProfileSectionProps?.avatarFallback}
          onProfileClick={
            profileButtonProps?.onClick
              ? () => profileButtonProps.onClick?.({} as any)
              : undefined
          }
          onLogoutClick={
            logoutButtonProps?.onLogout
              ? logoutButtonProps.onLogout
              : logoutButtonProps?.onClick
                ? () => logoutButtonProps.onClick?.({} as any)
                : undefined
          }
          profileDropdownItems={profileDropdownItems}
          profileDropdownProps={profileDropdownProps}
          showProfileDropdown={showProfileDropdown}
          showProfileDropdownArrow={showProfileDropdownArrow}
          profileDropdownArrowReverse={profileDropdownArrowReverse}
          profileDropdownArrowDirection={profileDropdownArrowDirection}
          {...(showDarkMode !== undefined ? { showDarkMode } : {})}
          {...(onDarkModeToggle !== undefined ? { onDarkModeToggle } : {})}
          {...(darkModeSwitchProps !== undefined ? { darkModeSwitchProps } : {})}
          {...dashboardHeaderProps}
          className={cn(
            "transition-all duration-300 ease-in-out",
            resolvedMobileIconMode
              ? (sidebarCollapsed
                  ? "left-16 w-[calc(100%-4rem)]"
                  : "left-0 w-full max-lg:left-0 max-lg:w-full lg:left-72 lg:w-[calc(100%-18rem)]")
              : cn(
                  "left-0 w-full max-lg:left-0 max-lg:w-full",
                  sidebarCollapsed ? "lg:left-16 lg:w-[calc(100%-4rem)]" : "lg:left-72 lg:w-[calc(100%-18rem)]"
                ),
            dashboardHeaderProps?.className
          )}
          style={{
            zIndex: 30,
            position: "fixed",
            top: 0,
            ...dashboardHeaderProps?.style
          }}
        />

        {/* Main Content Area (scrollable) */}
        <div
          className={cn(
            "relative h-full transition-all duration-300 ease-in-out",
            disableSidebarMargin ? "w-full" : (
              resolvedMobileIconMode
                ? (sidebarCollapsed
                    ? "ml-16 w-[calc(100%-4rem)]"
                    : "ml-0 w-full max-lg:ml-0 max-lg:w-full lg:ml-72 lg:w-[calc(100%-18rem)]")
                : cn(
                    "ml-0 w-full max-lg:ml-0 max-lg:w-full",
                    sidebarCollapsed ? "lg:ml-16 lg:w-[calc(100%-4rem)]" : "lg:ml-72 lg:w-[calc(100%-18rem)]"
                  )
            )
          )}
          style={{
            marginTop: "4.5rem", // Header height (py-4 + border)
            height: "calc(100vh - 4.5rem)",
            overflowY: "auto",
          }}
        >
          <main className="p-3 sm:p-4 md:p-6 lg:p-8 xl:p-10 w-full max-w-full min-w-0 overflow-x-hidden box-border">
            {children}
          </main>
        </div>

        {/* Mobile Overlay */}
        {!sidebarCollapsed && (
          <div
            className="fixed inset-0 bg-black/50 dark:bg-black/80 z-40 backdrop-blur-sm transition-opacity lg:hidden cursor-pointer"
            onClick={toggleSidebar}
            aria-label="Close sidebar overlay"
          />
        )}
      </div>
    );
  }
);

DashboardLayout.displayName = "DashboardLayout";

export { DashboardLayout, type DashboardLayoutProps };