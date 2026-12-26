import React from 'react';
import {
  FileArchive,
  FileCode2,
  FileImage,
  FileMusic,
  FileText,
  FileVideo,
  Disc3,
  File as FileIcon,
} from 'lucide-react';
import type { DirectoryIconKind, FileKind } from '../types/fs';

/**
 * Top-left blue desktop file manager logo matching the reference app icon.
 */
export function AppLogoIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="fmLogoBase" x1="4" y1="6" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4bb8ff" />
          <stop offset="1" stopColor="#1b67f5" />
        </linearGradient>
        <linearGradient id="fmLogoLip" x1="6" y1="16" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#72d2ff" />
          <stop offset="1" stopColor="#267cf8" />
        </linearGradient>
      </defs>
      <rect x="4" y="6" width="28" height="24" rx="5" fill="#1759cf" />
      <rect x="6" y="4" width="24" height="8" rx="3" fill="#ffd966" />
      <rect x="8" y="8" width="20" height="7" rx="2" fill="#f8fafc" />
      <rect x="4" y="12" width="28" height="18" rx="4.5" fill="url(#fmLogoBase)" />
      <rect x="4" y="18" width="28" height="12" rx="4.5" fill="url(#fmLogoLip)" />
      <rect x="13" y="22.5" width="10" height="2.6" rx="1.3" fill="#e6f4ff" />
    </svg>
  );
}

/**
 * Glossy cyan-blue-violet folder icon matching the user's coded theme,
 * with crisp rim highlight, frosted glyph badge, and delicate white line-art.
 */
