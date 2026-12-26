import { FolderOpen } from 'lucide-react';
import type { DiskPartition, FileEntry } from '../types/fs';
import { calculateUsagePercent, formatDiskUsage } from '../utils/fsUtils';
import { DirectoryFolderIcon, DiskDriveIcon } from './Icons';

interface ComputerViewProps {
  directories: FileEntry[];
  disks: DiskPartition[];
  searchQuery: string;
  isLocalMode?: boolean;
  localRootLabel?: string;
  onOpenDirectory: (entry: FileEntry) => void;
  onOpenDisk: (disk: DiskPartition) => void;
  onMountDisk: (diskId: string) => void;
  onClearSearch: () => void;
  onOpenLocalFolder?: () => void;
  onDisconnectLocalFolder?: () => void;
}

export function ComputerView({
  directories,
  disks,
  searchQuery,
  isLocalMode = false,
  localRootLabel,
  onOpenDirectory,
  onOpenDisk,
  onMountDisk,
  onClearSearch,
  onOpenLocalFolder,
  onDisconnectLocalFolder,
}: ComputerViewProps) {
  const hasResults = directories.length > 0 || disks.length > 0;

  if (!hasResults && searchQuery.trim()) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-[16px] font-medium" style={{ color: 'var(--text-primary)' }}>
          No directories or disks match &ldquo;{searchQuery.trim()}&rdquo;
        </p>
        <p className="mt-1.5 text-[13px]" style={{ color: 'var(--text-muted)' }}>
          Try a different keyword or clear the search filter.
        </p>
        <button
          type="button"
          onClick={onClearSearch}
          className="mt-4 rounded-lg border px-4 py-2 text-[13px] font-medium transition-colors hover:opacity-90"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          Clear search
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1160px] px-5 pb-10 pt-6 sm:px-8">
      {/* My Directories */}
      <section aria-labelledby="heading-my-directories" className="mb-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1
            id="heading-my-directories"
            className="text-[19px] font-semibold tracking-[-0.01em]"
            style={{ color: 'var(--text-primary)' }}
          >
            {isLocalMode && localRootLabel ? localRootLabel : 'My Directories'}
          </h1>

          <div className="flex items-center gap-2">
            {onOpenLocalFolder && (
              <button
                type="button"
                onClick={onOpenLocalFolder}
                className="flex h-[32px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[12.5px] font-medium transition-colors hover:bg-[var(--bg-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <FolderOpen className="h-3.5 w-3.5" style={{ color: 'var(--accent-color)' }} />
                <span>{isLocalMode ? 'Change Folder' : 'Open Local Folder'}</span>
              </button>
            )}
            {isLocalMode && onDisconnectLocalFolder && (
              <button
                type="button"
                onClick={onDisconnectLocalFolder}
                className="flex h-[32px] items-center whitespace-nowrap rounded-lg border px-3 text-[12.5px] font-medium transition-colors hover:bg-[var(--bg-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                style={{
                  backgroundColor: 'transparent',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                Demo Mode
              </button>
            )}
          </div>
        </div>

        {directories.length > 0 ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-6">
            {directories.map((dir) => (
              <button
                key={dir.id}
                type="button"
                onClick={() => onOpenDirectory(dir)}
                className="theme-surface group flex min-h-[152px] flex-col items-center justify-center rounded-[22px] border bg-[var(--bg-card)] px-3 py-5 text-center backdrop-blur-md transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--bg-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="mb-3 transition-transform duration-150 group-hover:scale-[1.04]">
                  <DirectoryFolderIcon
                    kind={dir.iconKind ?? 'generic'}
                    className="h-[60px] w-[70px]"
                  />
                </div>
                <span
                  className="max-w-full truncate text-[14.5px] font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {dir.name}
                </span>
              </button>
            ))}
          </div>
        ) : isLocalMode && disks[0] ? (
          <div
            className="theme-surface flex flex-wrap items-center justify-between gap-3 rounded-[14px] border bg-[var(--bg-card)] px-5 py-4 backdrop-blur-md"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
              No subfolders at the root of this folder. Open it to browse all files.
            </p>
            <button
              type="button"
              onClick={() => onOpenDisk(disks[0])}
              className="rounded-lg px-3.5 py-1.5 text-[12.5px] font-medium transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--accent-color)',
                color: 'var(--accent-text)',
              }}
            >
              Browse files
            </button>
          </div>
        ) : null}
      </section>

      {/* Disks / Local Storage Breakdown */}
      {disks.length > 0 && (
        <section aria-labelledby="heading-disks">
          <h2
            id="heading-disks"
            className="mb-4 text-[19px] font-semibold tracking-[-0.01em]"
            style={{ color: 'var(--text-primary)' }}
          >
            {isLocalMode ? 'Storage Breakdown' : 'Disks'}
          </h2>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {disks.map((disk) => {
              const pct = calculateUsagePercent(disk.usedBytes, disk.totalBytes);
              const showBar = disk.showUsageBar && disk.isMounted;
              return (
                <button
                  key={disk.id}
                  type="button"
                  onClick={() => {
                    if (!disk.isMounted) {
                      onMountDisk(disk.id);
                    }
                    onOpenDisk(disk);
                  }}
                  className={`theme-surface group flex min-h-[96px] w-full items-center gap-5 rounded-[22px] border bg-[var(--bg-card)] px-5 py-4 text-left backdrop-blur-md transition-all duration-150 hover:bg-[var(--bg-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)] ${
                    disk.isMounted ? '' : 'opacity-70 hover:opacity-95'
                  }`}
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="shrink-0 transition-transform duration-150 group-hover:scale-[1.03]">
                    <DiskDriveIcon kind={disk.iconKind} className="h-[61px] w-[55px]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className="truncate text-[16px] font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {disk.name}
                    </div>
                    {showBar ? (
                      <>
                        <div
                          className="mt-1 text-[13px] font-normal tabular-nums"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {disk.usageLabel ?? formatDiskUsage(disk.usedBytes, disk.totalBytes)}
                        </div>
                        <div
                          className="mt-2 h-[7px] w-full max-w-[220px] overflow-hidden rounded-full"
                          style={{ backgroundColor: 'var(--bar-track)' }}
                          role="progressbar"
                          aria-label={`${disk.name} storage usage`}
                          aria-valuenow={Math.round(pct)}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              background:
                                'linear-gradient(90deg, var(--bar-fill-start) 0%, var(--bar-fill-end) 100%)',
                            }}
                          />
                        </div>
                      </>
                    ) : !disk.isMounted ? (
                      <div className="mt-1 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                        Ejected · Click to mount
                      </div>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
