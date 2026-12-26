/**
 * Single swappable mock-data & async filesystem adapter.
 *
 * All hardcoded folders, disks, used/total GB values, network hosts, and
 * trash items live here behind async functions so you can replace them with
 * real Linux/GNOME calls (Tauri `invoke`, Electron IPC, or a local backend)
 * without changing any UI component.
 *
 * Safety: All delete actions are simulated by routing items to the Trash list
 * (`inTrash = true`). Trash starts empty (0 items).
 */

import type {
  DiskPartition,
  FileEntry,
  FileSystemSnapshot,
  NetworkHost,
  OperationResult,
} from '../types/fs';
import {
  GB,
  KB,
  MB,
  generateUniqueFolderName,
  joinPath,
  validateEntryName,
} from '../utils/fsUtils';

const STORAGE_KEY = 'deepdesk_files_state_v2';
export const HOME_ROOT = '/home/user';

/** Seed: The 6 primary user directories shown in "My Directories" */
const SEED_HOME_DIRECTORIES: FileEntry[] = [
  {
    id: 'dir-desktop',
    name: 'Desktop',
    path: `${HOME_ROOT}/Desktop`,
    parentPath: HOME_ROOT,
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-25T18:10:00Z',
    accessedAt: '2026-12-25T22:45:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'desktop',
    description: 'Desktop shortcuts and active workspace files',
  },
  {
    id: 'dir-videos',
    name: 'Videos',
    path: `${HOME_ROOT}/Videos`,
    parentPath: HOME_ROOT,
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-22T14:20:00Z',
    accessedAt: '2026-12-24T19:15:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'videos',
    description: 'Screen recordings and local video clips',
  },
  {
    id: 'dir-music',
    name: 'Music',
    path: `${HOME_ROOT}/Music`,
    parentPath: HOME_ROOT,
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-18T11:05:00Z',
    accessedAt: '2026-12-23T21:00:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'music',
    description: 'Audio tracks, albums, and podcast episodes',
  },
  {
    id: 'dir-pictures',
    name: 'Pictures',
    path: `${HOME_ROOT}/Pictures`,
    parentPath: HOME_ROOT,
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-24T16:40:00Z',
    accessedAt: '2026-12-25T20:30:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'pictures',
    description: 'Screenshots, wallpapers, and photo albums',
  },
  {
    id: 'dir-documents',
    name: 'Documents',
    path: `${HOME_ROOT}/Documents`,
    parentPath: HOME_ROOT,
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-25T12:15:00Z',
    accessedAt: '2026-12-25T21:10:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'documents',
    description: 'Notes, college assignments, and PDFs',
  },
  {
    id: 'dir-downloads',
    name: 'Downloads',
    path: `${HOME_ROOT}/Downloads`,
    parentPath: HOME_ROOT,
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-25T21:55:00Z',
    accessedAt: '2026-12-25T22:50:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'downloads',
    description: 'Downloaded installers, archives, and documents',
  },
];

/** Seed: Mounted partitions and removable USB media shown in "Disks" & Sidebar */
const SEED_PARTITIONS: DiskPartition[] = [
  {
    id: 'disk-root-volume',
    name: '77.3 GB Volume',
    mountPath: '/',
    deviceNode: '/dev/nvme0n1p5',
    fsType: 'ext4',
    usedBytes: 18.5 * GB,
    totalBytes: 77.3 * GB,
    isRemovable: false,
    isMounted: true,
    showUsageBar: true,
    iconKind: 'internal',
  },
  {
    id: 'disk-collage-hdd',
    name: 'Collage HDD',
    mountPath: '/media/user/Collage HDD',
    deviceNode: '/dev/sda1',
    fsType: 'ntfs',
    usedBytes: 168.8 * GB,
    totalBytes: 300 * GB,
    isRemovable: false,
    isMounted: true,
    showUsageBar: true,
    iconKind: 'internal',
  },
  {
    id: 'disk-media-hdd',
    name: 'Media HDD',
    mountPath: '/media/user/Media HDD',
    deviceNode: '/dev/sda2',
    fsType: 'ext4',
    usedBytes: 234.6 * GB,
    totalBytes: 400 * GB,
    isRemovable: false,
    isMounted: true,
    showUsageBar: true,
    iconKind: 'internal',
  },
  {
    id: 'disk-software-hdd',
    name: 'Software HDD',
    mountPath: '/media/user/Software HDD',
    deviceNode: '/dev/sda3',
    fsType: 'ntfs',
    usedBytes: 40.2 * GB,
    totalBytes: 150 * GB,
    isRemovable: false,
    isMounted: true,
    showUsageBar: true,
    iconKind: 'internal',
  },
  {
    id: 'disk-windows-ssd',
    name: 'Windows SSD',
    mountPath: '/media/user/Windows SSD',
    deviceNode: '/dev/nvme0n1p3',
    fsType: 'ntfs',
    usedBytes: 81.4 * GB,
    totalBytes: 237.4 * GB,
    isRemovable: false,
    isMounted: true,
    showUsageBar: true,
    iconKind: 'internal',
  },
  {
    id: 'disk-ventoy',
    name: 'Ventoy',
    mountPath: '/media/user/Ventoy',
    deviceNode: '/dev/sdb1',
    fsType: 'exfat',
    usedBytes: 14.2 * GB,
    totalBytes: 32 * GB,
    isRemovable: true,
    isMounted: true,
    showUsageBar: false,
    iconKind: 'usb',
  },
];

