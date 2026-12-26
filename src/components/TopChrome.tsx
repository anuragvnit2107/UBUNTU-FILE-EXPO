import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Monitor,
  Plus,
  Search,
  Menu,
  X,
  PanelLeft,
  FolderPlus,
  LayoutGrid,
  List,
  Eye,
  EyeOff,
  RotateCcw,
  Maximize2,
  Minimize2,
  Palette,
  FolderOpen,
} from 'lucide-react';
import type {
  BreadcrumbSegment,
  DiskPartition,
  TabState,
  ViewMode,
} from '../types/fs';
import { buildBreadcrumbs } from '../utils/fsUtils';
import { AppLogoIcon } from './Icons';
import { PWAInstallButton } from './PWAInstallButton';

interface TopChromeProps {
  tabs: TabState[];
  activeTabId: string;
  activeTab: TabState;
  partitions: DiskPartition[];
  sidebarOpen: boolean;
  searchQuery: string;
  viewMode: ViewMode;
  showHidden: boolean;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onToggleSidebar: () => void;
  onSelectTab: (tabId: string) => void;
  onAddTab: () => void;
  onCloseTab: (tabId: string) => void;
  onBack: () => void;
  onForward: () => void;
  onNavigateBreadcrumb: (segment: BreadcrumbSegment) => void;
  onSearchChange: (q: string) => void;
  onNewFolder: () => void;
  onToggleViewMode: (mode: ViewMode) => void;
  onToggleHidden: () => void;
  onOpenThemeSettings: () => void;
  onResetDemoData: () => void;
  isLocalMode?: boolean;
  onOpenLocalFolder: () => void;
  onDisconnectLocalFolder: () => void;
}

