import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopChrome } from './components/TopChrome';
import { ComputerView } from './components/ComputerView';
import { DirectoryView } from './components/DirectoryView';
import { ThemeSettingsModal } from './components/ThemeSettingsModal';
import { FilePreviewModal } from './components/FilePreviewModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  pickLocalDirectory,
  readDirectoryFromFileList,
} from './data/localFilesystem';
import type { LocalIndexResult } from './utils/localFsUtils';
import {
  createFolder,
  ejectPartition,
  emptyTrash,
  getDirectories,
  getDirectoryEntries,
  getDisks,
  getNetworkHosts,
  getRecentFiles,
  getTrashItems,
  mountPartition,
  moveToTrash,
  renameEntry,
  resetMockFilesystem,
  restoreFromTrash,
  searchEntries,
} from './data/mockFilesystem';
import type {
  BreadcrumbSegment,
  DiskPartition,
  FileEntry,
  LocationState,
  NetworkHost,
  SortDirection,
  SortField,
  TabState,
  ViewMode,
} from './types/fs';
import {
  filterEntries,
  formatItemCount,
  sortEntries,
} from './utils/fsUtils';
import {
  WALLPAPER_PRESETS,
  buildThemeVariables,
  loadThemeSettings,
  saveThemeSettings,
  type ResolvedTheme,
  type ThemeSettings,
} from './utils/themeUtils';

const COMPUTER_LOCATION: LocationState = {
  type: 'special',
  view: 'computer',
  path: 'computer://',
  label: 'Computer',
};

function createInitialTab(id = 'tab-1', location: LocationState = COMPUTER_LOCATION): TabState {
  return {
    id,
    location,
    history: [location],
    historyIndex: 0,
  };
}

interface ToastState {
  id: number;
  message: string;
  tone: 'neutral' | 'error';
  undoIds?: string[];
}