/** Seed: Sample nested files & subfolders across directories and disks */
const SEED_CHILDREN: FileEntry[] = [
  // Desktop
  {
    id: 'f-desktop-1',
    name: 'Project Notes',
    path: `${HOME_ROOT}/Desktop/Project Notes`,
    parentPath: `${HOME_ROOT}/Desktop`,
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-24T10:15:00Z',
    accessedAt: '2026-12-25T19:00:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-desktop-2',
    name: 'gnome-shortcuts.md',
    path: `${HOME_ROOT}/Desktop/gnome-shortcuts.md`,
    parentPath: `${HOME_ROOT}/Desktop`,
    kind: 'document',
    sizeBytes: 14.2 * KB,
    modifiedAt: '2026-12-25T17:40:00Z',
    accessedAt: '2026-12-25T22:00:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'text/markdown',
    extension: 'md',
    description: 'Reference list of desktop tiling and launcher keybindings.',
  },
  {
    id: 'f-desktop-3',
    name: 'file-manager-spec.pdf',
    path: `${HOME_ROOT}/Desktop/file-manager-spec.pdf`,
    parentPath: `${HOME_ROOT}/Desktop`,
    kind: 'document',
    sizeBytes: 2.4 * MB,
    modifiedAt: '2026-12-23T09:12:00Z',
    accessedAt: '2026-12-25T18:30:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'application/pdf',
    extension: 'pdf',
    description: 'UI component layout notes for the Linux wrapper.',
  },
  {
    id: 'f-desktop-4',
    name: '.desktop-layout.json',
    path: `${HOME_ROOT}/Desktop/.desktop-layout.json`,
    parentPath: `${HOME_ROOT}/Desktop`,
    kind: 'code',
    sizeBytes: 3.1 * KB,
    modifiedAt: '2026-12-20T08:00:00Z',
    accessedAt: '2026-12-25T15:00:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'application/json',
    extension: 'json',
    isHidden: true,
    description: 'Saved icon grid coordinates (hidden dotfile).',
  },

  // Downloads
  {
    id: 'f-dl-1',
    name: 'debian-13-live-amd64.iso',
    path: `${HOME_ROOT}/Downloads/debian-13-live-amd64.iso`,
    parentPath: `${HOME_ROOT}/Downloads`,
    kind: 'iso',
    sizeBytes: 3.1 * GB,
    modifiedAt: '2026-12-25T20:10:00Z',
    accessedAt: '2026-12-25T22:15:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'application/x-iso9660-image',
    extension: 'iso',
    description: 'Bootable Linux live image queued for Ventoy USB.',
  },
  {
    id: 'f-dl-2',
    name: 'gtk4-theme-pack.tar.xz',
    path: `${HOME_ROOT}/Downloads/gtk4-theme-pack.tar.xz`,
    parentPath: `${HOME_ROOT}/Downloads`,
    kind: 'archive',
    sizeBytes: 42.6 * MB,
    modifiedAt: '2026-12-25T14:22:00Z',
    accessedAt: '2026-12-25T18:50:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'application/x-xz',
    extension: 'xz',
    description: 'Dark desktop icon and window decorator bundle.',
  },
  {
    id: 'f-dl-3',
    name: 'tauri-fs-bridge-starter.zip',
    path: `${HOME_ROOT}/Downloads/tauri-fs-bridge-starter.zip`,
    parentPath: `${HOME_ROOT}/Downloads`,
    kind: 'archive',
    sizeBytes: 8.9 * MB,
    modifiedAt: '2026-12-24T19:05:00Z',
    accessedAt: '2026-12-25T11:30:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'application/zip',
    extension: 'zip',
    description: 'Boilerplate Rust commands for local directory listing.',
  },
  {
    id: 'f-dl-4',
    name: 'semester-timetable.pdf',
    path: `${HOME_ROOT}/Downloads/semester-timetable.pdf`,
    parentPath: `${HOME_ROOT}/Downloads`,
    kind: 'document',
    sizeBytes: 1.2 * MB,
    modifiedAt: '2026-12-21T07:45:00Z',
    accessedAt: '2026-12-24T12:00:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'application/pdf',
    extension: 'pdf',
  },
  {
    id: 'f-dl-5',
    name: 'wallpaper-forest-dark.png',
    path: `${HOME_ROOT}/Downloads/wallpaper-forest-dark.png`,
    parentPath: `${HOME_ROOT}/Downloads`,
    kind: 'image',
    sizeBytes: 6.4 * MB,
    modifiedAt: '2026-12-23T21:18:00Z',
    accessedAt: '2026-12-25T09:05:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'image/png',
    extension: 'png',
  },

  // Documents
  {
    id: 'f-doc-1',
    name: 'Operating Systems Lab',
    path: `${HOME_ROOT}/Documents/Operating Systems Lab`,
    parentPath: `${HOME_ROOT}/Documents`,
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-22T16:30:00Z',
    accessedAt: '2026-12-25T16:00:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-doc-2',
    name: 'architecture-notes.txt',
    path: `${HOME_ROOT}/Documents/architecture-notes.txt`,
    parentPath: `${HOME_ROOT}/Documents`,
    kind: 'document',
    sizeBytes: 28.4 * KB,
    modifiedAt: '2026-12-25T11:20:00Z',
    accessedAt: '2026-12-25T19:45:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'text/plain',
    extension: 'txt',
    description: 'Notes on separating mock filesystem calls from UI components.',
  },
  {
    id: 'f-doc-3',
    name: 'budget-2026.csv',
    path: `${HOME_ROOT}/Documents/budget-2026.csv`,
    parentPath: `${HOME_ROOT}/Documents`,
    kind: 'document',
    sizeBytes: 96 * KB,
    modifiedAt: '2026-12-19T13:15:00Z',
    accessedAt: '2026-12-24T08:40:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'text/csv',
    extension: 'csv',
  },
  {
    id: 'f-doc-4',
    name: 'mockFilesystem.backup.ts',
    path: `${HOME_ROOT}/Documents/mockFilesystem.backup.ts`,
    parentPath: `${HOME_ROOT}/Documents`,
    kind: 'code',
    sizeBytes: 18.7 * KB,
    modifiedAt: '2026-12-25T10:05:00Z',
    accessedAt: '2026-12-25T20:00:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'text/typescript',
    extension: 'ts',
  },

  // Pictures
  {
    id: 'f-pic-1',
    name: 'Screenshots',
    path: `${HOME_ROOT}/Pictures/Screenshots`,
    parentPath: `${HOME_ROOT}/Pictures`,
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-25T22:30:00Z',
    accessedAt: '2026-12-25T22:40:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-pic-2',
    name: 'Screenshot_From_2026-12-26.png',
    path: `${HOME_ROOT}/Pictures/Screenshot_From_2026-12-26.png`,
    parentPath: `${HOME_ROOT}/Pictures`,
    kind: 'image',
    sizeBytes: 1.8 * MB,
    modifiedAt: '2026-12-25T22:30:00Z',
    accessedAt: '2026-12-25T22:55:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'image/png',
    extension: 'png',
    description: 'Reference file manager screenshot.',
  },
  {
    id: 'f-pic-3',
    name: 'mountain-dusk.jpg',
    path: `${HOME_ROOT}/Pictures/mountain-dusk.jpg`,
    parentPath: `${HOME_ROOT}/Pictures`,
    kind: 'image',
    sizeBytes: 4.5 * MB,
    modifiedAt: '2026-12-14T18:50:00Z',
    accessedAt: '2026-12-22T15:10:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'image/jpeg',
    extension: 'jpg',
  },

  // Videos
  {
    id: 'f-vid-1',
    name: 'gnome-workspace-tour.mp4',
    path: `${HOME_ROOT}/Videos/gnome-workspace-tour.mp4`,
    parentPath: `${HOME_ROOT}/Videos`,
    kind: 'video',
    sizeBytes: 214 * MB,
    modifiedAt: '2026-12-22T14:20:00Z',
    accessedAt: '2026-12-24T17:40:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'video/mp4',
    extension: 'mp4',
  },
  {
    id: 'f-vid-2',
    name: 'kernel-build-timelapse.mkv',
    path: `${HOME_ROOT}/Videos/kernel-build-timelapse.mkv`,
    parentPath: `${HOME_ROOT}/Videos`,
    kind: 'video',
    sizeBytes: 680 * MB,
    modifiedAt: '2026-12-15T20:40:00Z',
    accessedAt: '2026-12-21T21:15:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'video/x-matroska',
    extension: 'mkv',
  },

  // Music
  {
    id: 'f-mus-1',
    name: 'late-night-ambient.flac',
    path: `${HOME_ROOT}/Music/late-night-ambient.flac`,
    parentPath: `${HOME_ROOT}/Music`,
    kind: 'audio',
    sizeBytes: 38.4 * MB,
    modifiedAt: '2026-12-18T11:05:00Z',
    accessedAt: '2026-12-25T21:20:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'audio/flac',
    extension: 'flac',
  },
  {
    id: 'f-mus-2',
    name: 'linux-unplugged-ep.mp3',
    path: `${HOME_ROOT}/Music/linux-unplugged-ep.mp3`,
    parentPath: `${HOME_ROOT}/Music`,
    kind: 'audio',
    sizeBytes: 54.1 * MB,
    modifiedAt: '2026-12-16T09:10:00Z',
    accessedAt: '2026-12-23T08:30:00Z',
    permissions: '-rw-r--r--',
    mimeType: 'audio/mpeg',
    extension: 'mp3',
  },

  // 77.3 GB Volume (root /)
  {
    id: 'f-root-etc',
    name: 'etc',
    path: '/etc',
    parentPath: '/',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-20T04:00:00Z',
    accessedAt: '2026-12-25T22:00:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
    description: 'System configuration files',
  },
  {
    id: 'f-root-home',
    name: 'home',
    path: '/home',
    parentPath: '/',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-25T10:00:00Z',
    accessedAt: '2026-12-25T22:55:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-root-usr',
    name: 'usr',
    path: '/usr',
    parentPath: '/',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-19T06:20:00Z',
    accessedAt: '2026-12-25T21:00:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-root-var',
    name: 'var',
    path: '/var',
    parentPath: '/',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-25T22:45:00Z',
    accessedAt: '2026-12-25T22:50:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-root-fstab',
    name: 'fstab.example',
    path: '/fstab.example',
    parentPath: '/',
    kind: 'document',
    sizeBytes: 2.1 * KB,
    modifiedAt: '2026-11-30T12:00:00Z',
    accessedAt: '2026-12-20T12:00:00Z',
    permissions: '-rw-r--r--',
    extension: 'example',
  },

  // Collage HDD
  {
    id: 'f-col-1',
    name: 'Semester 5',
    path: '/media/user/Collage HDD/Semester 5',
    parentPath: '/media/user/Collage HDD',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-10T15:30:00Z',
    accessedAt: '2026-12-24T10:15:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-col-2',
    name: 'Lab Recordings',
    path: '/media/user/Collage HDD/Lab Recordings',
    parentPath: '/media/user/Collage HDD',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-08T09:40:00Z',
    accessedAt: '2026-12-20T14:20:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-col-3',
    name: 'capstone-presentation.pdf',
    path: '/media/user/Collage HDD/capstone-presentation.pdf',
    parentPath: '/media/user/Collage HDD',
    kind: 'document',
    sizeBytes: 18.2 * MB,
    modifiedAt: '2026-12-12T17:10:00Z',
    accessedAt: '2026-12-23T19:00:00Z',
    permissions: '-rw-r--r--',
    extension: 'pdf',
  },

  // Media HDD
  {
    id: 'f-med-1',
    name: 'Documentaries',
    path: '/media/user/Media HDD/Documentaries',
    parentPath: '/media/user/Media HDD',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-05T20:00:00Z',
    accessedAt: '2026-12-23T22:00:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-med-2',
    name: 'Raw Photography',
    path: '/media/user/Media HDD/Raw Photography',
    parentPath: '/media/user/Media HDD',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-11T16:45:00Z',
    accessedAt: '2026-12-24T13:30:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-med-3',
    name: 'archive-2026-backup.tar.gz',
    path: '/media/user/Media HDD/archive-2026-backup.tar.gz',
    parentPath: '/media/user/Media HDD',
    kind: 'archive',
    sizeBytes: 12.4 * GB,
    modifiedAt: '2026-12-01T02:15:00Z',
    accessedAt: '2026-12-18T11:00:00Z',
    permissions: '-rw-r--r--',
    extension: 'gz',
  },

  // Software HDD
  {
    id: 'f-sw-1',
    name: 'Linux AppImages',
    path: '/media/user/Software HDD/Linux AppImages',
    parentPath: '/media/user/Software HDD',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-17T10:30:00Z',
    accessedAt: '2026-12-25T15:10:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-sw-2',
    name: 'Dev Toolchains',
    path: '/media/user/Software HDD/Dev Toolchains',
    parentPath: '/media/user/Software HDD',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-14T11:20:00Z',
    accessedAt: '2026-12-24T18:05:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-sw-3',
    name: 'vscode-linux-x64.tar.gz',
    path: '/media/user/Software HDD/vscode-linux-x64.tar.gz',
    parentPath: '/media/user/Software HDD',
    kind: 'archive',
    sizeBytes: 112 * MB,
    modifiedAt: '2026-12-09T09:00:00Z',
    accessedAt: '2026-12-20T17:45:00Z',
    permissions: '-rw-r--r--',
    extension: 'gz',
  },

  // Windows SSD
  {
    id: 'f-win-1',
    name: 'Program Files',
    path: '/media/user/Windows SSD/Program Files',
    parentPath: '/media/user/Windows SSD',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-11-28T09:00:00Z',
    accessedAt: '2026-12-15T12:00:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-win-2',
    name: 'Users',
    path: '/media/user/Windows SSD/Users',
    parentPath: '/media/user/Windows SSD',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-18T18:00:00Z',
    accessedAt: '2026-12-24T20:10:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },
  {
    id: 'f-win-3',
    name: 'Windows',
    path: '/media/user/Windows SSD/Windows',
    parentPath: '/media/user/Windows SSD',
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: '2026-12-10T04:00:00Z',
    accessedAt: '2026-12-19T09:30:00Z',
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
  },

  // Ventoy USB
  {
    id: 'f-ven-1',
    name: 'fedora-workstation-live.iso',
    path: '/media/user/Ventoy/fedora-workstation-live.iso',
    parentPath: '/media/user/Ventoy',
    kind: 'iso',
    sizeBytes: 2.3 * GB,
    modifiedAt: '2026-12-20T12:30:00Z',
    accessedAt: '2026-12-24T11:45:00Z',
    permissions: '-rw-r--r--',
    extension: 'iso',
  },
  {
    id: 'f-ven-2',
    name: 'ubuntu-24.04-desktop.iso',
    path: '/media/user/Ventoy/ubuntu-24.04-desktop.iso',
    parentPath: '/media/user/Ventoy',
    kind: 'iso',
    sizeBytes: 5.7 * GB,
    modifiedAt: '2026-12-12T15:00:00Z',
    accessedAt: '2026-12-21T09:20:00Z',
    permissions: '-rw-r--r--',
    extension: 'iso',
  },
  {
    id: 'f-ven-3',
    name: 'archlinux-x86_64.iso',
    path: '/media/user/Ventoy/archlinux-x86_64.iso',
    parentPath: '/media/user/Ventoy',
    kind: 'iso',
    sizeBytes: 1.1 * GB,
    modifiedAt: '2026-12-16T18:10:00Z',
    accessedAt: '2026-12-22T20:00:00Z',
    permissions: '-rw-r--r--',
    extension: 'iso',
  },
  {
    id: 'f-ven-4',
    name: 'ventoy.json',
    path: '/media/user/Ventoy/ventoy.json',
    parentPath: '/media/user/Ventoy',
    kind: 'code',
    sizeBytes: 1.4 * KB,
    modifiedAt: '2026-12-16T18:15:00Z',
    accessedAt: '2026-12-22T20:05:00Z',
    permissions: '-rw-r--r--',
    extension: 'json',
    description: 'Ventoy boot theme and menu configuration.',
  },

  // Nested inside Project Notes
  {
    id: 'f-nested-1',
    name: 'tauri-checklist.md',
    path: `${HOME_ROOT}/Desktop/Project Notes/tauri-checklist.md`,
    parentPath: `${HOME_ROOT}/Desktop/Project Notes`,
    kind: 'document',
    sizeBytes: 6.8 * KB,
    modifiedAt: '2026-12-25T16:20:00Z',
    accessedAt: '2026-12-25T21:15:00Z',
    permissions: '-rw-r--r--',
    extension: 'md',
    description: 'Steps to wire mockFilesystem.ts into native Rust commands.',
  },

  // Nested inside Pictures/Screenshots
  {
    id: 'f-nested-2',
    name: 'sidebar-alignment-v2.png',
    path: `${HOME_ROOT}/Pictures/Screenshots/sidebar-alignment-v2.png`,
    parentPath: `${HOME_ROOT}/Pictures/Screenshots`,
    kind: 'image',
    sizeBytes: 1.1 * MB,
    modifiedAt: '2026-12-25T22:10:00Z',
    accessedAt: '2026-12-25T22:30:00Z',
    permissions: '-rw-r--r--',
    extension: 'png',
  },
];

/** Seed: Local network hosts shown in "Computers in LAN" */
const SEED_NETWORK_HOSTS: NetworkHost[] = [
  {
    id: 'net-nas',
    name: 'Home-NAS',
    protocol: 'SMB',
    address: 'smb://192.168.1.24',
    shareCount: 4,
    status: 'reachable',
    workgroup: 'WORKGROUP',
    description: 'Shared media library, backups, and family photo archive.',
  },
  {
    id: 'net-thinkpad',
    name: 'ThinkPad-Workstation',
    protocol: 'SFTP',
    address: 'sftp://192.168.1.41:22',
    shareCount: 2,
    status: 'reachable',
    workgroup: 'HOME.LOCAL',
    description: 'Development laptop on local Wi-Fi.',
  },
  {
    id: 'net-rpi',
    name: 'RaspberryPi-Lab',
    protocol: 'NFS',
    address: 'nfs://192.168.1.88/exports',
    shareCount: 1,
    status: 'offline',
    workgroup: 'HOME.LOCAL',
    description: 'Offline lab server node.',
  },
];

/** Seed: Trash items (empty by default) */
const SEED_TRASH_ITEMS: FileEntry[] = [];

function createSeedSnapshot(): FileSystemSnapshot {
  return {
    entries: [...SEED_HOME_DIRECTORIES, ...SEED_CHILDREN, ...SEED_TRASH_ITEMS].map((e) => ({
      ...e,
    })),
    partitions: SEED_PARTITIONS.map((p) => ({ ...p })),
    networkHosts: SEED_NETWORK_HOSTS.map((h) => ({ ...h })),
  };
}

function loadState(): FileSystemSnapshot {
  if (typeof window === 'undefined') {
    return createSeedSnapshot();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedSnapshot();
    const parsed = JSON.parse(raw) as Partial<FileSystemSnapshot>;
    if (!Array.isArray(parsed.entries) || !Array.isArray(parsed.partitions)) {
      return createSeedSnapshot();
    }
    return {
      entries: parsed.entries,
      partitions: parsed.partitions,
      networkHosts: Array.isArray(parsed.networkHosts)
        ? parsed.networkHosts
        : SEED_NETWORK_HOSTS.map((h) => ({ ...h })),
    };
  } catch {
    return createSeedSnapshot();
  }
}

function saveState(state: FileSystemSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in preview sandbox
  }
}

