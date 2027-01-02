import React from 'react';
import { Upload, X } from 'lucide-react';

export default function ImageUploader({ label = 'Upload Image', value, onChange, maxMb = 5 }) {
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      alert('Only JPG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      alert(`File size must be under ${maxMb} MB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.readAsDataURL(file);
  };

  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {value ? (
          <div style={{ position: 'relative' }}>
            <img
              src={value}
              alt="Preview"
              style={{
                width: 56,
                height: 56,
                borderRadius: 10,
                objectFit: 'cover',
                border: '1px solid var(--border)',
              }}
            />
            <button
              type="button"
              onClick={() => onChange(null)}
              style={{
                position: 'absolute',
                top: -6,
                right: -6,
                width: 20,
                height: 20,
                borderRadius: '50%',
                border: 'none',
                background: '#dc2626',
                color: '#fff',
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
              }}
              title="Remove image"
            >
              <X size={12} />
            </button>
          </div>
        ) : null}
        <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
          <Upload size={14} /> Choose File
          <input type="file" accept=".jpg,.jpeg,.png,.webp" hidden onChange={handleFile} />
        </label>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>JPG, PNG, WebP (max {maxMb}MB)</span>
      </div>
    </div>
  );
}
