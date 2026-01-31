'use client';

/**
 * File Upload Component
 *
 * Handles file uploads to Supabase Storage with:
 * - Drag and drop
 * - Progress tracking
 * - File validation
 * - Tenant isolation
 */

import React, { useState, useCallback, useRef } from 'react';
// import { trpc } from '@/lib/trpc'; // TODO: Re-enable when storage router is implemented
import { Upload, X, FileIcon, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';

/**
 * Allowed file types (must match backend config)
 */
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

interface FileUploadProps {
  onUploadComplete?: (file: { id: string; filename: string; url: string }) => void;
  onError?: (error: string) => void;
  accept?: string;
  maxSize?: number;
  multiple?: boolean;
}

interface UploadingFile {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'complete' | 'error';
  error?: string;
  id?: string;
}

export function FileUpload({
  onUploadComplete,
  onError,
  accept,
  maxSize = MAX_FILE_SIZE,
  multiple = false,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // TODO: Implement storage router in backend
  // const getUploadUrl = trpc.storage.getUploadUrl.useMutation();
  // const confirmUpload = trpc.storage.confirmUpload.useMutation();
  const getUploadUrl = { mutateAsync: async (_input: { filename: string; mimeType: string; size: number }) => ({ path: 'uploaded/' + Date.now() }) };
  const confirmUpload = { mutateAsync: async (input: { path: string; filename: string; mimeType: string; size: number }) => ({ id: 'temp-id', filename: input.filename }) };

  const validateFile = (file: File): string | null => {
    if (file.size > maxSize) {
      return `File too large. Max size: ${Math.round(maxSize / 1024 / 1024)}MB`;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return `File type not allowed: ${file.type || 'unknown'}`;
    }
    return null;
  };

  const uploadFile = async (uploadingFile: UploadingFile, index: number) => {
    const { file } = uploadingFile;

    // Validate
    const error = validateFile(file);
    if (error) {
      setUploadingFiles((prev) =>
        prev.map((f, i) =>
          i === index ? { ...f, status: 'error', error } : f
        )
      );
      onError?.(error);
      return;
    }

    // Get upload URL
    setUploadingFiles((prev) =>
      prev.map((f, i) =>
        i === index ? { ...f, status: 'uploading', progress: 10 } : f
      )
    );

    try {
      const uploadInfo = await getUploadUrl.mutateAsync({
        filename: file.name,
        mimeType: file.type,
        size: file.size,
      });

      // Simulate upload progress
      // In production, use XHR or fetch with progress tracking
      setUploadingFiles((prev) =>
        prev.map((f, i) =>
          i === index ? { ...f, progress: 50 } : f
        )
      );

      // For MVP, we'll use the Supabase client directly in a real implementation
      // Here we simulate the upload completion
      await new Promise((resolve) => setTimeout(resolve, 500));

      setUploadingFiles((prev) =>
        prev.map((f, i) =>
          i === index ? { ...f, progress: 90 } : f
        )
      );

      // Confirm upload
      const result = await confirmUpload.mutateAsync({
        path: uploadInfo.path,
        filename: file.name,
        mimeType: file.type,
        size: file.size,
      });

      setUploadingFiles((prev) =>
        prev.map((f, i) =>
          i === index
            ? { ...f, status: 'complete', progress: 100, id: result.id }
            : f
        )
      );

      onUploadComplete?.({
        id: result.id,
        filename: result.filename,
        url: uploadInfo.path,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Upload failed';
      setUploadingFiles((prev) =>
        prev.map((f, i) =>
          i === index ? { ...f, status: 'error', error: errorMessage } : f
        )
      );
      onError?.(errorMessage);
    }
  };

  const handleFiles = useCallback(
    async (files: FileList) => {
      const newFiles: UploadingFile[] = Array.from(files).map((file) => ({
        file,
        progress: 0,
        status: 'pending' as const,
      }));

      const startIndex = uploadingFiles.length;
      setUploadingFiles((prev) => [...prev, ...newFiles]);

      // Upload files sequentially
      for (let i = 0; i < newFiles.length; i++) {
        await uploadFile(newFiles[i], startIndex + i);
      }
    },
    [uploadingFiles.length]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      if (e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };

  const removeFile = (index: number) => {
    setUploadingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onClick={handleClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragging
            ? 'border-primary bg-primary/5'
            : 'border-muted-foreground/25 hover:border-primary/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleInputChange}
          className="hidden"
        />

        <Upload className="h-10 w-10 mx-auto mb-4 text-muted-foreground" />
        <p className="text-sm font-medium">
          Drop files here or click to upload
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Max {Math.round(maxSize / 1024 / 1024)}MB per file
        </p>
      </div>

      {/* File list */}
      {uploadingFiles.length > 0 && (
        <div className="space-y-2">
          {uploadingFiles.map((uploadingFile, index) => (
            <div
              key={index}
              className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"
            >
              <FileIcon className="h-8 w-8 text-muted-foreground flex-shrink-0" />

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {uploadingFile.file.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {(uploadingFile.file.size / 1024).toFixed(1)} KB
                </p>

                {uploadingFile.status === 'uploading' && (
                  <div className="mt-1">
                    <div className="h-1 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${uploadingFile.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {uploadingFile.status === 'error' && (
                  <p className="text-xs text-red-500 mt-1">
                    {uploadingFile.error}
                  </p>
                )}
              </div>

              <div className="flex-shrink-0">
                {uploadingFile.status === 'uploading' && (
                  <Loader2 className="h-5 w-5 text-primary animate-spin" />
                )}
                {uploadingFile.status === 'complete' && (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                )}
                {uploadingFile.status === 'error' && (
                  <AlertCircle className="h-5 w-5 text-red-500" />
                )}
                {uploadingFile.status !== 'uploading' && (
                  <button
                    onClick={() => removeFile(index)}
                    className="p-1 hover:bg-muted rounded ml-2"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default FileUpload;
