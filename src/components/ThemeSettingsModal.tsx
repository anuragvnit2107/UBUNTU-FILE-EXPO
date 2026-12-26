import React, { useRef, useState } from 'react';
import { Monitor, Moon, Sun, Upload, RotateCcw, X, Check } from 'lucide-react';
import {
  DEFAULT_ACCENT_HEX,
  WALLPAPER_PRESETS,
  extractAccentFromImageUrl,
  extractAccentFromPreset,
  type ThemePreference,
  type ThemeSettings,
  type WallpaperPreset,
} from '../utils/themeUtils';

interface ThemeSettingsModalProps {
  open: boolean;
  settings: ThemeSettings;
  resolvedTheme: 'dark' | 'light';
  onClose: () => void;
  onUpdateSettings: (next: ThemeSettings) => void;
}

export function ThemeSettingsModal({
  open,
  settings,
  resolvedTheme,
  onClose,
  onUpdateSettings,
}: ThemeSettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);

  if (!open) return null;

  const setPreference = (preference: ThemePreference) => {
    onUpdateSettings({ ...settings, preference });
  };

  const handleSelectDefault = () => {
    setUploadError(null);
    onUpdateSettings({
      ...settings,
      wallpaperId: 'default',
      customWallpaperUrl: undefined,
      extractedAccent: DEFAULT_ACCENT_HEX,
      syncWallpaperTint: false,
    });
  };

  const handleSelectPreset = (preset: WallpaperPreset) => {
    setUploadError(null);
    const extracted = extractAccentFromPreset(preset);
    onUpdateSettings({
      ...settings,
      wallpaperId: preset.id,
      customWallpaperUrl: undefined,
      extractedAccent: extracted,
      syncWallpaperTint: true,
    });
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose an image file (PNG, JPG, WebP).');
      return;
    }
    setUploadError(null);
    setExtracting(true);

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setExtracting(false);
        setUploadError('Could not read the selected image.');
        return;
      }
      try {
        const extracted = await extractAccentFromImageUrl(dataUrl);
        onUpdateSettings({
          ...settings,
          wallpaperId: 'custom',
          customWallpaperUrl: dataUrl,
          extractedAccent: extracted,
          syncWallpaperTint: true,
        });
      } catch {
        setUploadError('Unable to analyze colors from this image.');
      } finally {
        setExtracting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.onerror = () => {
      setExtracting(false);
      setUploadError('Failed to load the image file.');
    };
    reader.readAsDataURL(file);
  };

  const modeOptions: Array<{ value: ThemePreference; label: string; icon: React.ReactNode }> = [
    { value: 'system', label: 'System', icon: <Monitor className="h-3.5 w-3.5" /> },
    { value: 'dark', label: 'Dark', icon: <Moon className="h-3.5 w-3.5" /> },
    { value: 'light', label: 'Light', icon: <Sun className="h-3.5 w-3.5" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-settings-title"
    >
      <div
        className="theme-surface w-full max-w-[460px] rounded-2xl border p-5 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-menu)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="theme-settings-title" className="text-[16px] font-semibold">
              Theme & Wallpaper
            </h2>
            <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
              Active appearance: <span className="capitalize">{resolvedTheme}</span>
              <span aria-hidden="true"> · </span>
              <span>Accent </span>
              <span className="font-mono uppercase">{settings.extractedAccent}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-black/10 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Close theme settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Appearance mode selector */}
        <div className="mb-5">
          <div className="mb-2 text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
            Appearance
          </div>
          <div
            className="grid grid-cols-3 gap-1 rounded-xl p-1"
            style={{ backgroundColor: 'var(--bg-input)' }}
          >
            {modeOptions.map((opt) => {
              const active = settings.preference === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPreference(opt.value)}
                  aria-pressed={active}
                  className="flex h-[34px] items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-color)',
                          color: 'var(--accent-text)',
                        }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Wallpaper selector */}
        <div className="mb-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
              Wallpaper & dominant color
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={extracting}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors hover:opacity-90 disabled:opacity-50"
              style={{
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
              }}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{extracting ? 'Extracting…' : 'Upload image'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadFile}
              className="hidden"
              aria-label="Upload custom wallpaper image"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {/* Default reference preset */}
            <button
              type="button"
              onClick={handleSelectDefault}
              aria-pressed={settings.wallpaperId === 'default'}
              className="group relative flex h-[66px] flex-col items-start justify-end overflow-hidden rounded-xl border p-2 text-left transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2"
              style={{
                background: 'linear-gradient(135deg, #2d2f27 0%, #1f1f1d 60%, #c23370 140%)',
                borderColor:
                  settings.wallpaperId === 'default'
                    ? 'var(--accent-color)'
                    : 'var(--border-subtle)',
              }}
            >
              {settings.wallpaperId === 'default' && (
                <span
                  className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'var(--accent-color)',
                    color: 'var(--accent-text)',
                  }}
                >
                  <Check className="h-2.5 w-2.5" />
                </span>
              )}
              <span className="text-[11.5px] font-medium text-white drop-shadow-sm">Default</span>
            </button>

            {WALLPAPER_PRESETS.map((preset) => {
              const selected = settings.wallpaperId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  aria-pressed={selected}
                  className="group relative flex h-[66px] flex-col items-start justify-end overflow-hidden rounded-xl border p-2 text-left transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2"
                  style={{
                    background: preset.cssBackground,
                    borderColor: selected ? 'var(--accent-color)' : 'var(--border-subtle)',
                  }}
                >
                  {selected && (
                    <span
                      className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: 'var(--accent-color)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                  <span className="text-[11.5px] font-medium text-white drop-shadow-sm">
                    {preset.name}
                  </span>
                </button>
              );
            })}

            {settings.wallpaperId === 'custom' && settings.customWallpaperUrl && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-pressed={true}
                className="relative flex h-[66px] flex-col items-start justify-end overflow-hidden rounded-xl border p-2 text-left"
                style={{
                  borderColor: 'var(--accent-color)',
                }}
              >
                <img
                  src={settings.customWallpaperUrl}
                  alt="Custom wallpaper preview"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <span
                  className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'var(--accent-color)',
                    color: 'var(--accent-text)',
                  }}
                >
                  <Check className="h-2.5 w-2.5" />
                </span>
                <span className="relative z-10 text-[11.5px] font-medium text-white">Custom</span>
              </button>
            )}
          </div>

          {uploadError && (
            <p className="mt-2 text-[12px] text-rose-400" role="alert">
              {uploadError}
            </p>
          )}
        </div>

        {/* Tint sync toggle */}
        <div
          className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div>
            <div className="text-[13px] font-medium">Adaptive glass tint</div>
            <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
              Blend dominant color into cards, sidebar, and disk bars
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.syncWallpaperTint}
            aria-label="Toggle adaptive glass tint"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                syncWallpaperTint: !settings.syncWallpaperTint,
              })
            }
            className="relative h-6 w-10 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2"
            style={{
              backgroundColor: settings.syncWallpaperTint
                ? 'var(--accent-color)'
                : 'var(--bar-track)',
            }}
          >
            <span
              className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-150"
              style={{
                left: '2px',
                transform: settings.syncWallpaperTint ? 'translateX(16px)' : 'translateX(0px)',
              }}
            />
          </button>
        </div>

        {/* Footer actions */}
        <div className="mt-4 flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleSelectDefault}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-colors hover:opacity-85"
            style={{ color: 'var(--text-secondary)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset default</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-1.5 text-[13px] font-medium transition-colors hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-color)',
              color: 'var(--accent-text)',
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
