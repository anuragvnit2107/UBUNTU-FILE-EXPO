import React, { useState } from 'react';
import {
  FolderPlus,
  LayoutGrid,
  List,
  Trash2,
  RotateCcw,
  Pencil,
  Info,
  X,
  ArrowUpDown,
  Server,
  FolderOpen,
} from 'lucide-react';
import type {
  FileEntry,
  NetworkHost,
  SortDirection,
  SortField,
  SpecialView,
  ViewMode,
} from '../types/fs';
import { formatFileKindLabel, formatFileSize, formatModifiedDate } from '../utils/fsUtils';
import { EntryIcon } from './Icons';

interface DirectoryViewProps {
  mode: 'directory' | SpecialView;
  title: string;
  entries: FileEntry[];
  networkHosts?: NetworkHost[];
  selectedIds: string[];
  viewMode: ViewMode;
  sortField: SortField;
  sortDirection: SortDirection;
  searchQuery: string;
  showInspector: boolean;
  onSelectIds: (ids: string[]) => void;
  onOpenEntry: (entry: FileEntry) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onChangeSort: (field: SortField) => void;
  onToggleInspector: () => void;
  onNewFolder: () => void;
  onRenameEntry: (id: string, newName: string) => void;
  onMoveToTrash: (ids: string[]) => void;
  onRestoreFromTrash: (ids: string[]) => void;
  onEmptyTrash: () => void;
  onClearSearch: () => void;
  readOnlyLocal?: boolean;
}