let memoryState: FileSystemSnapshot = loadState();

function cloneSnapshot(s: FileSystemSnapshot): FileSystemSnapshot {
  return {
    entries: s.entries.map((e) => ({ ...e })),
    partitions: s.partitions.map((p) => ({ ...p })),
    networkHosts: s.networkHosts.map((h) => ({ ...h })),
  };
}

/**
 * Returns primary user directories shown in "My Directories".
 * Replace with a Tauri/Electron call returning the user's XDG directories.
 */
export async function getDirectories(): Promise<FileEntry[]> {
  return memoryState.entries
    .filter((e) => e.parentPath === HOME_ROOT && e.kind === 'folder' && !e.inTrash)
    .map((e) => ({ ...e }));
}

/**
 * Returns mounted disks and removable drives with used/total byte sizes.
 * Replace with a Tauri/Electron call reading df / lsblk / gio mounts.
 */
export async function getDisks(): Promise<DiskPartition[]> {
  return memoryState.partitions.map((p) => ({ ...p }));
}

/**
 * Returns items currently stored in Trash (empty by default).
 * Replace with a Tauri/Electron call reading `~/.local/share/Trash/info`.
 */
export async function getTrashItems(): Promise<FileEntry[]> {
  return memoryState.entries
    .filter((e) => e.inTrash)
    .sort(
      (a, b) =>
        new Date(b.deletedAt ?? b.modifiedAt).getTime() -
        new Date(a.deletedAt ?? a.modifiedAt).getTime(),
    )
    .map((e) => ({ ...e }));
}

