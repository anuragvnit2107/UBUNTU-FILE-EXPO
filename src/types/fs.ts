export type DirectoryIconKind =
  | 'desktop'
  | 'videos'
  | 'music'
  | 'pictures'
  | 'documents'
  | 'downloads'
  | 'generic';

export type FileKind =
  | 'folder'
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'archive'
  | 'code'
  | 'iso'
  | 'binary'
  | 'other';

export interface FileEntry {
  id: string;
  name: string;
  path: string;
  parentPath: string;
  kind: FileKind;
  sizeBytes: number;
  modifiedAt: string; // ISO date string
  accessedAt: string; // ISO date string
  permissions?: string;
  mimeType?: string;
  extension?: string;
  description?: string;
  iconKind?: DirectoryIconKind;
  isHidden?: boolean;
  /** Original path saved when moved to simulated Trash */
  originalParentPath?: string;
  deletedAt?: string;
  inTrash?: boolean;
}

export interface DiskPartition {
  id: string;
  name: string;
  mountPath: string;
  deviceNode: string;
  fsType: string;
  usedBytes: number;
  totalBytes: number;
  isRemovable: boolean;
  isMounted: boolean;
  showUsageBar: boolean;
  iconKind: 'internal' | 'usb';
  /** Optional custom subtitle replacing formatted GB/GB (used for real local folder breakdowns) */
  usageLabel?: string;
}

export interface NetworkHost {
  id: string;
  name: string;
  protocol: 'SMB' | 'SFTP' | 'NFS';
  address: string;
  shareCount: number;
  status: 'reachable' | 'offline';
  workgroup: string;
  description: string;
}

export type SpecialView = 'computer' | 'recent' | 'trash' | 'network';

export interface LocationState {
  type: 'special' | 'directory';
  view?: SpecialView;
  path: string; // e.g. 'computer://', 'recent://', 'trash://', 'network://', '/home/user/Downloads', '/media/user/CollageHDD'
  label: string;
}

export interface TabState {
  id: string;
  location: LocationState;
  history: LocationState[];
  historyIndex: number;
}

export type ViewMode = 'grid' | 'list';
export type SortField = 'name' | 'size' | 'modifiedAt' | 'kind';
export type SortDirection = 'asc' | 'desc';

export interface FileSystemSnapshot {
  entries: FileEntry[];
  partitions: DiskPartition[];
  networkHosts: NetworkHost[];
}

export interface OperationResult<T = void> {
  ok: boolean;
  message?: string;
  data?: T;
}

export interface BreadcrumbSegment {
  label: string;
  path: string;
  isSpecial?: boolean;
  specialView?: SpecialView;
}
