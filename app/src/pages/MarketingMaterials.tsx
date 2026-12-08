import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { supabase } from '../lib/supabase';
import type { MarketingMaterial } from '../lib/types';
import {
  formatFileSize,
  getMarketingDownloadUrl,
  removeMarketingFile,
  uploadMarketingFile,
} from '../lib/marketingUpload';

export function MarketingMaterials() {
  const { isAdmin, profile } = useAuth();
  const [materials, setMaterials] = useState<MarketingMaterial[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => { document.title = 'Marketing materials | Bloem Consulting Services'; }, []);

  async function load() {
    setError(null);
    const { data, error } = await supabase
      .from('marketing_materials')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) { setError(error.message); return; }
    setMaterials((data as MarketingMaterial[]) || []);
  }

  useEffect(() => { load(); }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !title.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const storagePath = await uploadMarketingFile(file);
      const { error: insertError } = await supabase.from('marketing_materials').insert({
        title: title.trim(),
        description: description.trim(),
        storage_path: storagePath,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type,
        uploaded_by_name: profile?.display_name || profile?.email || 'Admin',
      });
      if (insertError) throw new Error(insertError.message);
      setNotice(`Uploaded "${file.name}".`);
      setTitle('');
      setDescription('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDownload(material: MarketingMaterial) {
    setDownloadingId(material.id);
    setError(null);
    try {
      const url = await getMarketingDownloadUrl(material.storage_path);
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open that file.');
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleDelete(material: MarketingMaterial) {
    if (!window.confirm(`Remove "${material.title}"? This can't be undone.`)) return;
    setError(null);
    try {
      await removeMarketingFile(material.storage_path);
      const { error } = await supabase.from('marketing_materials').delete().eq('id', material.id);
      if (error) throw new Error(error.message);
      setMaterials((prev) => prev?.filter((m) => m.id !== material.id) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove that file.');
    }
  }

  return (
    <div className="portal-wrap">
      <h1 className="portal-title">Marketing materials</h1>
      <p className="portal-subtitle">
        Logos, brochures, templates and other shared assets for staff to use.
        {!isAdmin && ' Only an admin can add or remove files here.'}
      </p>

      {error && <div className="portal-notice error" style={{ marginBottom: 24 }}>{error}</div>}
      {notice && <div className="portal-notice success" style={{ marginBottom: 24 }}>{notice}</div>}

      {isAdmin && (
        <div className="portal-card" style={{ marginBottom: 30 }}>
          <h4 style={{ marginBottom: 16 }}>Add a file</h4>
          <form onSubmit={handleUpload}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12 }}>
              <input
                type="text"
                required
                placeholder="Title (e.g. 2026 Company Brochure)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ border: '1px solid rgba(0,0,0,0.12)', borderRadius: 10, padding: '10px 14px', fontSize: 14 }}
              />
              <input
                type="text"
                placeholder="Short description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{ border: '1px solid rgba(0,0,0,0.12)', borderRadius: 10, padding: '10px 14px', fontSize: 14 }}
              />
              <input
                ref={fileInputRef}
                type="file"
                required
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={busy || !file || !title.trim()}>
              {busy ? 'Uploading…' : 'Upload'}
            </button>
          </form>
        </div>
      )}

      {materials === null ? (
        <p>Loading…</p>
      ) : materials.length === 0 ? (
        <div className="portal-card">
          <p>No marketing materials yet.{isAdmin ? ' Use the form above to add the first one.' : ''}</p>
        </div>
      ) : (
        <table className="portal-table">
          <thead>
            <tr><th>Title</th><th>File</th><th>Size</th><th>Added</th><th></th></tr>
          </thead>
          <tbody>
            {materials.map((m) => (
              <tr key={m.id}>
                <td>
                  <div>{m.title}</div>
                  {m.description && <div style={{ fontSize: 13, color: 'rgba(0,0,0,0.55)' }}>{m.description}</div>}
                </td>
                <td>{m.file_name}</td>
                <td>{formatFileSize(m.file_size)}</td>
                <td>{new Date(m.created_at).toLocaleDateString('en-GB')}</td>
                <td className="actions">
                  <button className="link-btn" onClick={() => handleDownload(m)} disabled={downloadingId === m.id}>
                    {downloadingId === m.id ? 'Opening…' : 'Download'}
                  </button>
                  {isAdmin && (
                    <button className="link-btn" style={{ color: '#a1332a' }} onClick={() => handleDelete(m)}>
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
