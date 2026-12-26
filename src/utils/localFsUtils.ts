import type { DirectoryIconKind, DiskPartition, FileEntry, FileKind } from '../types/fs';
import { formatFileSize, formatItemCount } from './fsUtils';

export interface RawLocalFile {
  /** Path relative to the chosen folder root, e.g. "Home/Documents/notes.txt" or "Documents/notes.txt" */
  relativePath: string;
  size: number;
  lastModified: number;
  type: string;
  /** Optional real File handle for previewing contents in browser */
  file?: File;
}

export interface LocalIndexResult {
  rootPath: string;
  rootLabel: string;
  entries: FileEntry[];
  fileMap: Map<string, File>;
  storageCards: DiskPartition[];
  totalFiles: number;
  totalFolders: number;
  totalBytes: number;
  downloadsPath?: string;
  desktopPath?: string;
}

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif', 'heic', 'ico', 'tiff']);
const VIDEO_EXTS = new Set(['mp4', 'mkv', 'webm', 'mov', 'avi', 'm4v', 'wmv', 'flv', 'mpeg', 'mpg']);
const AUDIO_EXTS = new Set(['mp3', 'flac', 'wav', 'ogg', 'm4a', 'aac', 'opus', 'wma', 'mid']);
const DOC_EXTS = new Set(['pdf', 'doc', 'docx', 'txt', 'md', 'markdown', 'rtf', 'odt', 'csv', 'xls', 'xlsx', 'ppt', 'pptx', 'epub']);
const ARCHIVE_EXTS = new Set(['zip', 'tar', 'gz', 'tgz', 'xz', 'bz2', '7z', 'rar', 'zst']);
const CODE_EXTS = new Set([
  'ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'json', 'html', 'htm', 'css', 'scss',
  'py', 'rs', 'go', 'c', 'cpp', 'h', 'hpp', 'java', 'kt', 'sh', 'bash', 'zsh',
  'yml', 'yaml', 'toml', 'xml', 'sql', 'vue', 'svelte', 'php', 'rb', 'ini', 'conf', 'log',
]);
const ISO_EXTS = new Set(['iso', 'img', 'dmg', 'vhd', 'qcow2']);
const BINARY_EXTS = new Set(['bin', 'exe', 'deb', 'rpm', 'appimage', 'so', 'dll', 'msi', 'flatpak', 'snap', 'wasm']);

export function getFileExtension(name: string): string | undefined {
  const idx = name.lastIndexOf('.');
  if (idx <= 0 || idx === name.length - 1) return undefined;
  return name.slice(idx + 1).toLowerCase();
}

export function inferFileKind(name: string, mimeType = ''): FileKind {
  const ext = getFileExtension(name);
  const mime = mimeType.toLowerCase();

  if (mime.startsWith('image/') || (ext && IMAGE_EXTS.has(ext))) return 'image';
  if (mime.startsWith('video/') || (ext && VIDEO_EXTS.has(ext))) return 'video';
  if (mime.startsWith('audio/') || (ext && AUDIO_EXTS.has(ext))) return 'audio';
  if (ext && ISO_EXTS.has(ext)) return 'iso';
  if (ext && ARCHIVE_EXTS.has(ext)) return 'archive';
  if (ext && CODE_EXTS.has(ext)) return 'code';
  if (ext && DOC_EXTS.has(ext)) return 'document';
  if (mime.startsWith('text/')) return 'document';
  if (mime === 'application/pdf') return 'document';
  if (ext && BINARY_EXTS.has(ext)) return 'binary';
  return 'other';
}

export function inferDirectoryIconKind(name: string): DirectoryIconKind {
  const lower = name.trim().toLowerCase();
  if (lower === 'desktop') return 'desktop';
  if (lower === 'videos' || lower === 'video' || lower === 'movies') return 'videos';
  if (lower === 'music' || lower === 'audio' || lower === 'podcasts') return 'music';
  if (lower === 'pictures' || lower === 'photos' || lower === 'images' || lower === 'screenshots') return 'pictures';
  if (lower === 'documents' || lower === 'docs' || lower === 'notes') return 'documents';
  if (lower === 'downloads' || lower === 'download') return 'downloads';
  return 'generic';
}

/**
 * Pure indexer turning a flat list of real local files into a browsable
 * DeepDesk Files entry tree, recursive folder sizes, and real storage cards.
 */
