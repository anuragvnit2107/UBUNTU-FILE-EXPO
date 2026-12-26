import { buildLocalIndex, type LocalIndexResult, type RawLocalFile } from '../utils/localFsUtils';

export const MAX_LOCAL_FILES = 6000;

interface DirectoryHandleLike {
  name: string;
  entries(): AsyncIterable<[string, HandleEntryLike]>;
}

type HandleEntryLike =
  | { kind: 'file'; getFile(): Promise<File> }
  | { kind: 'directory'; name: string; entries(): AsyncIterable<[string, HandleEntryLike]> };

export type PickLocalResult =
  | { status: 'loaded'; index: LocalIndexResult; truncated: boolean; source: 'fs-access' }
  | { status: 'cancelled' }
  | { status: 'fallback-needed' };

/**
 * Recursively collects real files from a File System Access API directory handle.
 * Never mutates or deletes any file on disk (read-only).
 */
export async function readDirectoryFromHandle(
  rootHandle: DirectoryHandleLike,
  maxFiles = MAX_LOCAL_FILES,
): Promise<{ index: LocalIndexResult; truncated: boolean }> {
  const collected: RawLocalFile[] = [];
  let truncated = false;

  async function walk(handle: DirectoryHandleLike, prefix: string): Promise<void> {
    if (truncated) return;
    try {
      for await (const [name, entry] of handle.entries()) {
        if (collected.length >= maxFiles) {
          truncated = true;
          return;
        }
        const rel = prefix ? `${prefix}/${name}` : name;
        if (entry.kind === 'file') {
          try {
            const file = await entry.getFile();
            collected.push({
              relativePath: rel,
              size: file.size,
              lastModified: file.lastModified,
              type: file.type,
              file,
            });
          } catch {
            // Skip unreadable system files gracefully
          }
        } else if (entry.kind === 'directory') {
          await walk(entry, rel);
        }
      }
    } catch {
      // Skip protected directories gracefully
    }
  }

  await walk(rootHandle, rootHandle.name);
  const index = buildLocalIndex(collected, rootHandle.name);
  return { index, truncated };
}

/**
 * Universal fallback builder for `<input type="file" webkitdirectory multiple />`.
 * Works across Firefox, Safari, Chrome, and inside sandboxed preview iframes.
 */
export function readDirectoryFromFileList(
  fileList: FileList | File[],
  maxFiles = MAX_LOCAL_FILES,
): { index: LocalIndexResult; truncated: boolean } {
  const arr = Array.from(fileList);
  const truncated = arr.length > maxFiles;
  const slice = truncated ? arr.slice(0, maxFiles) : arr;

  const raw: RawLocalFile[] = slice.map((file) => {
    const rel =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    return {
      relativePath: rel,
      size: file.size,
      lastModified: file.lastModified,
      type: file.type,
      file,
    };
  });

  const index = buildLocalIndex(raw, 'Local Folder');
  return { index, truncated };
}

/**
 * Attempts to open the native browser folder picker (`showDirectoryPicker`).
 * If unsupported or blocked by a cross-origin iframe (`SecurityError`), returns
 * `'fallback-needed'` so the caller can click the hidden `webkitdirectory` input.
 */
export async function pickLocalDirectory(): Promise<PickLocalResult> {
  const win = window as Window & {
    showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<DirectoryHandleLike>;
  };

  if (typeof win.showDirectoryPicker !== 'function') {
    return { status: 'fallback-needed' };
  }

  try {
    const handle = await win.showDirectoryPicker({ mode: 'read' });
    const { index, truncated } = await readDirectoryFromHandle(handle);
    return { status: 'loaded', index, truncated, source: 'fs-access' };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'AbortError') {
      return { status: 'cancelled' };
    }
    // SecurityError (e.g., cross-origin iframe) or NotAllowedError -> use input fallback
    return { status: 'fallback-needed' };
  }
}
