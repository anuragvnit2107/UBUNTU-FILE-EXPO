import {
  Clock,
  ArrowDownCircle,
  Monitor,
  Trash2,
  HardDrive,
  Usb,
  Globe,
  PanelLeft,
  X,
} from 'lucide-react';
import type { DiskPartition, LocationState } from '../types/fs';
import { HOME_ROOT } from '../data/mockFilesystem';
import { AppLogoIcon, EjectIcon } from './Icons';

interface SidebarProps {
  activeLocation: LocationState;
  partitions: DiskPartition[];
  trashCount: number;
  desktopOpen: boolean;
  mobileOpen: boolean;
  isLocalMode?: boolean;
  localDownloadsPath?: string;
  localDesktopPath?: string;
  onToggleDesktop: () => void;
  onCloseMobile: () => void;
  onNavigate: (location: LocationState) => void;
  onEjectPartition: (partitionId: string) => void;
  onMountPartition: (partitionId: string) => void;
}

export function Sidebar({
  activeLocation,
  partitions,
  trashCount,
  desktopOpen,
  mobileOpen,
  isLocalMode = false,
  localDownloadsPath,
  localDesktopPath,
  onToggleDesktop,
  onCloseMobile,
  onNavigate,
  onEjectPartition,
  onMountPartition,
}: SidebarProps) {
  const isSpecialActive = (view: LocationState['view']) =>
    activeLocation.type === 'special' && activeLocation.view === view;

  const isPathActive = (path: string) =>
    activeLocation.type === 'directory' && activeLocation.path === path;

  const getItemStyle = (active: boolean) =>
    active
      ? {
          background: 'var(--accent-gradient)',
          boxShadow: 'var(--accent-shadow)',
          color: 'var(--accent-text)',
        }
      : { color: 'var(--text-primary)' };

  const itemClasses = (active: boolean) =>
    `group flex w-full items-center gap-2.5 rounded-[9px] px-3 py-[8px] text-left text-[13.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)] ${
      active ? '' : 'hover:bg-[var(--bg-sidebar-hover)]'
    }`;

  const content = (
    <aside
      aria-label="File Manager Sidebar"
      className="theme-surface flex h-full w-[228px] shrink-0 flex-col border-r backdrop-blur-xl select-none"
      style={{
        borderColor: 'var(--border-sidebar)',
        background:
          'linear-gradient(180deg, var(--bg-sidebar-top) 0%, var(--bg-sidebar-mid) 42%, var(--bg-sidebar-bot) 100%)',
      }}
    >
      {/* Top logo & sidebar collapse toggle aligned with tab strip */}
      <div className="flex h-[44px] shrink-0 items-center justify-between px-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              onNavigate({
                type: 'special',
                view: 'computer',
                path: 'computer://',
                label: 'Computer',
              })
            }
            className="flex items-center justify-center rounded-md p-0.5 transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)]"
            aria-label="Go to Computer home"
            title="DeepDesk Files"
          >
            <AppLogoIcon className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={onToggleDesktop}
            className="hidden h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)] lg:flex"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Toggle sidebar"
            title="Toggle sidebar"
          >
            <PanelLeft className="h-[17px] w-[17px]" />
          </button>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-sidebar-hover)] lg:hidden"
          style={{ color: 'var(--text-secondary)' }}
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation sections */}
      <nav className="fm-scroll flex flex-1 flex-col overflow-y-auto px-2.5 pb-4 pt-1.5" aria-label="Locations">
        {/* Quick access */}
        <section aria-labelledby="sidebar-quick-access" className="mb-4">
          <h2
            id="sidebar-quick-access"
            className="mb-1.5 px-2.5 text-[12px] font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            Quick access
          </h2>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  type: 'special',
                  view: 'recent',
                  path: 'recent://',
                  label: 'Recent',
                })
              }
              className={itemClasses(isSpecialActive('recent'))}
              style={getItemStyle(isSpecialActive('recent'))}
            >
              <Clock className="h-[16px] w-[16px] shrink-0 opacity-85" />
              <span className="truncate whitespace-nowrap">Recent</span>
            </button>

            {(!isLocalMode || localDownloadsPath) && (
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    type: 'directory',
                    path: localDownloadsPath ?? `${HOME_ROOT}/Downloads`,
                    label: 'Downloads',
                  })
                }
                className={itemClasses(isPathActive(localDownloadsPath ?? `${HOME_ROOT}/Downloads`))}
                style={getItemStyle(isPathActive(localDownloadsPath ?? `${HOME_ROOT}/Downloads`))}
              >
                <ArrowDownCircle className="h-[16px] w-[16px] shrink-0 opacity-85" />
                <span className="truncate whitespace-nowrap">Downloads</span>
              </button>
            )}

            {(!isLocalMode || localDesktopPath) && (
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    type: 'directory',
                    path: localDesktopPath ?? `${HOME_ROOT}/Desktop`,
                    label: 'Desktop',
                  })
                }
                className={itemClasses(isPathActive(localDesktopPath ?? `${HOME_ROOT}/Desktop`))}
                style={getItemStyle(isPathActive(localDesktopPath ?? `${HOME_ROOT}/Desktop`))}
              >
                <Monitor className="h-[16px] w-[16px] shrink-0 opacity-85" />
                <span className="truncate whitespace-nowrap">Desktop</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                onNavigate({
                  type: 'special',
                  view: 'trash',
                  path: 'trash://',
                  label: 'Trash',
                })
              }
              className={itemClasses(isSpecialActive('trash'))}
              style={getItemStyle(isSpecialActive('trash'))}
            >
              <Trash2 className="h-[16px] w-[16px] shrink-0 opacity-85" />
              <span className="flex-1 truncate whitespace-nowrap">Trash</span>
              {trashCount > 0 && (
                <span
                  className="text-[11px] tabular-nums"
                  style={{
                    color: isSpecialActive('trash') ? 'var(--accent-text)' : 'var(--text-muted)',
                  }}
                >
                  {trashCount}
                </span>
              )}
            </button>
          </div>
        </section>

        {/* Partitions / Local Folder */}
        <section aria-labelledby="sidebar-partitions" className="mb-4">
          <h2
            id="sidebar-partitions"
            className="mb-1.5 px-2.5 text-[12px] font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            {isLocalMode ? 'Local Folder' : 'Partitions'}
          </h2>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  type: 'special',
                  view: 'computer',
                  path: 'computer://',
                  label: 'Computer',
                })
              }
              className={itemClasses(isSpecialActive('computer'))}
              style={getItemStyle(isSpecialActive('computer'))}
            >
              <Monitor className="h-[16px] w-[16px] shrink-0 opacity-90" />
              <span className="truncate whitespace-nowrap">Computer</span>
            </button>

            {partitions.map((partition) => {
              const active = isPathActive(partition.mountPath);
              const isUsb = partition.iconKind === 'usb';
              return (
                <div
                  key={partition.id}
                  className={`group flex items-center rounded-[9px] transition-colors duration-150 ${
                    active ? '' : 'hover:bg-[var(--bg-sidebar-hover)]'
                  }`}
                  style={
                    active
                      ? {
                          background: 'var(--accent-gradient)',
                          boxShadow: 'var(--accent-shadow)',
                          color: 'var(--accent-text)',
                        }
                      : undefined
                  }
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!partition.isMounted) {
                        onMountPartition(partition.id);
                      }
                      onNavigate({
                        type: 'directory',
                        path: partition.mountPath,
                        label: partition.name,
                      });
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-left text-[13.5px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)]"
                    style={{
                      color: active
                        ? 'var(--accent-text)'
                        : partition.isMounted
                          ? 'var(--text-primary)'
                          : 'var(--text-muted)',
                    }}
                    title={
                      partition.isMounted
                        ? partition.name
                        : `${partition.name} (Ejected — click to mount)`
                    }
                  >
                    {isUsb ? (
                      <Usb className="h-[16px] w-[16px] shrink-0 opacity-85" />
                    ) : (
                      <HardDrive className="h-[16px] w-[16px] shrink-0 opacity-85" />
                    )}
                    <span className="truncate whitespace-nowrap">{partition.name}</span>
                  </button>

                  {partition.isRemovable && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (partition.isMounted) {
                          onEjectPartition(partition.id);
                        } else {
                          onMountPartition(partition.id);
                        }
                      }}
                      className="mr-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded transition-colors hover:bg-[var(--bg-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-hover)]"
                      style={{
                        color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                      }}
                      aria-label={
                        partition.isMounted
                          ? `Eject ${partition.name}`
                          : `Mount ${partition.name}`
                      }
                      title={
                        partition.isMounted
                          ? `Safely eject ${partition.name}`
                          : `Mount ${partition.name}`
                      }
                    >
                      <EjectIcon className={`h-3 w-3 ${partition.isMounted ? '' : 'rotate-180 opacity-60'}`} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Network pinned to bottom matching user's coded layout */}
        <section aria-labelledby="sidebar-network" className="mt-auto pt-4">
          <h2
            id="sidebar-network"
            className="mb-1.5 px-2.5 text-[12px] font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            Network
          </h2>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  type: 'special',
                  view: 'network',
                  path: 'network://',
                  label: 'Computers in LAN',
                })
              }
              className={itemClasses(isSpecialActive('network'))}
              style={getItemStyle(isSpecialActive('network'))}
              title="Computers in LAN"
            >
              <Globe className="h-[16px] w-[16px] shrink-0 opacity-85" />
              <span className="truncate whitespace-nowrap">Computers in LAN</span>
            </button>
          </div>
        </section>
      </nav>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      {desktopOpen && <div className="hidden h-full lg:flex">{content}</div>}

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full shadow-2xl">{content}</div>
        </div>
      )}
    </>
  );
}
