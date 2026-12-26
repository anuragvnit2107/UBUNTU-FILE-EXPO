import type {
  BreadcrumbSegment,
  DiskPartition,
  FileEntry,
  LocationState,
  SortDirection,
  SortField,
} from '../types/fs';

export const GB = 1_000_000_000;
export const MB = 1_000_000;
export const KB = 1_000;

/**
 * Formats byte counts in SI decimal gigabytes matching the Linux desktop UI
 * convention (e.g., "18.5 GB", "300 GB", "234.6 GB").
 */
export function formatDiskGB(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 GB';
  const gb = bytes / GB;
  if (Math.abs(gb - Math.round(gb)) < 0.05) {
    return `${Math.round(gb)} GB`;
  }
  return `${gb.toFixed(1)} GB`;
}

/**
 * Formats used/total byte ratio exactly as displayed on Disk cards.
 */
export function formatDiskUsage(usedBytes: number, totalBytes: number): string {
  return `${formatDiskGB(usedBytes)}/${formatDiskGB(totalBytes)}`;
}

/**
 * Returns a clamped usage percentage in [0, 100].
 */
export function calculateUsagePercent(usedBytes: number, totalBytes: number): number {
  if (!Number.isFinite(usedBytes) || !Number.isFinite(totalBytes) || totalBytes <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, (usedBytes / totalBytes) * 100));
}

/**
 * Human-readable file size formatter (B, KB, MB, GB).
 */
export function formatFileSize(bytes: number, kind?: FileEntry['kind']): string {
  if (kind === 'folder') return '--';
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const trimZero = (n: number, decimals: number) => {
    const str = n.toFixed(decimals);
    return str.endsWith('.0') ? str.slice(0, -2) : str;
  };
  if (bytes < KB) return `${Math.round(bytes)} B`;
  if (bytes < MB) return `${trimZero(bytes / KB, bytes < 10 * KB ? 1 : 0)} KB`;
  if (bytes < GB) return `${trimZero(bytes / MB, bytes < 100 * MB ? 1 : 0)} MB`;
  return `${trimZero(bytes / GB, 1)} GB`;
}

/**
 * Short human-friendly date formatting for list rows and inspector panels.
 */
export function formatModifiedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '--';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Formats a folder/file item count label ("1 item", "12 items").
 */
export function formatItemCount(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  return safe === 1 ? '1 item' : `${safe} items`;
}

/**
 * Human-readable label for FileKind values (e.g., "ISO Image", "Folder").
 */
export function formatFileKindLabel(kind: FileEntry['kind']): string {
  switch (kind) {
    case 'folder':
      return 'Folder';
    case 'image':
      return 'Image';
    case 'video':
      return 'Video';
    case 'audio':
      return 'Audio';
    case 'document':
      return 'Document';
    case 'archive':
      return 'Archive';
    case 'code':
      return 'Code';
    case 'iso':
      return 'ISO Image';
    case 'binary':
      return 'Binary';
    default:
      return 'File';
  }
}

/**
 * Validates and sanitizes a user-supplied folder or file name.
 */
export function validateEntryName(
  rawName: string,
  siblingNames: string[],
): { valid: boolean; name: string; error?: string } {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return { valid: false, name: '', error: 'Name cannot be empty.' };
  }
  if (trimmed.includes('/') || trimmed.includes('\\')) {
    return { valid: false, name: trimmed, error: 'Name cannot contain slashes.' };
  }
  if (trimmed === '.' || trimmed === '..') {
    return { valid: false, name: trimmed, error: 'Reserved directory name.' };
  }
  const conflict = siblingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase());
  if (conflict) {
    return { valid: false, name: trimmed, error: 'An item with that name already exists here.' };
  }
  return { valid: true, name: trimmed };
}

/**
 * Sorts file entries with folders grouped ahead of files.
 */
export function sortEntries(
  entries: FileEntry[],
  field: SortField,
  direction: SortDirection,
): FileEntry[] {
  const multiplier = direction === 'asc' ? 1 : -1;
  return [...entries].sort((a, b) => {
    const aIsFolder = a.kind === 'folder';
    const bIsFolder = b.kind === 'folder';
    if (aIsFolder !== bIsFolder) {
      return aIsFolder ? -1 : 1;
    }
    let cmp = 0;
    if (field === 'name') {
      cmp = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    } else if (field === 'size') {
      cmp = a.sizeBytes - b.sizeBytes;
    } else if (field === 'modifiedAt') {
      cmp = new Date(a.modifiedAt).getTime() - new Date(b.modifiedAt).getTime();
    } else if (field === 'kind') {
      cmp = a.kind.localeCompare(b.kind);
    }
    if (cmp === 0) {
      cmp = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    }
    return cmp * multiplier;
  });
}