export function DirectoryView({
  mode,
  title,
  entries,
  networkHosts = [],
  selectedIds,
  viewMode,
  sortField,
  sortDirection,
  searchQuery,
  showInspector,
  onSelectIds,
  onOpenEntry,
  onChangeViewMode,
  onChangeSort,
  onToggleInspector,
  onNewFolder,
  onRenameEntry,
  onMoveToTrash,
  onRestoreFromTrash,
  onEmptyTrash,
  onClearSearch,
  readOnlyLocal = false,
}: DirectoryViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [confirmEmptyOpen, setConfirmEmptyOpen] = useState(false);

  const selectedEntry =
    selectedIds.length === 1 ? entries.find((e) => e.id === selectedIds[0]) ?? null : null;

  const isTrash = mode === 'trash';
  const isNetwork = mode === 'network';
  const canCreateFolder = !readOnlyLocal && mode === 'directory' && !searchQuery.trim();

  const beginRename = (entry: FileEntry) => {
    setEditingId(entry.id);
    setEditingValue(entry.name);
  };

  const commitRename = () => {
    if (!editingId) return;
    onRenameEntry(editingId, editingValue);
    setEditingId(null);
    setEditingValue('');
  };

  const toggleSelect = (id: string, additive: boolean) => {
    if (additive) {
      if (selectedIds.includes(id)) {
        onSelectIds(selectedIds.filter((item) => item !== id));
      } else {
        onSelectIds([...selectedIds, id]);
      }
    } else {
      onSelectIds([id]);
    }
  };

  if (isNetwork) {
    return (
      <div className="mx-auto w-full max-w-[1080px] px-5 pb-10 pt-5 sm:px-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1
              className="text-[19px] font-semibold tracking-[-0.01em]"
              style={{ color: 'var(--text-primary)' }}
            >
              Computers in LAN
            </h1>
            <p className="mt-1 text-[13px]" style={{ color: 'var(--text-muted)' }}>
              {readOnlyLocal
                ? 'Network discovery (SMB, SFTP, NFS) is unavailable inside a web browser. Export to Tauri or Electron to scan your local network.'
                : 'Simulated local network hosts ready to connect via SMB, SFTP, or NFS.'}
            </p>
          </div>
        </div>

        {!readOnlyLocal && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {networkHosts.map((host) => (
            <div
              key={host.id}
              className="theme-surface flex items-start gap-4 rounded-[14px] border bg-[var(--bg-card)] px-5 py-4 backdrop-blur-md transition-colors hover:bg-[var(--bg-card-hover)]"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sky-400"
                style={{ backgroundColor: 'var(--bg-input)' }}
              >
                <Server className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className="truncate text-[14.5px] font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {host.name}
                  </h2>
                  <span
                    className="text-[12px] font-medium"
                    style={{
                      color: host.status === 'reachable' ? '#16a34a' : 'var(--text-muted)',
                    }}
                  >
                    {host.status === 'reachable' ? 'Online' : 'Offline'}
                  </span>
                </div>
                <div
                  className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span>{host.protocol}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{host.address}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {host.shareCount} {host.shareCount === 1 ? 'share' : 'shares'}
                  </span>
                </div>
                <p className="mt-2 text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                  {host.description}
                </p>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-1">
      {/* Main listing region */}
      <div
        className="fm-scroll min-w-0 flex-1 overflow-y-auto px-5 pb-10 pt-5 sm:px-7"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onSelectIds([]);
          }
        }}
      >
        {/* Contextual header & toolbar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1
              className="truncate text-[19px] font-semibold tracking-[-0.01em]"
              style={{ color: 'var(--text-primary)' }}
            >
              {searchQuery.trim() ? `Search: ${searchQuery.trim()}` : title}
            </h1>
            {isTrash && (
              <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
                {readOnlyLocal
                  ? 'Local PC mode is read-only — files on your computer are never deleted.'
                  : 'Simulated Trash — no real local files are removed in preview mode.'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canCreateFolder && (
              <button
                type="button"
                onClick={onNewFolder}
                className="flex h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[12.5px] font-medium transition-colors hover:bg-[var(--bg-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>New Folder</span>
              </button>
            )}

            {!readOnlyLocal && selectedIds.length > 0 && !isTrash && (
              <>
                {selectedEntry && (
                  <button
                    type="button"
                    onClick={() => beginRename(selectedEntry)}
                    className="flex h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[12.5px] font-medium transition-colors hover:bg-[var(--bg-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Rename</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onMoveToTrash(selectedIds)}
                  className="flex h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[12.5px] font-medium transition-colors hover:bg-[var(--accent-soft-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-soft-text)',
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Move to Trash</span>
                </button>
              </>
            )}

            {isTrash && selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => onRestoreFromTrash(selectedIds)}
                className="flex h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[12.5px] font-medium transition-colors hover:bg-[var(--bg-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore</span>
              </button>
            )}

            {isTrash && entries.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmEmptyOpen(true)}
                className="flex h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[12.5px] font-medium transition-colors hover:bg-[var(--accent-soft-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-soft-text)',
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Empty Trash</span>
              </button>
            )}

            {/* Sort control */}
            <label
              className="relative flex h-[32px] items-center gap-1.5 rounded-lg border px-2.5 text-[12.5px]"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <ArrowUpDown
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              />
              <select
                aria-label="Sort items by"
                value={sortField}
                onChange={(e) => onChangeSort(e.target.value as SortField)}
                className="cursor-pointer bg-transparent pr-1 text-[12.5px] font-medium focus:outline-none"
                style={{ color: 'var(--text-primary)' }}
              >
                <option value="name" style={{ backgroundColor: 'var(--bg-menu)', color: 'var(--text-primary)' }}>
                  Name
                </option>
                <option value="modifiedAt" style={{ backgroundColor: 'var(--bg-menu)', color: 'var(--text-primary)' }}>
                  Modified
                </option>
                <option value="size" style={{ backgroundColor: 'var(--bg-menu)', color: 'var(--text-primary)' }}>
                  Size
                </option>
                <option value="kind" style={{ backgroundColor: 'var(--bg-menu)', color: 'var(--text-primary)' }}>
                  Type
                </option>
              </select>
              <span className="sr-only">Direction: {sortDirection}</span>
            </label>

            {/* Grid / List segmented toggle */}
            <div
              className="flex items-center rounded-lg border p-0.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => onChangeViewMode('grid')}
                className="flex h-7 w-7 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                style={
                  viewMode === 'grid'
                    ? { backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }
                    : { color: 'var(--text-muted)' }
                }
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode('list')}
                className="flex h-7 w-7 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                style={
                  viewMode === 'list'
                    ? { backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }
                    : { color: 'var(--text-muted)' }
                }
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleInspector}
              className="flex h-[32px] w-[32px] items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
              style={
                showInspector
                  ? {
                      backgroundColor: 'var(--accent-color)',
                      borderColor: 'var(--accent-color)',
                      color: 'var(--accent-text)',
                    }
                  : {
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }
              }
              aria-label="Toggle item inspector"
              aria-pressed={showInspector}
              title="Details panel"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Confirm simulated Empty Trash banner */}
        {confirmEmptyOpen && (
          <div
            role="alertdialog"
            aria-label="Confirm empty Trash"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[13px]"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-color)',
              color: 'var(--text-primary)',
            }}
          >
            <p>
              Remove all {entries.length} simulated items from Trash? (Preview only — local files are untouched.)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmEmptyOpen(false)}
                className="rounded-md px-3 py-1.5 text-[12.5px] font-medium"
                style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmEmptyOpen(false);
                  onEmptyTrash();
                }}
                className="rounded-md px-3 py-1.5 text-[12.5px] font-medium hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-color)',
                  color: 'var(--accent-text)',
                }}
              >
                Empty Trash
              </button>
            </div>
          </div>
        )}

        {/* Empty state */}
        {entries.length === 0 ? (
          <div
            className="theme-surface flex flex-col items-center justify-center rounded-2xl border bg-[var(--bg-card)] px-6 py-16 text-center backdrop-blur-md"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <FolderOpen className="mb-3 h-10 w-10" style={{ color: 'var(--text-muted)' }} />
            <p className="text-[15px] font-medium" style={{ color: 'var(--text-primary)' }}>
              {searchQuery.trim()
                ? `No matches for "${searchQuery.trim()}"`
                : isTrash
                  ? 'Trash is empty'
                  : 'This folder is empty'}
            </p>
            <p className="mt-1 text-[13px]" style={{ color: 'var(--text-muted)' }}>
              {searchQuery.trim()
                ? 'Try clearing the search query to view all items.'
                : isTrash
                  ? readOnlyLocal
                    ? 'Local PC mode is read-only — files on your computer are never removed.'
                    : 'Items you move to Trash appear here safely.'
                  : readOnlyLocal
                    ? 'No files are stored inside this folder.'
                    : 'Create a folder to organize files in this simulated directory.'}
            </p>
            {searchQuery.trim() ? (
              <button
                type="button"
                onClick={onClearSearch}
                className="mt-4 rounded-lg px-4 py-2 text-[13px] font-medium hover:opacity-90"
                style={{ backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }}
              >
                Clear search
              </button>
            ) : (
              canCreateFolder && (
                <button
                  type="button"
                  onClick={onNewFolder}
                  className="mt-4 rounded-lg px-4 py-2 text-[13px] font-medium hover:opacity-90"
                  style={{ backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }}
                >
                  Create folder
                </button>
              )
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {entries.map((entry) => {
              const isSelected = selectedIds.includes(entry.id);
              const isEditing = editingId === entry.id;
              return (
                <div
                  key={entry.id}
                  onClick={(e) => toggleSelect(entry.id, e.ctrlKey || e.metaKey)}
                  onDoubleClick={() => {
                    if (!entry.inTrash && (entry.kind === 'folder' || readOnlyLocal)) {
                      onOpenEntry(entry);
                    }
                  }}
                  className={`theme-surface group flex flex-col items-center rounded-[22px] border px-3 py-4 text-center backdrop-blur-md transition-all duration-150 ${
                    isSelected ? '' : 'bg-[var(--bg-card)] hover:-translate-y-0.5 hover:bg-[var(--bg-card-hover)]'
                  }`}
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-color)',
                        }
                      : { borderColor: 'var(--border-subtle)' }
                  }
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelect(entry.id, e.ctrlKey || e.metaKey);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (!entry.inTrash && (entry.kind === 'folder' || readOnlyLocal)) {
                        onOpenEntry(entry);
                      }
                    }}
                    className="flex w-full flex-col items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                    aria-label={`${entry.name}, ${entry.kind}`}
                  >
                    <div className="mb-2.5">
                      <EntryIcon
                        kind={entry.kind}
                        iconKind={entry.iconKind}
                        className={entry.kind === 'folder' ? 'h-[52px] w-[58px]' : 'h-[50px] w-[50px]'}
                      />
                    </div>
                  </button>

                  {isEditing ? (
                    <input
                      autoFocus
                      type="text"
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="w-full rounded px-1.5 py-0.5 text-center text-[12.5px] outline-none ring-1 ring-[var(--accent-color)]"
                      style={{ backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }}
                      aria-label={`Rename ${entry.name}`}
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (entry.kind === 'folder' && !entry.inTrash) {
                            onOpenEntry(entry);
                          } else {
                            toggleSelect(entry.id, e.ctrlKey || e.metaKey);
                          }
                        }}
                        className="line-clamp-2 max-w-full break-words text-[13px] font-medium leading-snug hover:underline"
                        style={{ color: 'var(--text-primary)' }}
                        title={entry.name}
                      >
                        {entry.name}
                      </button>
                      <span
                        className="mt-1 text-[11.5px] tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {entry.kind === 'folder'
                          ? formatModifiedDate(entry.modifiedAt)
                          : formatFileSize(entry.sizeBytes, entry.kind)}
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div
            className="theme-surface overflow-x-auto rounded-[14px] border bg-[var(--bg-card)] backdrop-blur-md"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
              <thead>
                <tr
                  className="border-b text-[12px] font-medium"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                >
                  <th className="py-2.5 pl-4 pr-3">Name</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5 text-right">Size</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Modified</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const isSelected = selectedIds.includes(entry.id);
                  const isEditing = editingId === entry.id;
                  return (
                    <tr
                      key={entry.id}
                      onClick={(e) => toggleSelect(entry.id, e.ctrlKey || e.metaKey)}
                      onDoubleClick={() => {
                        if (!entry.inTrash && (entry.kind === 'folder' || readOnlyLocal)) {
                          onOpenEntry(entry);
                        }
                      }}
                      className={`border-b transition-colors last:border-b-0 ${
                        isSelected ? '' : 'hover:bg-[var(--bg-sidebar-hover)]'
                      }`}
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: isSelected ? 'var(--accent-soft)' : undefined,
                      }}
                    >
                      <td className="py-2 pl-4 pr-3">
                        <div className="flex items-center gap-3">
                          <EntryIcon
                            kind={entry.kind}
                            iconKind={entry.iconKind}
                            className="h-7 w-7 shrink-0"
                          />
                          {isEditing ? (
                            <input
                              autoFocus
                              type="text"
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              onBlur={commitRename}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename();
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              className="w-48 rounded px-2 py-0.5 text-[13px] outline-none ring-1 ring-[var(--accent-color)]"
                              style={{ backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }}
                              aria-label={`Rename ${entry.name}`}
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (entry.kind === 'folder' && !entry.inTrash) {
                                  onOpenEntry(entry);
                                } else {
                                  toggleSelect(entry.id, e.ctrlKey || e.metaKey);
                                }
                              }}
                              className="truncate text-left font-medium hover:underline"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {entry.name}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2" style={{ color: 'var(--text-secondary)' }}>
                        {formatFileKindLabel(entry.kind)}
                      </td>
                      <td
                        className="px-3 py-2 text-right font-mono text-[12px] tabular-nums"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {formatFileSize(entry.sizeBytes, entry.kind)}
                      </td>
                      <td
                        className="py-2 pl-3 pr-4 text-right text-[12px] tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {formatModifiedDate(entry.modifiedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Right-hand optional Inspector / Properties pane */}
      {showInspector && (
        <aside
          aria-label="Item properties"
          className="theme-surface hidden w-[264px] shrink-0 flex-col border-l p-4 backdrop-blur-xl md:flex"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Details
            </h2>
            <button
              type="button"
              onClick={onToggleInspector}
              className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--bg-sidebar-hover)]"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Close details panel"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {selectedEntry ? (
            <div className="space-y-4">
              <div
                className="flex flex-col items-center rounded-xl border px-3 py-5 text-center"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <EntryIcon
                  kind={selectedEntry.kind}
                  iconKind={selectedEntry.iconKind}
                  className={
                    selectedEntry.kind === 'folder' ? 'h-[58px] w-[66px]' : 'h-[56px] w-[56px]'
                  }
                />
                <p
                  className="mt-3 max-w-full break-words text-[13.5px] font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {selectedEntry.name}
                </p>
                <p className="mt-0.5 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                  {formatFileKindLabel(selectedEntry.kind)}
                  {selectedEntry.extension ? ` · .${selectedEntry.extension}` : ''}
                </p>
              </div>

              <dl className="space-y-2.5 text-[12.5px]">
                <div className="flex justify-between gap-2">
                  <dt style={{ color: 'var(--text-muted)' }}>Size</dt>
                  <dd className="font-mono tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {formatFileSize(selectedEntry.sizeBytes, selectedEntry.kind)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt style={{ color: 'var(--text-muted)' }}>Modified</dt>
                  <dd className="tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {formatModifiedDate(selectedEntry.modifiedAt)}
                  </dd>
                </div>
                {selectedEntry.permissions && (
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: 'var(--text-muted)' }}>Permissions</dt>
                    <dd className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                      {selectedEntry.permissions}
                    </dd>
                  </div>
                )}
                <div className="pt-1">
                  <dt style={{ color: 'var(--text-muted)' }}>Path</dt>
                  <dd
                    className="mt-0.5 break-all font-mono text-[11.5px]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {selectedEntry.path}
                  </dd>
                </div>
                {selectedEntry.description && (
                  <div className="pt-1">
                    <dt style={{ color: 'var(--text-muted)' }}>Notes</dt>
                    <dd
                      className="mt-0.5 leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {selectedEntry.description}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="space-y-2 pt-2">
                {selectedEntry.kind === 'folder' && !selectedEntry.inTrash && (
                  <button
                    type="button"
                    onClick={() => onOpenEntry(selectedEntry)}
                    className="w-full rounded-lg px-3 py-2 text-[12.5px] font-medium transition-colors hover:opacity-90"
                    style={{ backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }}
                  >
                    Open Folder
                  </button>
                )}
                {selectedEntry.kind !== 'folder' && readOnlyLocal && (
                  <button
                    type="button"
                    onClick={() => onOpenEntry(selectedEntry)}
                    className="w-full rounded-lg px-3 py-2 text-[12.5px] font-medium transition-colors hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--accent-color)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    Preview File
                  </button>
                )}
                {!readOnlyLocal && (
                  selectedEntry.inTrash ? (
                    <button
                      type="button"
                      onClick={() => onRestoreFromTrash([selectedEntry.id])}
                      className="w-full rounded-lg px-3 py-2 text-[12.5px] font-medium transition-colors hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--accent-color)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      Restore Item
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onMoveToTrash([selectedEntry.id])}
                      className="w-full rounded-lg px-3 py-2 text-[12.5px] font-medium transition-colors hover:bg-[var(--accent-soft-hover)]"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-soft-text)',
                      }}
                    >
                      Move to Trash
                    </button>
                  )
                )}
              </div>
            </div>
          ) : (
            <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Select a single file or folder to inspect its size, permissions, path, and safe actions.
            </p>
          )}
        </aside>
      )}
    </div>
  );
}