export default function App() {
  const [fsVersion, setFsVersion] = useState(0);
  const [directories, setDirectories] = useState<FileEntry[]>([]);
  const [disks, setDisks] = useState<DiskPartition[]>([]);
  const [trashItems, setTrashItems] = useState<FileEntry[]>([]);
  const [networkHosts, setNetworkHosts] = useState<NetworkHost[]>([]);
  const [activeEntries, setActiveEntries] = useState<FileEntry[]>([]);

  const [tabs, setTabs] = useState<TabState[]>([createInitialTab()]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [showHidden, setShowHidden] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showInspector, setShowInspector] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(loadThemeSettings);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [localIndex, setLocalIndex] = useState<LocalIndexResult | null>(null);
  const [previewEntry, setPreviewEntry] = useState<FileEntry | null>(null);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const searchInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const tabCounterRef = useRef(2);
  const toastTimerRef = useRef<number | null>(null);

  const isLocalMode = localIndex !== null;

  const bumpFs = useCallback(() => setFsVersion((v) => v + 1), []);

  const showToast = useCallback(
    (message: string, options?: { tone?: 'neutral' | 'error'; undoIds?: string[] }) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: Date.now(),
        message,
        tone: options?.tone ?? 'neutral',
        undoIds: options?.undoIds,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4200);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Follow system light/dark preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: ResolvedTheme =
    themeSettings.preference === 'system'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : themeSettings.preference;

  const activePreset = useMemo(
    () => WALLPAPER_PRESETS.find((p) => p.id === themeSettings.wallpaperId) ?? null,
    [themeSettings.wallpaperId],
  );
  const customWallpaperUrl =
    themeSettings.wallpaperId === 'custom' ? themeSettings.customWallpaperUrl : undefined;
  const hasWallpaper = Boolean(activePreset || customWallpaperUrl);

  // Apply CSS custom properties and persist theme settings
  useEffect(() => {
    const vars = buildThemeVariables(
      resolvedTheme,
      themeSettings.extractedAccent,
      themeSettings.syncWallpaperTint,
      hasWallpaper,
    );
    const root = document.documentElement;
    Object.entries(vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.classList.toggle('light', resolvedTheme === 'light');
    saveThemeSettings(themeSettings);
  }, [hasWallpaper, resolvedTheme, themeSettings]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId],
  );

  const isComputerRoot =
    activeTab.location.type === 'special' && activeTab.location.view === 'computer';
  const hasSearch = searchQuery.trim().length > 0;

  // Load core root data asynchronously from mockFilesystem.ts (Demo Mode only)
  useEffect(() => {
    if (isLocalMode) return;
    let cancelled = false;
    Promise.all([getDirectories(), getDisks(), getTrashItems(), getNetworkHosts()]).then(
      ([nextDirs, nextDisks, nextTrash, nextHosts]) => {
        if (cancelled) return;
        setDirectories(nextDirs);
        setDisks(nextDisks);
        setTrashItems(nextTrash);
        setNetworkHosts(nextHosts);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [fsVersion, isLocalMode]);

  // Effective directories, storage cards, and trash depending on active data source
  const effectiveDirectories = useMemo(() => {
    if (!localIndex) return directories;
    return localIndex.entries.filter(
      (e) => e.parentPath === localIndex.rootPath && e.kind === 'folder' && (showHidden || !e.isHidden),
    );
  }, [directories, localIndex, showHidden]);

  const effectiveDisks = useMemo(() => {
    if (!localIndex) return disks;
    return localIndex.storageCards;
  }, [disks, localIndex]);

  const effectiveTrashItems = useMemo(() => {
    if (isLocalMode) return [];
    return trashItems;
  }, [isLocalMode, trashItems]);

  // Load active view items from either Local PC index or mockFilesystem.ts
  useEffect(() => {
    let cancelled = false;

    async function loadActiveEntries() {
      if (localIndex) {
        if (hasSearch) {
          if (activeTab.location.type === 'special' && activeTab.location.view === 'trash') {
            if (!cancelled) setActiveEntries([]);
            return;
          }
          const matched = filterEntries(localIndex.entries, searchQuery, showHidden);
          if (!cancelled) setActiveEntries(matched);
          return;
        }

        if (activeTab.location.type === 'directory') {
          const children = localIndex.entries.filter(
            (e) => e.parentPath === activeTab.location.path,
          );
          if (!cancelled) setActiveEntries(filterEntries(children, '', showHidden));
          return;
        }

        if (activeTab.location.view === 'recent') {
          const recent = localIndex.entries
            .filter((e) => e.kind !== 'folder' && (showHidden || !e.isHidden))
            .sort((a, b) => new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime())
            .slice(0, 40);
          if (!cancelled) setActiveEntries(recent);
          return;
        }

        if (!cancelled) setActiveEntries([]);
        return;
      }

      if (hasSearch) {
        if (activeTab.location.type === 'special' && activeTab.location.view === 'trash') {
          const items = await getTrashItems();
          if (!cancelled) setActiveEntries(filterEntries(items, searchQuery, true));
          return;
        }
        const results = await searchEntries(searchQuery, showHidden);
        if (!cancelled) setActiveEntries(results);
        return;
      }

      if (activeTab.location.type === 'directory') {
        const raw = await getDirectoryEntries(activeTab.location.path);
        if (!cancelled) setActiveEntries(filterEntries(raw, '', showHidden));
        return;
      }

      if (activeTab.location.view === 'recent') {
        const recent = await getRecentFiles(30);
        if (!cancelled) setActiveEntries(recent);
        return;
      }

      if (activeTab.location.view === 'trash') {
        const trash = await getTrashItems();
        if (!cancelled) setActiveEntries(trash);
        return;
      }

      if (!cancelled) setActiveEntries([]);
    }

    void loadActiveEntries();
    return () => {
      cancelled = true;
    };
  }, [activeTab.location, fsVersion, hasSearch, localIndex, searchQuery, showHidden]);

  const displayedEntries = useMemo(
    () => sortEntries(activeEntries, sortField, sortDirection),
    [activeEntries, sortField, sortDirection],
  );

  const navigateTo = useCallback(
    (nextLocation: LocationState) => {
      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.id !== activeTabId) return tab;
          if (tab.location.path === nextLocation.path) return tab;
          const sliced = tab.history.slice(0, tab.historyIndex + 1);
          return {
            ...tab,
            location: nextLocation,
            history: [...sliced, nextLocation],
            historyIndex: sliced.length,
          };
        }),
      );
      setSelectedIds([]);
      setSearchQuery('');
      setMobileDrawerOpen(false);
    },
    [activeTabId],
  );

  const handleBack = useCallback(() => {
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeTabId || tab.historyIndex <= 0) return tab;
        const nextIndex = tab.historyIndex - 1;
        return {
          ...tab,
          location: tab.history[nextIndex],
          historyIndex: nextIndex,
        };
      }),
    );
    setSelectedIds([]);
    setSearchQuery('');
  }, [activeTabId]);

  const handleForward = useCallback(() => {
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeTabId || tab.historyIndex >= tab.history.length - 1) return tab;
        const nextIndex = tab.historyIndex + 1;
        return {
          ...tab,
          location: tab.history[nextIndex],
          historyIndex: nextIndex,
        };
      }),
    );
    setSelectedIds([]);
    setSearchQuery('');
  }, [activeTabId]);

  const handleAddTab = useCallback(() => {
    const id = `tab-${tabCounterRef.current++}`;
    const newTab = createInitialTab(id, COMPUTER_LOCATION);
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(id);
    setSelectedIds([]);
    setSearchQuery('');
  }, []);

  const handleCloseTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        if (prev.length <= 1) return prev;
        const idx = prev.findIndex((t) => t.id === tabId);
        const remaining = prev.filter((t) => t.id !== tabId);
        if (activeTabId === tabId) {
          const fallback = remaining[Math.max(0, idx - 1)] ?? remaining[0];
          setActiveTabId(fallback.id);
        }
        return remaining;
      });
      setSelectedIds([]);
    },
    [activeTabId],
  );

  const handleNavigateBreadcrumb = useCallback(
    (segment: BreadcrumbSegment) => {
      if (segment.isSpecial && segment.specialView) {
        navigateTo({
          type: 'special',
          view: segment.specialView,
          path: segment.path,
          label: segment.label,
        });
      } else {
        navigateTo({
          type: 'directory',
          path: segment.path,
          label: segment.label,
        });
      }
    },
    [navigateTo],
  );

  const handleOpenDirectoryEntry = useCallback(
    (entry: FileEntry) => {
      if (entry.kind === 'folder') {
        navigateTo({
          type: 'directory',
          path: entry.path,
          label: entry.name,
        });
        return;
      }
      if (localIndex && localIndex.fileMap.has(entry.id)) {
        setPreviewEntry(entry);
      }
    },
    [localIndex, navigateTo],
  );

  const applyLoadedLocalIndex = useCallback(
    (index: LocalIndexResult, truncated: boolean) => {
      setLocalIndex(index);
      setPreviewEntry(null);
      setTabs([createInitialTab('tab-1', COMPUTER_LOCATION)]);
      setActiveTabId('tab-1');
      setSelectedIds([]);
      setSearchQuery('');
      setMobileDrawerOpen(false);
      const countText = index.totalFiles === 1 ? '1 file' : `${index.totalFiles} files`;
      showToast(
        truncated
          ? `Loaded first ${countText} from "${index.rootLabel}" (read-only)`
          : `Loaded ${countText} from "${index.rootLabel}" (read-only)`,
      );
    },
    [showToast],
  );

  const handleOpenLocalFolder = useCallback(async () => {
    const result = await pickLocalDirectory();
    if (result.status === 'loaded') {
      applyLoadedLocalIndex(result.index, result.truncated);
    } else if (result.status === 'fallback-needed') {
      folderInputRef.current?.click();
    }
  }, [applyLoadedLocalIndex]);

  const handleFallbackFolderSelected = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;
      const { index, truncated } = readDirectoryFromFileList(files);
      applyLoadedLocalIndex(index, truncated);
      e.target.value = '';
    },
    [applyLoadedLocalIndex],
  );

  const handleDisconnectLocalFolder = useCallback(() => {
    setLocalIndex(null);
    setPreviewEntry(null);
    setTabs([createInitialTab('tab-1', COMPUTER_LOCATION)]);
    setActiveTabId('tab-1');
    setSelectedIds([]);
    setSearchQuery('');
    showToast('Switched back to demo data');
  }, [showToast]);

  const handleOpenDisk = useCallback(
    (disk: DiskPartition) => {
      navigateTo({
        type: 'directory',
        path: disk.mountPath,
        label: disk.name,
      });
    },
    [navigateTo],
  );

  const handleNewFolder = useCallback(async () => {
    if (activeTab.location.type !== 'directory') return;
    const result = await createFolder(activeTab.location.path);
    if (result.ok) {
      bumpFs();
      if (result.data) setSelectedIds([result.data.id]);
      showToast(result.message ?? 'Folder created');
    } else {
      showToast(result.message ?? 'Could not create folder', { tone: 'error' });
    }
  }, [activeTab.location, bumpFs, showToast]);

  const handleRenameEntry = useCallback(
    async (id: string, newName: string) => {
      const result = await renameEntry(id, newName);
      if (result.ok) {
        bumpFs();
        showToast(result.message ?? 'Item renamed');
      } else {
        showToast(result.message ?? 'Rename failed', { tone: 'error' });
      }
    },
    [bumpFs, showToast],
  );

  const handleMoveToTrash = useCallback(
    async (ids: string[]) => {
      const result = await moveToTrash(ids);
      if (result.ok) {
        bumpFs();
        setSelectedIds([]);
        const undoIds = result.data?.map((item) => item.id);
        showToast(result.message ?? 'Moved to Trash', { undoIds });
      } else {
        showToast(result.message ?? 'Action blocked', { tone: 'error' });
      }
    },
    [bumpFs, showToast],
  );

  const handleRestoreFromTrash = useCallback(
    async (ids: string[]) => {
      const result = await restoreFromTrash(ids);
      if (result.ok) {
        bumpFs();
        setSelectedIds([]);
        showToast(result.message ?? 'Restored from Trash');
      } else {
        showToast(result.message ?? 'Restore failed', { tone: 'error' });
      }
    },
    [bumpFs, showToast],
  );

  const handleEmptyTrash = useCallback(async () => {
    const result = await emptyTrash();
    if (result.ok) {
      bumpFs();
      setSelectedIds([]);
      showToast(result.message ?? 'Simulated Trash emptied');
    }
  }, [bumpFs, showToast]);

  const handleEjectPartition = useCallback(
    async (partitionId: string) => {
      const target = disks.find((d) => d.id === partitionId);
      const result = await ejectPartition(partitionId);
      if (result.ok) {
        bumpFs();
        showToast(result.message ?? 'Drive ejected');
        if (
          target &&
          activeTab.location.type === 'directory' &&
          (activeTab.location.path === target.mountPath ||
            activeTab.location.path.startsWith(`${target.mountPath}/`))
        ) {
          navigateTo(COMPUTER_LOCATION);
        }
      } else {
        showToast(result.message ?? 'Could not eject drive', { tone: 'error' });
      }
    },
    [activeTab.location, bumpFs, disks, navigateTo, showToast],
  );

  const handleMountPartition = useCallback(
    async (partitionId: string) => {
      const result = await mountPartition(partitionId);
      if (result.ok) {
        bumpFs();
        showToast(result.message ?? 'Drive mounted');
      }
    },
    [bumpFs, showToast],
  );

  const handleResetDemoData = useCallback(async () => {
    await resetMockFilesystem();
    bumpFs();
    setTabs([createInitialTab()]);
    setActiveTabId('tab-1');
    setSelectedIds([]);
    setSearchQuery('');
    showToast('Demo filesystem reset');
  }, [bumpFs, showToast]);

  const handleChangeSort = useCallback(
    (field: SortField) => {
      if (field === sortField) {
        setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortField(field);
        setSortDirection('asc');
      }
    },
    [sortField],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (e.key === 'Escape') {
        if (themeModalOpen) {
          setThemeModalOpen(false);
        } else if (searchQuery) {
          setSearchQuery('');
        } else {
          setSelectedIds([]);
        }
        return;
      }

      if (
        !isLocalMode &&
        !isTyping &&
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedIds.length > 0 &&
        !(activeTab.location.type === 'special' && activeTab.location.view === 'trash') &&
        !(activeTab.location.type === 'special' && activeTab.location.view === 'computer')
      ) {
        e.preventDefault();
        void handleMoveToTrash(selectedIds);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab.location, handleMoveToTrash, isLocalMode, searchQuery, selectedIds, themeModalOpen]);

  const footerItemCount = useMemo(() => {
    if (isComputerRoot && !hasSearch) {
      return effectiveDirectories.length + effectiveDisks.length;
    }
    if (activeTab.location.type === 'special' && activeTab.location.view === 'network' && !hasSearch) {
      return isLocalMode ? 0 : networkHosts.length;
    }
    return displayedEntries.length;
  }, [
    activeTab.location,
    displayedEntries.length,
    effectiveDirectories.length,
    effectiveDisks.length,
    hasSearch,
    isComputerRoot,
    isLocalMode,
    networkHosts.length,
  ]);

  // Keep mobile drawer closed on initial load or when crossing breakpoint
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      if (mq.matches) {
        setMobileDrawerOpen(false);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleToggleSidebar = useCallback(() => {
    if (window.innerWidth < 1024) {
      setMobileDrawerOpen((prev) => !prev);
    } else {
      setDesktopSidebarOpen((prev) => !prev);
    }
  }, []);

  return (
    <div
      className="theme-surface relative flex h-full w-full overflow-hidden"
      style={{
        backgroundColor: hasWallpaper
          ? resolvedTheme === 'dark'
            ? '#121316'
            : '#e8ecf2'
          : 'var(--bg-surface)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Blurred wallpaper backdrop for subtle glass tinting */}
      {hasWallpaper && (
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          {customWallpaperUrl ? (
            <img
              src={customWallpaperUrl}
              alt=""
              className="h-full w-full scale-105 object-cover blur-md"
            />
          ) : activePreset ? (
            <div
              className="h-full w-full scale-105 blur-md"
              style={{ background: activePreset.cssBackground }}
            />
          ) : null}
          <div
            className="absolute inset-0 transition-colors duration-200"
            style={{
              backgroundColor:
                resolvedTheme === 'dark' ? 'rgba(12, 14, 18, 0.28)' : 'rgba(244, 246, 250, 0.36)',
            }}
          />
        </div>
      )}

      <div className="relative z-10 flex h-full w-full overflow-hidden">
        <Sidebar
          activeLocation={activeTab.location}
          partitions={effectiveDisks}
          trashCount={effectiveTrashItems.length}
          desktopOpen={desktopSidebarOpen}
          mobileOpen={mobileDrawerOpen}
          isLocalMode={isLocalMode}
          localDownloadsPath={localIndex?.downloadsPath}
          localDesktopPath={localIndex?.desktopPath}
          onToggleDesktop={() => setDesktopSidebarOpen((prev) => !prev)}
          onCloseMobile={() => setMobileDrawerOpen(false)}
          onNavigate={navigateTo}
          onEjectPartition={(id) => void handleEjectPartition(id)}
          onMountPartition={(id) => void handleMountPartition(id)}
        />

        <div
          className="theme-surface flex min-w-0 flex-1 flex-col backdrop-blur-xl"
          style={{ backgroundColor: 'var(--bg-surface)' }}
        >
          <TopChrome
            tabs={tabs}
            activeTabId={activeTabId}
            activeTab={activeTab}
            partitions={effectiveDisks}
            sidebarOpen={desktopSidebarOpen}
            searchQuery={searchQuery}
            viewMode={viewMode}
            showHidden={showHidden}
            searchInputRef={searchInputRef}
            onToggleSidebar={handleToggleSidebar}
            onSelectTab={(id) => {
              setActiveTabId(id);
              setSelectedIds([]);
            }}
            onAddTab={handleAddTab}
            onCloseTab={handleCloseTab}
            onBack={handleBack}
            onForward={handleForward}
            onNavigateBreadcrumb={handleNavigateBreadcrumb}
            onSearchChange={setSearchQuery}
            onNewFolder={() => void handleNewFolder()}
            onToggleViewMode={setViewMode}
            onToggleHidden={() => setShowHidden((prev) => !prev)}
            onOpenThemeSettings={() => setThemeModalOpen(true)}
            onResetDemoData={() => void handleResetDemoData()}
            isLocalMode={isLocalMode}
            onOpenLocalFolder={() => void handleOpenLocalFolder()}
            onDisconnectLocalFolder={handleDisconnectLocalFolder}
          />

          <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            {isComputerRoot && !hasSearch ? (
              <div className="fm-scroll flex-1 overflow-y-auto">
                <ComputerView
                  directories={effectiveDirectories}
                  disks={effectiveDisks}
                  searchQuery={searchQuery}
                  isLocalMode={isLocalMode}
                  localRootLabel={localIndex?.rootLabel}
                  onOpenDirectory={handleOpenDirectoryEntry}
                  onOpenDisk={handleOpenDisk}
                  onMountDisk={(id) => void handleMountPartition(id)}
                  onClearSearch={() => setSearchQuery('')}
                  onOpenLocalFolder={() => void handleOpenLocalFolder()}
                  onDisconnectLocalFolder={handleDisconnectLocalFolder}
                />
              </div>
            ) : (
              <DirectoryView
                mode={
                  hasSearch
                    ? activeTab.location.view === 'trash'
                      ? 'trash'
                      : 'computer'
                    : activeTab.location.type === 'directory'
                      ? 'directory'
                      : (activeTab.location.view ?? 'computer')
                }
                title={activeTab.location.label}
                entries={displayedEntries}
                networkHosts={isLocalMode ? [] : networkHosts}
                selectedIds={selectedIds}
                viewMode={viewMode}
                sortField={sortField}
                sortDirection={sortDirection}
                searchQuery={searchQuery}
                showInspector={showInspector}
                onSelectIds={setSelectedIds}
                onOpenEntry={handleOpenDirectoryEntry}
                onChangeViewMode={setViewMode}
                onChangeSort={handleChangeSort}
                onToggleInspector={() => setShowInspector((prev) => !prev)}
                onNewFolder={() => void handleNewFolder()}
                onRenameEntry={(id, name) => void handleRenameEntry(id, name)}
                onMoveToTrash={(ids) => void handleMoveToTrash(ids)}
                onRestoreFromTrash={(ids) => void handleRestoreFromTrash(ids)}
                onEmptyTrash={() => void handleEmptyTrash()}
                onClearSearch={() => setSearchQuery('')}
                readOnlyLocal={isLocalMode}
              />
            )}

            {/* Action feedback toast with Undo for safe Trash moves */}
            {toast && (
              <div
                role="status"
                aria-live="polite"
                className="theme-surface absolute bottom-4 right-5 z-30 flex items-center gap-3 rounded-xl border px-4 py-2.5 text-[13px] shadow-2xl backdrop-blur-xl"
                style={
                  toast.tone === 'error'
                    ? {
                        borderColor: 'rgba(244, 63, 94, 0.35)',
                        backgroundColor:
                          resolvedTheme === 'dark'
                            ? 'rgba(56, 26, 34, 0.96)'
                            : 'rgba(255, 241, 242, 0.98)',
                        color: resolvedTheme === 'dark' ? '#ffe4e6' : '#881337',
                      }
                    : {
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-menu)',
                        color: 'var(--text-primary)',
                      }
                }
              >
                <span>{toast.message}</span>
                {toast.undoIds && toast.undoIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      void handleRestoreFromTrash(toast.undoIds!);
                      setToast(null);
                    }}
                    className="rounded-md px-2.5 py-1 text-[12px] font-medium transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--accent-color)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    Undo
                  </button>
                )}
              </div>
            )}
          </main>

          {/* Bottom centered status bar matching screenshot */}
          <footer
            className="theme-surface flex h-[28px] shrink-0 items-center justify-center border-t px-4 text-[12px] tabular-nums backdrop-blur-xl"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-footer)',
              color: 'var(--text-secondary)',
            }}
          >
            <span>{formatItemCount(footerItemCount)}</span>
          </footer>
        </div>
      </div>

      {/* Universal directory picker fallback (works inside sandboxed iframes & all browsers) */}
      <input
        ref={folderInputRef}
        type="file"
        multiple
        onChange={handleFallbackFolderSelected}
        className="hidden"
        aria-label="Choose a local folder from your computer"
        {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
      />

      <ThemeSettingsModal
        open={themeModalOpen}
        settings={themeSettings}
        resolvedTheme={resolvedTheme}
        onClose={() => setThemeModalOpen(false)}
        onUpdateSettings={setThemeSettings}
      />

      <FilePreviewModal
        entry={previewEntry}
        file={previewEntry && localIndex ? localIndex.fileMap.get(previewEntry.id) ?? null : null}
        onClose={() => setPreviewEntry(null)}
      />

      <OfflineIndicator />
    </div>
  );
}