export function TopChrome({
  tabs,
  activeTabId,
  activeTab,
  partitions,
  sidebarOpen,
  searchQuery,
  viewMode,
  showHidden,
  searchInputRef,
  onToggleSidebar,
  onSelectTab,
  onAddTab,
  onCloseTab,
  onBack,
  onForward,
  onNavigateBreadcrumb,
  onSearchChange,
  onNewFolder,
  onToggleViewMode,
  onToggleHidden,
  onOpenThemeSettings,
  onResetDemoData,
  isLocalMode = false,
  onOpenLocalFolder,
  onDisconnectLocalFolder,
}: TopChromeProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.history.length - 1;
  const breadcrumbs = buildBreadcrumbs(activeTab.location, partitions);
  const isDirectoryView = activeTab.location.type === 'directory';

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));

    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <header
      className="theme-surface shrink-0 border-b backdrop-blur-xl"
      style={{
        backgroundColor: 'var(--bg-topbar)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Row 1: Tab strip */}
      <div
        className="flex h-[44px] items-center justify-between border-b pr-2"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex h-full min-w-0 flex-1 items-center">
          {/* Show logo + sidebar toggle here when sidebar is collapsed or on mobile */}
          <div
            className={`flex shrink-0 items-center gap-2 px-3 ${
              sidebarOpen ? 'lg:hidden' : 'flex'
            }`}
          >
            <AppLogoIcon className="h-5 w-5" />
            <button
              type="button"
              onClick={onToggleSidebar}
              className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)]"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Toggle sidebar"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
          </div>

          {/* Open Tabs */}
          <div
            role="tablist"
            aria-label="Open tabs"
            className="no-scrollbar flex h-full min-w-0 flex-1 items-center overflow-x-auto"
          >
            {tabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              return (
                <div
                  key={tab.id}
                  className="group relative flex h-full min-w-[104px] max-w-[220px] shrink-0 items-center border-r transition-colors sm:min-w-[132px]"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: isActive ? 'var(--bg-tab-active)' : 'var(--bg-tab-inactive)',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onSelectTab(tab.id)}
                    className="flex h-full min-w-0 flex-1 items-center justify-center gap-2 px-4 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-hover)]"
                  >
                    {isActive && (
                      <span
                        className="h-[6px] w-[6px] shrink-0 rounded-[1.5px]"
                        style={{ backgroundColor: 'var(--accent-color)' }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate whitespace-nowrap">{tab.location.label}</span>
                  </button>
                  {tabs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseTab(tab.id);
                      }}
                      className="mr-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded opacity-70 transition-all hover:bg-[var(--bg-sidebar-hover)] group-hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)]"
                      style={{ color: 'var(--text-muted)' }}
                      aria-label={`Close tab ${tab.location.label}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={onAddTab}
              className="flex h-full w-10 shrink-0 items-center justify-center transition-colors hover:bg-[var(--bg-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-hover)]"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="New tab"
              title="Open new tab"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right utility actions */}
        <div className="relative flex shrink-0 items-center gap-1" ref={menuRef}>
          <PWAInstallButton />

          <button
            type="button"
            onClick={onOpenLocalFolder}
            className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)]"
            style={{ color: isLocalMode ? 'var(--accent-color)' : 'var(--text-secondary)' }}
            aria-label="Open local folder"
            title={isLocalMode ? 'Change local PC folder' : 'Open local PC folder'}
          >
            <FolderOpen className="h-[16px] w-[16px]" />
          </button>

          <button
            type="button"
            onClick={onOpenThemeSettings}
            className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)]"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Theme settings"
            title="Theme & Wallpaper"
          >
            <Palette className="h-[16px] w-[16px]" />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)]"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            title="Menu"
          >
            <Menu className="h-[17px] w-[17px]" />
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="hidden h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)] sm:flex"
            style={{ color: 'var(--text-secondary)' }}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="File manager menu"
              className="absolute right-0 top-[38px] z-50 w-56 rounded-xl border p-1.5 shadow-2xl backdrop-blur-xl"
              style={{
                backgroundColor: 'var(--bg-menu)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenLocalFolder();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition-colors hover:bg-[var(--bg-sidebar-hover)]"
              >
                <FolderOpen className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} />
                <span>{isLocalMode ? 'Change Local Folder…' : 'Open Local Folder…'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenThemeSettings();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition-colors hover:bg-[var(--bg-sidebar-hover)]"
              >
                <Palette className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} />
                <span>Theme &amp; Wallpaper</span>
              </button>

              {!isLocalMode && (
                <button
                  type="button"
                  role="menuitem"
                  disabled={!isDirectoryView}
                  onClick={() => {
                    setMenuOpen(false);
                    onNewFolder();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition-colors hover:bg-[var(--bg-sidebar-hover)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FolderPlus className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} />
                  <span>New Folder</span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onToggleViewMode(viewMode === 'grid' ? 'list' : 'grid');
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition-colors hover:bg-[var(--bg-sidebar-hover)]"
              >
                {viewMode === 'grid' ? (
                  <>
                    <List className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} />
                    <span>Switch to List View</span>
                  </>
                ) : (
                  <>
                    <LayoutGrid className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} />
                    <span>Switch to Grid View</span>
                  </>
                )}
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onToggleHidden();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition-colors hover:bg-[var(--bg-sidebar-hover)]"
              >
                {showHidden ? (
                  <>
                    <EyeOff className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} />
                    <span>Hide Dotfiles</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} />
                    <span>Show Hidden Files</span>
                  </>
                )}
              </button>

              <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  if (isLocalMode) {
                    onDisconnectLocalFolder();
                  } else {
                    onResetDemoData();
                  }
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition-colors hover:bg-[var(--accent-soft)]"
                style={{ color: 'var(--accent-soft-text)' }}
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isLocalMode ? 'Switch to Demo Data' : 'Reset Demo Data'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Back/Forward, Breadcrumb path bar, Search */}
      <div className="flex h-[48px] items-center justify-between gap-3 px-3 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={onBack}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-sidebar-hover)] disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)]"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Go back"
            title="Back"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={!canGoForward}
            onClick={onForward}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-sidebar-hover)] disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)]"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Go forward"
            title="Forward"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {/* Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="no-scrollbar ml-1 flex min-w-0 items-center gap-1 overflow-x-auto text-[13.5px]"
          >
            {breadcrumbs.map((segment, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              const isComputerRoot = segment.specialView === 'computer';
              return (
                <React.Fragment key={`${segment.path}-${idx}`}>
                  {idx > 0 && (
                    <ChevronRight
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                      aria-hidden="true"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigateBreadcrumb(segment)}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 transition-colors hover:bg-[var(--bg-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)] ${
                      isLast ? 'font-medium' : ''
                    }`}
                    style={{ color: isLast ? 'var(--text-primary)' : 'var(--text-muted)' }}
                    aria-current={isLast ? 'page' : undefined}
                    title={segment.label}
                  >
                    {isComputerRoot && idx === 0 && (
                      <Monitor className="h-[15px] w-[15px] shrink-0" />
                    )}
                    {!isComputerRoot || breadcrumbs.length === 1 ? (
                      <span className={isComputerRoot && breadcrumbs.length === 1 ? 'sr-only' : ''}>
                        {segment.label}
                      </span>
                    ) : null}
                  </button>
                </React.Fragment>
              );
            })}
          </nav>
        </div>

        {/* Search input matching screenshot pill shape */}
        <div className="relative w-[140px] shrink-0 sm:w-[215px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-[15px] w-[15px] -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            aria-label="Search files and disks"
            className="theme-surface h-[34px] w-full rounded-[10px] border pl-9 pr-7 text-[13px] transition-colors placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-color)]"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full hover:bg-[var(--bg-sidebar-hover)]"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