export function buildLocalIndex(
  rawFiles: RawLocalFile[],
  rootLabelFallback = 'Local Folder',
): LocalIndexResult {
  // Determine root label from common first segment when using webkitRelativePath
  let rootLabel = rootLabelFallback.trim() || 'Local Folder';
  let stripFirstSegment = false;

  const splitLists = rawFiles
    .map((f) => f.relativePath.replace(/\\/g, '/').replace(/^\/+/, '').split('/').filter(Boolean))
    .filter((parts) => parts.length > 0);

  if (splitLists.length > 0) {
    const firstSeg = splitLists[0][0];
    const allHavePrefix =
      splitLists.every((parts) => parts.length >= 2 && parts[0] === firstSeg);
    if (allHavePrefix) {
      rootLabel = firstSeg;
      stripFirstSegment = true;
    }
  }

  const rootPath = `/local/${rootLabel}`;
  const folderMap = new Map<string, FileEntry>();
  const folderSizes = new Map<string, number>();
  const fileEntries: FileEntry[] = [];
  const fileMap = new Map<string, File>();

  const ensureFolder = (fullPath: string, name: string, parentPath: string, modifiedIso: string) => {
    if (folderMap.has(fullPath)) {
      const existing = folderMap.get(fullPath)!;
      if (modifiedIso > existing.modifiedAt) {
        existing.modifiedAt = modifiedIso;
        existing.accessedAt = modifiedIso;
      }
      return;
    }
    const id = `local-dir:${fullPath}`;
    const entry: FileEntry = {
      id,
      name,
      path: fullPath,
      parentPath,
      kind: 'folder',
      sizeBytes: 0,
      modifiedAt: modifiedIso,
      accessedAt: modifiedIso,
      iconKind: inferDirectoryIconKind(name),
      isHidden: name.startsWith('.'),
      permissions: 'local',
    };
    folderMap.set(fullPath, entry);
    folderSizes.set(fullPath, 0);
  };

  let totalBytes = 0;

  for (let i = 0; i < rawFiles.length; i++) {
    const item = rawFiles[i];
    const rawParts = item.relativePath.replace(/\\/g, '/').replace(/^\/+/, '').split('/').filter(Boolean);
    const parts = stripFirstSegment ? rawParts.slice(1) : rawParts;
    if (parts.length === 0) continue;

    const modifiedIso = Number.isFinite(item.lastModified) && item.lastModified > 0
      ? new Date(item.lastModified).toISOString()
      : new Date().toISOString();

    let currentParent = rootPath;
    for (let j = 0; j < parts.length - 1; j++) {
      const seg = parts[j];
      const folderPath = `${currentParent}/${seg}`;
      ensureFolder(folderPath, seg, currentParent, modifiedIso);
      folderSizes.set(folderPath, (folderSizes.get(folderPath) ?? 0) + item.size);
      currentParent = folderPath;
    }

    const fileName = parts[parts.length - 1];
    const filePath = `${currentParent}/${fileName}`;
    const id = `local-file:${filePath}`;
    const kind = inferFileKind(fileName, item.type);
    const extension = getFileExtension(fileName);

    const entry: FileEntry = {
      id,
      name: fileName,
      path: filePath,
      parentPath: currentParent,
      kind,
      sizeBytes: item.size,
      modifiedAt: modifiedIso,
      accessedAt: modifiedIso,
      mimeType: item.type || undefined,
      extension,
      isHidden: fileName.startsWith('.'),
      permissions: 'local',
    };
    fileEntries.push(entry);
    if (item.file) {
      fileMap.set(id, item.file);
    }
    totalBytes += item.size;
  }

  // Apply computed recursive sizes to folders
  for (const [path, folder] of folderMap.entries()) {
    folder.sizeBytes = folderSizes.get(path) ?? 0;
  }

  const allFolders = Array.from(folderMap.values());
  const topFolders = allFolders
    .filter((f) => f.parentPath === rootPath && !f.isHidden)
    .sort((a, b) => b.sizeBytes - a.sizeBytes);

  const downloadsFolder = topFolders.find((f) => f.name.toLowerCase() === 'downloads');
  const desktopFolder = topFolders.find((f) => f.name.toLowerCase() === 'desktop');

  // Build real storage breakdown cards (rendered in the "Disks" grid)
  const storageCards: DiskPartition[] = [];

  // Root folder summary card
  storageCards.push({
    id: `local-disk-root:${rootPath}`,
    name: rootLabel,
    mountPath: rootPath,
    deviceNode: 'local folder',
    fsType: 'Local PC',
    usedBytes: totalBytes,
    totalBytes: Math.max(totalBytes, 1),
    isRemovable: false,
    isMounted: true,
    showUsageBar: true,
    iconKind: 'internal',
    usageLabel: `${formatFileSize(totalBytes)} · ${formatItemCount(fileEntries.length)}`,
  });

  // Top real subfolders by recursive size (up to 5 additional cards = 6 grid cards total)
  const topBySize = topFolders.filter((f) => f.sizeBytes > 0).slice(0, 5);
  for (const folder of topBySize) {
    const share = totalBytes > 0 ? Math.round((folder.sizeBytes / totalBytes) * 100) : 0;
    storageCards.push({
      id: `local-disk:${folder.path}`,
      name: folder.name,
      mountPath: folder.path,
      deviceNode: 'subfolder',
      fsType: 'Folder',
      usedBytes: folder.sizeBytes,
      totalBytes: Math.max(totalBytes, 1),
      isRemovable: false,
      isMounted: true,
      showUsageBar: true,
      iconKind: 'internal',
      usageLabel: `${formatFileSize(folder.sizeBytes)} (${share}%)`,
    });
  }

  return {
    rootPath,
    rootLabel,
    entries: [...allFolders, ...fileEntries],
    fileMap,
    storageCards,
    totalFiles: fileEntries.length,
    totalFolders: allFolders.length,
    totalBytes,
    downloadsPath: downloadsFolder?.path,
    desktopPath: desktopFolder?.path,
  };
}
