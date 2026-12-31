import React, { useRef } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { useToast } from './Toast';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export default function ImageUpload({ value, onChange, label = 'Upload Image' }) {
  const inputRef = useRef(null);
  const { addToast } = useToast();

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      addToast('Only JPG, PNG, or WebP images are allowed', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      addToast('Image size must not exceed 5 MB', 'error');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      onChange(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="upload-box">
      {value ? (
        <img src={value} alt="Preview" className="upload-preview" />
      ) : (
        <div className="upload-preview">
          <ImageIcon size={22} />
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={14} /> {label}
          </button>
          {value && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                onChange(null);
                if (inputRef.current) inputRef.current.value = '';
              }}
            >
              <X size={14} /> Remove
            </button>
          )}
        </div>
        <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
          JPG, PNG, or WebP · Max 5 MB
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style={{ display: 'none' }}
        onChange={handleFile}
      />
    </div>
  );
}
