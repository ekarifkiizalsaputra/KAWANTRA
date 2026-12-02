import React, { useRef, useState } from 'react';
import { RotateCcw, Upload } from 'lucide-react';
import { AVAILABLE_ASSET_OPTIONS } from '../data/defaultShowcase';
import { uploadAdminImage } from '../lib/kawantraService';
import { ResilientImage } from './ResilientImage';

interface MediaInputFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  showPresets?: boolean;
  defaultResetUrl?: string;
  resetLabel?: string;
  previewSquare?: boolean;
}

export function MediaInputField({
  label,
  value,
  onChange,
  showPresets = false,
  defaultResetUrl,
  resetLabel = 'Gunakan Bawaan',
  previewSquare = false,
}: MediaInputFieldProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const uploadedUrl = await uploadAdminImage(file);
      onChange(uploadedUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal mengunggah gambar.'
      );
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-[#171614]">{label}</label>
        {defaultResetUrl && value !== defaultResetUrl && (
          <button
            type="button"
            onClick={() => onChange(defaultResetUrl)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#114CB6] hover:underline"
          >
            <RotateCcw className="w-3 h-3" />
            {resetLabel}
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div
          className={`${
            previewSquare ? 'w-20 h-20 p-2' : 'w-28 h-20'
          } rounded-lg overflow-hidden border border-stone-300 bg-[#F7F6F2] shrink-0 flex items-center justify-center`}
        >
          <ResilientImage
            src={value}
            alt={label}
            className={previewSquare ? 'w-full h-full object-contain' : 'w-full h-full object-cover'}
            aspectClassName="w-full h-full"
            fallbackLabel={label}
          />
        </div>

        <div className="flex-1 w-full space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#114CB6] border border-[#114CB6]/40 rounded-lg hover:bg-[#114CB6] hover:text-white transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Mengunggah...' : 'Unggah File (PNG/JPG/WebP)'}
            </button>
            {showPresets && (
              <select
                aria-label="Pilih gambar bawaan studio"
                value={
                  AVAILABLE_ASSET_OPTIONS.some((o) => o.value === value) ? value : ''
                }
                onChange={(e) => {
                  if (e.target.value) onChange(e.target.value);
                }}
                className="px-2.5 py-1.5 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
              >
                <option value="">Pilih aset studio...</option>
                {AVAILABLE_ASSET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <input
            type="text"
            maxLength={500}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Atau tempel URL gambar (/uploads/..., https://...)"
            className="w-full px-3 py-1.5 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg font-mono focus:outline-none focus:border-[#114CB6]"
          />

          {uploadError && (
            <p className="text-[11px] text-red-700">{uploadError}</p>
          )}
        </div>
      </div>
    </div>
  );
}
