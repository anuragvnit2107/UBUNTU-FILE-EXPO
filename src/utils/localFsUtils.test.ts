import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLocalIndex,
  getFileExtension,
  inferDirectoryIconKind,
  inferFileKind,
} from './localFsUtils';

describe('localFsUtils', () => {
  it('infers file extensions and kinds accurately', () => {
    assert.equal(getFileExtension('photo.PNG'), 'png');
    assert.equal(getFileExtension('.gitignore'), undefined);
    assert.equal(inferFileKind('archive.tar.gz'), 'archive');
    assert.equal(inferFileKind('notes.md'), 'document');
    assert.equal(inferFileKind('index.tsx'), 'code');
    assert.equal(inferFileKind('clip.mkv'), 'video');
    assert.equal(inferFileKind('song.flac'), 'audio');
    assert.equal(inferFileKind('debian.iso'), 'iso');
    assert.equal(inferFileKind('shot.webp'), 'image');
    assert.equal(inferFileKind('blob', 'image/jpeg'), 'image');
  });

  it('maps well-known folder names to matching icon kinds', () => {
    assert.equal(inferDirectoryIconKind('Desktop'), 'desktop');
    assert.equal(inferDirectoryIconKind('Downloads'), 'downloads');
    assert.equal(inferDirectoryIconKind('Documents'), 'documents');
    assert.equal(inferDirectoryIconKind('Pictures'), 'pictures');
    assert.equal(inferDirectoryIconKind('Videos'), 'videos');
    assert.equal(inferDirectoryIconKind('Music'), 'music');
    assert.equal(inferDirectoryIconKind('Projects'), 'generic');
  });

  it('builds a browsable nested tree and recursive folder sizes from local files', () => {
    const result = buildLocalIndex([
      { relativePath: 'MyPC/Documents/notes.txt', size: 1200, lastModified: 1700000000000, type: 'text/plain' },
      { relativePath: 'MyPC/Documents/Work/spec.pdf', size: 8800, lastModified: 1700000005000, type: 'application/pdf' },
      { relativePath: 'MyPC/Downloads/app.zip', size: 5000, lastModified: 1700000010000, type: 'application/zip' },
      { relativePath: 'MyPC/readme.md', size: 500, lastModified: 1700000020000, type: 'text/markdown' },
    ]);

    assert.equal(result.rootLabel, 'MyPC');
    assert.equal(result.rootPath, '/local/MyPC');
    assert.equal(result.totalFiles, 4);
    assert.equal(result.totalFolders, 3); // Documents, Work, Downloads
    assert.equal(result.totalBytes, 15500);
    assert.equal(result.downloadsPath, '/local/MyPC/Downloads');

    const docs = result.entries.find((e) => e.path === '/local/MyPC/Documents');
    assert.ok(docs);
    assert.equal(docs.sizeBytes, 10000);
    assert.equal(docs.iconKind, 'documents');

    // Storage cards: root + Documents + Downloads
    assert.equal(result.storageCards.length, 3);
    assert.equal(result.storageCards[0].name, 'MyPC');
    assert.equal(result.storageCards[1].name, 'Documents');
    assert.equal(result.storageCards[1].usedBytes, 10000);
  });

  it('handles files without a common prefix using the fallback label', () => {
    const result = buildLocalIndex(
      [
        { relativePath: 'alpha.txt', size: 100, lastModified: 1700000000000, type: 'text/plain' },
        { relativePath: 'sub/beta.png', size: 400, lastModified: 1700000000000, type: 'image/png' },
      ],
      'SelectedFolder',
    );

    assert.equal(result.rootLabel, 'SelectedFolder');
    assert.equal(result.rootPath, '/local/SelectedFolder');
    assert.equal(result.totalFiles, 2);
    assert.equal(result.totalFolders, 1);
  });
});