/**
 * Filters file entries against a search query and hidden-file toggle.
 */
export function filterEntries(
  entries: FileEntry[],
  query: string,
  showHidden: boolean,
): FileEntry[] {
  const q = query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (!showHidden && entry.isHidden) return false;
    if (!q) return true;
    return (
      entry.name.toLowerCase().includes(q) ||
      entry.path.toLowerCase().includes(q) ||
      (entry.description?.toLowerCase().includes(q) ?? false) ||
      entry.kind.toLowerCase().includes(q)
    );
  });
}

/**
 * Filters partitions against a search query (used on Computer root search).
 */
export function filterPartitions(partitions: DiskPartition[], query: string): DiskPartition[] {
  const q = query.trim().toLowerCase();
  if (!q) return partitions;
  return partitions.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.fsType.toLowerCase().includes(q) ||
      p.deviceNode.toLowerCase().includes(q),
  );
}

/**
 * Builds clickable breadcrumb segments from the active location.
 */
export function buildBreadcrumbs(
  location: LocationState,
  partitions: DiskPartition[],
): BreadcrumbSegment[] {
  if (location.type === 'special') {
    if (location.view === 'computer') {
      return [{ label: 'Computer', path: 'computer://', isSpecial: true, specialView: 'computer' }];
    }
    return [
      {
        label: location.label,
        path: location.path,
        isSpecial: true,
        specialView: location.view,
      },
    ];
  }

  // Match mounted partition root first
  const matchingPartition = partitions.find(
    (p) => location.path === p.mountPath || location.path.startsWith(`${p.mountPath}/`),
  );

  if (matchingPartition) {
    const segments: BreadcrumbSegment[] = [
      { label: 'Computer', path: 'computer://', isSpecial: true, specialView: 'computer' },
      { label: matchingPartition.name, path: matchingPartition.mountPath },
    ];
    const remainder = location.path.slice(matchingPartition.mountPath.length);
    const parts = remainder.split('/').filter(Boolean);
    let current = matchingPartition.mountPath;
    for (const part of parts) {
      current = `${current}/${part}`;
      segments.push({ label: part, path: current });
    }
    return segments;
  }

  // Home directory paths (/home/user/...)
  const homeRoot = '/home/user';
  if (location.path === homeRoot || location.path.startsWith(`${homeRoot}/`)) {
    const segments: BreadcrumbSegment[] = [
      { label: 'Computer', path: 'computer://', isSpecial: true, specialView: 'computer' },
    ];
    const remainder = location.path.slice(homeRoot.length);
    const parts = remainder.split('/').filter(Boolean);
    let current = homeRoot;
    for (const part of parts) {
      current = `${current}/${part}`;
      segments.push({ label: part, path: current });
    }
    return segments;
  }

  // Local PC folder paths (/local/<root>/...)
  if (location.path === '/local' || location.path.startsWith('/local/')) {
    const segments: BreadcrumbSegment[] = [
      { label: 'Computer', path: 'computer://', isSpecial: true, specialView: 'computer' },
    ];
    const remainder = location.path.slice('/local'.length);
    const parts = remainder.split('/').filter(Boolean);
    let current = '/local';
    for (const part of parts) {
      current = `${current}/${part}`;
      segments.push({ label: part, path: current });
    }
    return segments;
  }

  const parts = location.path.split('/').filter(Boolean);
  const segments: BreadcrumbSegment[] = [
    { label: 'Computer', path: 'computer://', isSpecial: true, specialView: 'computer' },
  ];
  let current = '';
  for (const part of parts) {
    current = `${current}/${part}`;
    segments.push({ label: part, path: current });
  }
  return segments;
}

/**
 * Generates a unique copy name like "New Folder", "New Folder 2", ...
 */
export function generateUniqueFolderName(existingNames: string[], base = 'New Folder'): string {
  const lower = new Set(existingNames.map((n) => n.toLowerCase()));
  if (!lower.has(base.toLowerCase())) return base;
  let counter = 2;
  while (lower.has(`${base} ${counter}`.toLowerCase())) {
    counter += 1;
  }
  return `${base} ${counter}`;
}

/**
 * Joins a parent directory path and child entry name cleanly.
 */
export function joinPath(parentPath: string, name: string): string {
  const cleanParent = parentPath.endsWith('/') ? parentPath.slice(0, -1) : parentPath;
  return `${cleanParent}/${name}`;
}

/**
 * Returns the parent path for a directory/file path.
 */
export function getParentPath(path: string): string {
  const normalized = path.endsWith('/') && path.length > 1 ? path.slice(0, -1) : path;
  const idx = normalized.lastIndexOf('/');
  if (idx <= 0) return '/';
  return normalized.slice(0, idx);
}