/** Returns non-trashed children inside a given directory or mount path. */
export async function getDirectoryEntries(path: string): Promise<FileEntry[]> {
  return memoryState.entries
    .filter((e) => e.parentPath === path && !e.inTrash)
    .map((e) => ({ ...e }));
}

/** Returns recently accessed files (excluding folders & trash). */
export async function getRecentFiles(limit = 30): Promise<FileEntry[]> {
  return memoryState.entries
    .filter((e) => e.kind !== 'folder' && !e.inTrash && !e.isHidden)
    .sort((a, b) => new Date(b.accessedAt).getTime() - new Date(a.accessedAt).getTime())
    .slice(0, limit)
    .map((e) => ({ ...e }));
}

/** Returns simulated LAN hosts for "Computers in LAN". */
export async function getNetworkHosts(): Promise<NetworkHost[]> {
  return memoryState.networkHosts.map((h) => ({ ...h }));
}

/** Searches across all non-trashed entries by name, path, kind, or description. */
export async function searchEntries(query: string, includeHidden = false): Promise<FileEntry[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return memoryState.entries
    .filter((e) => !e.inTrash)
    .filter((e) => includeHidden || !e.isHidden)
    .filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.path.toLowerCase().includes(q) ||
        e.kind.toLowerCase().includes(q) ||
        (e.description?.toLowerCase().includes(q) ?? false),
    )
    .map((e) => ({ ...e }));
}

