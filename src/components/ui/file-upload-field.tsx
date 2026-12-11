'use client';

import { useState } from 'react';
import { upload } from '@vercel/blob/client';
import { Upload, Link as LinkIcon } from 'lucide-react';
import { Input } from './input';
import { Button } from './button';

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'application/pdf'];
const MAX_BYTES = 4 * 1024 * 1024;

export function FileUploadField({
  value,
  onChange,
  onFileMeta,
  accept = 'image/png,image/jpeg,application/pdf',
  placeholder = 'https://...',
}: {
  value: string;
  onChange: (url: string) => void;
  onFileMeta?: (meta: { fileName: string; fileSize: number }) => void;
  accept?: string;
  placeholder?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Only PNG, JPG, or PDF files are allowed.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('File exceeds 4 MB maximum size.');
      return;
    }

    setUploading(true);
    try {
      const blob = await upload(`uploads/${Date.now()}-${file.name}`, file, {
        access: 'public',
        handleUploadUrl: '/api/upload',
      });
      onChange(blob.url);
      onFileMeta?.({ fileName: file.name, fileSize: file.size });
    } catch (err) {
      setError((err as Error).message || 'Upload unavailable; you can paste a link below.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded border border-mist bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:bg-mist-50">
          <Upload className="h-4 w-4 text-navy" strokeWidth={1.5} />
          <span>{uploading ? 'Uploading...' : 'Upload file (PNG, JPG, PDF, max 4 MB)'}</span>
          <input
            type="file"
            accept={accept}
            onChange={handleFile}
            disabled={uploading}
            className="sr-only"
          />
        </label>
        {value ? (
          <Button variant="ghost" size="sm" onClick={() => onChange('')}>
            Clear
          </Button>
        ) : null}
      </div>
      <div className="relative">
        <LinkIcon
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted rtl:left-auto rtl:right-3"
          strokeWidth={1.5}
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="pl-9 rtl:pl-3 rtl:pr-9"
        />
      </div>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
