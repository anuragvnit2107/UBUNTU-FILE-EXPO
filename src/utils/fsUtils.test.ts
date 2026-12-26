import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GB,
  MB,
  KB,
  formatDiskGB,
  formatDiskUsage,
  calculateUsagePercent,
  formatFileSize,
  formatFileKindLabel,
  formatItemCount,
  validateEntryName,
  sortEntries,
  filterEntries,
  generateUniqueFolderName,
  buildBreadcrumbs,
} from './fsUtils';
import type { DiskPartition, FileEntry } from '../types/fs';

test('formatDiskGB and formatDiskUsage match reference labels', () => {
  assert.equal(formatDiskGB(18.5 * GB), '18.5 GB');
  assert.equal(formatDiskGB(300 * GB), '300 GB');
  assert.equal(formatDiskUsage(18.5 * GB, 77.3 * GB), '18.5 GB/77.3 GB');
  assert.equal(formatDiskUsage(168.8 * GB, 300 * GB), '168.8 GB/300 GB');
  assert.equal(formatDiskUsage(234.6 * GB, 400 * GB), '234.6 GB/400 GB');
  assert.equal(formatDiskUsage(40.2 * GB, 150 * GB), '40.2 GB/150 GB');
  assert.equal(formatDiskUsage(81.4 * GB, 237.4 * GB), '81.4 GB/237.4 GB');
});

test('calculateUsagePercent clamps values cleanly between 0 and 100', () => {
  assert.equal(Math.round(calculateUsagePercent(150 * GB, 300 * GB)), 50);
  assert.equal(calculateUsagePercent(-5, 100), 0);
  assert.equal(calculateUsagePercent(500, 100), 100);
  assert.equal(calculateUsagePercent(50, 0), 0);
});

test('formatFileSize handles folders and units cleanly', () => {
  assert.equal(formatFileSize(100, 'folder'), '--');
  assert.equal(formatFileSize(0, 'other'), '0 B');
  assert.equal(formatFileSize(512, 'document'), '512 B');
  assert.equal(formatFileSize(2.4 * KB, 'document'), '2.4 KB');
  assert.equal(formatFileSize(14 * MB, 'archive'), '14 MB');
  assert.equal(formatFileSize(3.1 * GB, 'iso'), '3.1 GB');
});

test('formatItemCount handles singular and plural counts', () => {
  assert.equal(formatItemCount(0), '0 items');
  assert.equal(formatItemCount(1), '1 item');
  assert.equal(formatItemCount(12), '12 items');
});

test('validateEntryName rejects empty, slashes, reserved, and duplicates', () => {
  assert.equal(validateEntryName('   ', []).valid, false);
  assert.equal(validateEntryName('a/b', []).valid, false);
  assert.equal(validateEntryName('..', []).valid, false);
  assert.equal(validateEntryName('Docs', ['docs']).valid, false);
  assert.deepEqual(validateEntryName('  Reports  ', ['docs']), {
    valid: true,
    name: 'Reports',
  });
});

test('generateUniqueFolderName increments suffix on collisions', () => {
  assert.equal(generateUniqueFolderName([]), 'New Folder');
  assert.equal(generateUniqueFolderName(['New Folder']), 'New Folder 2');
  assert.equal(generateUniqueFolderName(['new folder', 'New Folder 2']), 'New Folder 3');
});

test('sortEntries keeps folders ahead of files and respects sort direction', () => {
  const sample: FileEntry[] = [
    {
      id: '1',
      name: 'z-file.txt',
      path: '/z-file.txt',
      parentPath: '/',
      kind: 'document',
      sizeBytes: 500,
      modifiedAt: '2026-12-01T00:00:00Z',
      accessedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: '2',
      name: 'b-folder',
      path: '/b-folder',
      parentPath: '/',
      kind: 'folder',
      sizeBytes: 0,
      modifiedAt: '2026-12-02T00:00:00Z',
      accessedAt: '2026-12-02T00:00:00Z',
    },
    {
      id: '3',
      name: 'a-file.txt',
      path: '/a-file.txt',
      parentPath: '/',
      kind: 'document',
      sizeBytes: 100,
      modifiedAt: '2026-12-03T00:00:00Z',
      accessedAt: '2026-12-03T00:00:00Z',
    },
  ];

  const sortedAsc = sortEntries(sample, 'name', 'asc');
  assert.deepEqual(
    sortedAsc.map((e) => e.name),
    ['b-folder', 'a-file.txt', 'z-file.txt'],
  );

  const sortedSizeDesc = sortEntries(sample, 'size', 'desc');
  assert.deepEqual(
    sortedSizeDesc.map((e) => e.name),
    ['b-folder', 'z-file.txt', 'a-file.txt'],
  );
});

test('filterEntries hides dotfiles unless enabled and matches query', () => {
  const sample: FileEntry[] = [
    {
      id: '1',
      name: '.hidden',
      path: '/home/user/.hidden',
      parentPath: '/home/user',
      kind: 'code',
      sizeBytes: 10,
      modifiedAt: '2026-12-01T00:00:00Z',
      accessedAt: '2026-12-01T00:00:00Z',
      isHidden: true,
    },
    {
      id: '2',
      name: 'notes.md',
      path: '/home/user/notes.md',
      parentPath: '/home/user',
      kind: 'document',
      sizeBytes: 20,
      modifiedAt: '2026-12-01T00:00:00Z',
      accessedAt: '2026-12-01T00:00:00Z',
    },
  ];

  assert.equal(filterEntries(sample, '', false).length, 1);
  assert.equal(filterEntries(sample, '', true).length, 2);
  assert.equal(filterEntries(sample, 'notes', false).length, 1);
  assert.equal(filterEntries(sample, 'missing', true).length, 0);
});

test('buildBreadcrumbs resolves partition roots and nested subdirectories', () => {
  const partitions: DiskPartition[] = [
    {
      id: 'p1',
      name: 'Collage HDD',
      mountPath: '/media/user/Collage HDD',
      deviceNode: '/dev/sda1',
      fsType: 'ntfs',
      usedBytes: 100,
      totalBytes: 200,
      isRemovable: false,
      isMounted: true,
      showUsageBar: true,
      iconKind: 'internal',
    },
  ];

  const crumbs = buildBreadcrumbs(
    {
      type: 'directory',
      path: '/media/user/Collage HDD/Semester 5',
      label: 'Semester 5',
    },
    partitions,
  );
  assert.deepEqual(
    crumbs.map((c) => c.label),
    ['Computer', 'Collage HDD', 'Semester 5'],
  );
});

test('formatFileKindLabel returns human-readable type labels', () => {
  assert.equal(formatFileKindLabel('iso'), 'ISO Image');
  assert.equal(formatFileKindLabel('folder'), 'Folder');
  assert.equal(formatFileKindLabel('document'), 'Document');
  assert.equal(formatFileKindLabel('archive'), 'Archive');
});