/** Creates a simulated folder inside `parentPath`. */
export async function createFolder(
  parentPath: string,
  desiredName?: string,
): Promise<OperationResult<FileEntry>> {
  const siblingNames = memoryState.entries
    .filter((e) => e.parentPath === parentPath && !e.inTrash)
    .map((e) => e.name);

  let finalName: string;
  if (desiredName && desiredName.trim()) {
    const check = validateEntryName(desiredName, siblingNames);
    if (!check.valid) {
      return { ok: false, message: check.error };
    }
    finalName = check.name;
  } else {
    finalName = generateUniqueFolderName(siblingNames, 'New Folder');
  }

  const now = new Date().toISOString();
  const entry: FileEntry = {
    id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: finalName,
    path: joinPath(parentPath, finalName),
    parentPath,
    kind: 'folder',
    sizeBytes: 0,
    modifiedAt: now,
    accessedAt: now,
    permissions: 'drwxr-xr-x',
    iconKind: 'generic',
    description: 'Created in simulated workspace',
  };

  memoryState = {
    ...memoryState,
    entries: [...memoryState.entries, entry],
  };
  saveState(memoryState);
  return { ok: true, data: { ...entry }, message: `Created folder "${entry.name}"` };
}

/** Renames a simulated entry (updates child paths if it is a folder). */
export async function renameEntry(id: string, rawNewName: string): Promise<OperationResult<FileEntry>> {
  const target = memoryState.entries.find((e) => e.id === id);
  if (!target) return { ok: false, message: 'Item not found.' };

  const siblingNames = memoryState.entries
    .filter((e) => e.parentPath === target.parentPath && !e.inTrash && e.id !== id)
    .map((e) => e.name);

  const check = validateEntryName(rawNewName, siblingNames);
  if (!check.valid) return { ok: false, message: check.error };

  const oldPath = target.path;
  const newPath = joinPath(target.parentPath, check.name);
  const now = new Date().toISOString();

  const updatedEntries = memoryState.entries.map((entry) => {
    if (entry.id === id) {
      return {
        ...entry,
        name: check.name,
        path: newPath,
        modifiedAt: now,
      };
    }
    if (target.kind === 'folder' && entry.path.startsWith(`${oldPath}/`)) {
      return {
        ...entry,
        path: newPath + entry.path.slice(oldPath.length),
        parentPath:
          entry.parentPath === oldPath
            ? newPath
            : newPath + entry.parentPath.slice(oldPath.length),
      };
    }
    return entry;
  });

  memoryState = { ...memoryState, entries: updatedEntries };
  saveState(memoryState);

  const updated = memoryState.entries.find((e) => e.id === id)!;
  return { ok: true, data: { ...updated }, message: `Renamed to "${check.name}"` };
}