export function DirectoryFolderIcon({
  kind = 'generic',
  className = 'w-[68px] h-[60px]',
}: {
  kind?: DirectoryIconKind;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, '');
  const backGradId = `folder-back-${uid}`;
  const faceGradId = `folder-face-${uid}`;

  return (
    <svg
      viewBox="0 0 80 68"
      fill="none"
      className={`${className} drop-shadow-[0_5px_5px_rgba(0,0,0,0.28)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={backGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#55d1ff" />
          <stop offset="1" stopColor="#367de9" />
        </linearGradient>
        <linearGradient id={faceGradId} x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0" stopColor="#55c8f4" />
          <stop offset="0.48" stopColor="#527ee9" />
          <stop offset="1" stopColor="#8965e8" />
        </linearGradient>
      </defs>
      {/* Back flap */}
      <path
        d="M7 17a7 7 0 0 1 7-7h17l7 8h27a8 8 0 0 1 8 8v29H7z"
        fill={`url(#${backGradId})`}
        stroke="#5bbcf5"
        strokeWidth="1"
      />
      {/* Front face */}
      <path
        d="M5 23a7 7 0 0 1 7-7h56a7 7 0 0 1 7 7v31a8 8 0 0 1-8 8H13a8 8 0 0 1-8-8z"
        fill={`url(#${faceGradId})`}
        stroke="#a6dfff"
        strokeWidth="1"
      />
      {/* Top specular shine */}
      <path
        d="M10 23h58"
        stroke="#d7f3ff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.72"
      />
      {/* Frosted center badge */}
      {kind !== 'generic' && (
        <rect
          x="26"
          y="32"
          width="28"
          height="22"
          rx="4"
          fill="#dceeff"
          fillOpacity="0.23"
          stroke="#eff8ff"
          strokeOpacity="0.88"
          strokeWidth="1.2"
        />
      )}

      {/* Category line-art glyphs */}
      {kind === 'desktop' && (
        <g stroke="#f7fbff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M31 37h18v12H31z" />
          <path d="M34 41h12M34 45h8" />
        </g>
      )}
      {kind === 'videos' && (
        <g stroke="#f7fbff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="31" y="36" width="18" height="14" rx="2" />
          <path d="M36 36v14m8-14v14m-4-14v14" />
        </g>
      )}
      {kind === 'music' && (
        <g stroke="#f7fbff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M39 47V36l9-2v10" />
          <circle cx="35" cy="48" r="3" />
          <circle cx="45" cy="45" r="3" />
        </g>
      )}
      {kind === 'pictures' && (
        <g stroke="#f7fbff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="31" y="36" width="18" height="14" rx="2" />
          <circle cx="36" cy="40" r="1.5" />
          <path d="m32 48 5-5 3 3 3-3 5 5" />
        </g>
      )}
      {kind === 'documents' && (
        <g stroke="#f7fbff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="33" y="35" width="14" height="16" rx="1.5" />
          <path d="M36 40h8m-8 4h8m-8 4h6" />
        </g>
      )}
      {kind === 'downloads' && (
        <g stroke="#f7fbff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="40" cy="43" r="8" />
          <path d="M40 37v9m-3-3 3 3 3-3M36 49h8" />
        </g>
      )}
    </svg>
  );
}

/**
 * Glossy emerald-mint internal HDD/SSD or magenta USB squircle icon matching
 * the user's coded theme.
 */
export function DiskDriveIcon({
  kind = 'internal',
  className = 'w-[55px] h-[61px]',
}: {
  kind?: 'internal' | 'usb';
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, '');
  const bodyGrad = `disk-body-${uid}`;

  if (kind === 'usb') {
    return (
      <svg
        viewBox="0 0 55 61"
        fill="none"
        className={`${className} drop-shadow-[0_4px_8px_rgba(0,0,0,0.22)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bodyGrad} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f5a2d5" />
            <stop offset="0.55" stopColor="#d54ba5" />
            <stop offset="1" stopColor="#8c50d9" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="53" height="59" rx="12" fill={`url(#${bodyGrad})`} />
        <rect
          x="2"
          y="2"
          width="51"
          height="57"
          rx="11"
          stroke="#ffffff"
          strokeOpacity="0.16"
          strokeWidth="2"
        />
        {/* Bottom highlight slot */}
        <rect x="9" y="49" width="37" height="5" rx="2.5" fill="#ffe4f7" fillOpacity="0.66" />
        {/* Crisp USB trident */}
        <g stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="#ffffff">
          <line x1="27.5" y1="34" x2="27.5" y2="15" />
          <path d="M27.5 13.5L24 18.5H31L27.5 13.5Z" stroke="none" />
          <path d="M27.5 29.5C23.2 28.2 21.5 25.8 21.5 22.2" fill="none" />
          <circle cx="21.5" cy="21" r="2" stroke="none" />
          <path d="M27.5 27C31.5 25.8 33.5 23.6 33.5 20.8" fill="none" />
          <rect x="31.7" y="18" width="3.6" height="3.6" rx="0.6" stroke="none" />
          <circle cx="27.5" cy="34.5" r="2.4" stroke="none" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 55 61"
      fill="none"
      className={`${className} drop-shadow-[0_4px_8px_rgba(0,0,0,0.22)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bodyGrad} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#61f1a4" />
          <stop offset="0.55" stopColor="#00b978" />
          <stop offset="1" stopColor="#078c8e" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="53" height="59" rx="12" fill={`url(#${bodyGrad})`} />
      <rect
        x="2"
        y="2"
        width="51"
        height="57"
        rx="11"
        stroke="#ffffff"
        strokeOpacity="0.16"
        strokeWidth="2"
      />
      {/* Bottom highlight bar */}
      <rect x="9" y="49" width="37" height="5" rx="2.5" fill="#e8fff9" fillOpacity="0.66" />
    </svg>
  );
}

/**
 * Clean eject symbol (triangle above horizontal line) matching Ventoy sidebar action.
 */
export function EjectIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden="true">
      <path d="M8 3.2L13 9.4H3L8 3.2Z" />
      <rect x="3" y="11" width="10" height="1.8" rx="0.6" />
    </svg>
  );
}

/**
 * Renders an appropriate icon for file entries inside directories/search/trash.
 */
export function EntryIcon({
  kind,
  iconKind,
  className = 'w-10 h-10',
}: {
  kind: FileKind;
  iconKind?: DirectoryIconKind;
  className?: string;
}) {
  if (kind === 'folder') {
    return <DirectoryFolderIcon kind={iconKind ?? 'generic'} className={className} />;
  }

  const wrapperBase =
    'flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] shadow-sm';

  switch (kind) {
    case 'image':
      return (
        <div className={`${wrapperBase} ${className} text-sky-600 dark:text-sky-400`}>
          <FileImage className="w-[54%] h-[54%]" />
        </div>
      );
    case 'video':
      return (
        <div className={`${wrapperBase} ${className} text-rose-600 dark:text-rose-400`}>
          <FileVideo className="w-[54%] h-[54%]" />
        </div>
      );
    case 'audio':
      return (
        <div className={`${wrapperBase} ${className} text-emerald-600 dark:text-emerald-400`}>
          <FileMusic className="w-[54%] h-[54%]" />
        </div>
      );
    case 'document':
      return (
        <div className={`${wrapperBase} ${className} text-amber-600 dark:text-amber-300`}>
          <FileText className="w-[54%] h-[54%]" />
        </div>
      );
    case 'archive':
      return (
        <div className={`${wrapperBase} ${className} text-orange-600 dark:text-orange-400`}>
          <FileArchive className="w-[54%] h-[54%]" />
        </div>
      );
    case 'code':
      return (
        <div className={`${wrapperBase} ${className} text-violet-600 dark:text-violet-300`}>
          <FileCode2 className="w-[54%] h-[54%]" />
        </div>
      );
    case 'iso':
      return (
        <div className={`${wrapperBase} ${className} text-cyan-700 dark:text-cyan-300`}>
          <Disc3 className="w-[54%] h-[54%]" />
        </div>
      );
    default:
      return (
        <div className={`${wrapperBase} ${className} text-neutral-600 dark:text-neutral-300`}>
          <FileIcon className="w-[54%] h-[54%]" />
        </div>
      );
  }
}