/**
 * Simulated safe delete: moves selected entries to Trash instead of deleting
 * them destructively.
 */
export async function moveToTrash(ids: string[]): Promise<OperationResult<FileEntry[]>> {
  if (ids.length === 0) return { ok: false, message: 'No items selected.' };
  const idSet = new Set(ids);
  const now = new Date().toISOString();
  const moved: FileEntry[] = [];

  const updated = memoryState.entries.map((entry) => {
    if (!idSet.has(entry.id) || entry.inTrash) return entry;
    // Prevent removing the 6 primary home directory roots in simulation
    if (entry.parentPath === HOME_ROOT && entry.kind === 'folder') {
      return entry;
    }
    const next: FileEntry = {
      ...entry,
      inTrash: true,
      originalParentPath: entry.parentPath,
      deletedAt: now,
    };
    moved.push(next);
    return next;
  });

  if (moved.length === 0) {
    return {
      ok: false,
      message: 'Primary system directories are protected in preview mode.',
    };
  }

  memoryState = { ...memoryState, entries: updated };
  saveState(memoryState);
  return {
    ok: true,
    data: moved,
    message:
      moved.length === 1
        ? `Moved "${moved[0].name}" to Trash`
        : `Moved ${moved.length} items to Trash`,
  };
}

/** Restores selected items from simulated Trash back to their original folder. */
export async function restoreFromTrash(ids: string[]): Promise<OperationResult<FileEntry[]>> {
  const idSet = new Set(ids);
  const restored: FileEntry[] = [];

  const updated = memoryState.entries.map((entry) => {
    if (!idSet.has(entry.id) || !entry.inTrash) return entry;
    const next: FileEntry = {
      ...entry,
      inTrash: false,
      parentPath: entry.originalParentPath ?? `${HOME_ROOT}/Downloads`,
      deletedAt: undefined,
      originalParentPath: undefined,
    };
    restored.push(next);
    return next;
  });

  if (restored.length === 0) {
    return { ok: false, message: 'No trashed items found to restore.' };
  }

  memoryState = { ...memoryState, entries: updated };
  saveState(memoryState);
  return {
    ok: true,
    data: restored,
    message:
      restored.length === 1
        ? `Restored "${restored[0].name}"`
        : `Restored ${restored.length} items`,
  };
}

/** Simulates emptying the Trash list (mock only; never deletes real OS files). */
export async function emptyTrash(): Promise<OperationResult<number>> {
  const trashCount = memoryState.entries.filter((e) => e.inTrash).length;
  if (trashCount === 0) {
    return { ok: true, data: 0, message: 'Trash is already empty.' };
  }
  const remaining = memoryState.entries.filter((e) => !e.inTrash);
  memoryState = { ...memoryState, entries: remaining };
  saveState(memoryState);
  return {
    ok: true,
    data: trashCount,
    message:
      trashCount === 1
        ? 'Removed 1 item from simulated Trash'
        : `Removed ${trashCount} items from simulated Trash`,
  };
}

/** Simulates safely ejecting a removable partition such as Ventoy USB. */
export async function ejectPartition(partitionId: string): Promise<OperationResult<DiskPartition>> {
  const target = memoryState.partitions.find((p) => p.id === partitionId);
  if (!target) return { ok: false, message: 'Drive not found.' };
  if (!target.isRemovable) return { ok: false, message: 'Only removable drives can be ejected.' };

  const updated = memoryState.partitions.map((p) =>
    p.id === partitionId ? { ...p, isMounted: false } : p,
  );
  memoryState = { ...memoryState, partitions: updated };
  saveState(memoryState);
  const next = updated.find((p) => p.id === partitionId)!;
  return { ok: true, data: { ...next }, message: `Safely ejected "${target.name}"` };
}

/** Simulates remounting a previously ejected removable partition. */
export async function mountPartition(partitionId: string): Promise<OperationResult<DiskPartition>> {
  const target = memoryState.partitions.find((p) => p.id === partitionId);
  if (!target) return { ok: false, message: 'Drive not found.' };

  const updated = memoryState.partitions.map((p) =>
    p.id === partitionId ? { ...p, isMounted: true } : p,
  );
  memoryState = { ...memoryState, partitions: updated };
  saveState(memoryState);
  const next = updated.find((p) => p.id === partitionId)!;
  return { ok: true, data: { ...next }, message: `Mounted "${target.name}"` };
}

/** Resets simulated filesystem state back to the initial seed snapshot. */
export async function resetMockFilesystem(): Promise<FileSystemSnapshot> {
  memoryState = createSeedSnapshot();
  saveState(memoryState);
  return cloneSnapshot(memoryState);
}
