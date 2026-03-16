import { useEffect, useState, useRef } from 'react';
import { Upload, Trash2, Copy, CheckCircle, FileText, Image as ImageIcon, File, Search, Filter, FileSpreadsheet, FileType, X, Files } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import type { Resource } from '../../types';

const categoryOptions = ['general', 'logos', 'documents', 'images', 'branding', 'templates'];

type FileTypeFilter = 'all' | 'image' | 'pdf' | 'word' | 'excel' | 'vector' | 'other';

const fileTypeLabels: Record<FileTypeFilter, string> = {
  all: 'All Types',
  image: 'Images',
  pdf: 'PDF',
  word: 'Word',
  excel: 'Excel',
  vector: 'Vector / SVG',
  other: 'Other',
};

function getFileTypeGroup(mimeType: string, fileName: string): FileTypeFilter {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (mimeType.startsWith('image/svg') || ext === 'svg' || ext === 'ai' || ext === 'eps') return 'vector';
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (
    mimeType.includes('wordprocessingml') ||
    mimeType.includes('msword') ||
    ext === 'doc' || ext === 'docx'
  ) return 'word';
  if (
    mimeType.includes('spreadsheetml') ||
    mimeType.includes('ms-excel') ||
    mimeType.includes('excel') ||
    ext === 'xls' || ext === 'xlsx' || ext === 'csv'
  ) return 'excel';
  return 'other';
}

function formatBytes(bytes: number) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function getFileIcon(type: string, fileName: string) {
  const group = getFileTypeGroup(type, fileName);
  if (group === 'image') return ImageIcon;
  if (group === 'pdf') return FileText;
  if (group === 'word') return FileText;
  if (group === 'excel') return FileSpreadsheet;
  if (group === 'vector') return FileType;
  return File;
}

function FileTypeBadge({ mimeType, fileName }: { mimeType: string; fileName: string }) {
  const group = getFileTypeGroup(mimeType, fileName);
  const ext = fileName.split('.').pop()?.toUpperCase() ?? '?';
  const colors: Record<FileTypeFilter, string> = {
    all: 'bg-slate-100 text-slate-600',
    image: 'bg-blue-100 text-blue-700',
    pdf: 'bg-red-100 text-red-700',
    word: 'bg-sky-100 text-sky-700',
    excel: 'bg-green-100 text-green-700',
    vector: 'bg-amber-100 text-amber-700',
    other: 'bg-slate-100 text-slate-600',
  };
  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wide ${colors[group]}`}>
      {ext}
    </span>
  );
}

export default function AdminResources() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterFileType, setFilterFileType] = useState<FileTypeFilter>('all');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [editingDesc, setEditingDesc] = useState<Record<string, string>>({});
  const [editingCat, setEditingCat] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const saveTimerRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  async function loadResources() {
    const { data } = await supabase
      .from('resources')
      .select('*')
      .order('created_at', { ascending: false });
    const items = data ?? [];
    setResources(items);
    const descMap: Record<string, string> = {};
    const catMap: Record<string, string> = {};
    items.forEach((r) => {
      descMap[r.id] = r.description;
      catMap[r.id] = r.category;
    });
    setEditingDesc(descMap);
    setEditingCat(catMap);
    setLoading(false);
  }

  useEffect(() => {
    loadResources();
    return () => {
      Object.values(saveTimerRef.current).forEach(clearTimeout);
    };
  }, []);

  function autoSaveField(id: string, field: string, value: string) {
    const key = `${id}-${field}`;
    if (saveTimerRef.current[key]) clearTimeout(saveTimerRef.current[key]);
    saveTimerRef.current[key] = setTimeout(async () => {
      await supabase
        .from('resources')
        .update({ [field]: value })
        .eq('id', id);
    }, 800);
  }

  function handleDescChange(id: string, value: string) {
    setEditingDesc((prev) => ({ ...prev, [id]: value }));
    autoSaveField(id, 'description', value);
  }

  function handleCatChange(id: string, value: string) {
    setEditingCat((prev) => ({ ...prev, [id]: value }));
    autoSaveField(id, 'category', value);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0 || !user) return;

    setUploading(true);
    setUploadError(null);
    let hadError = false;

    for (const file of Array.from(files)) {
      const timestamp = Date.now();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `${timestamp}_${safeName}`;

      const { error: storageError } = await supabase.storage
        .from('resources')
        .upload(filePath, file);

      if (storageError) {
        console.error('Upload error:', storageError);
        setUploadError(`Storage error: ${storageError.message}`);
        hadError = true;
        continue;
      }

      const { data: urlData } = supabase.storage
        .from('resources')
        .getPublicUrl(filePath);

      const { error: dbError } = await supabase.from('resources').insert({
        file_name: file.name,
        file_path: filePath,
        file_size: file.size,
        file_type: file.type,
        public_url: urlData.publicUrl,
        description: '',
        category: 'general',
        uploaded_by: user.id,
      });

      if (dbError) {
        console.error('DB insert error:', dbError);
        setUploadError(`Database error: ${dbError.message}`);
        hadError = true;
      }
    }

    if (!hadError) setUploadError(null);
    setUploading(false);
    loadResources();
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleDelete(resource: Resource) {
    if (!confirm(`Delete "${resource.file_name}"? This cannot be undone.`)) return;

    await supabase.storage.from('resources').remove([resource.file_path]);
    await supabase.from('resources').delete().eq('id', resource.id);
    loadResources();
  }

  async function handleDuplicate(resource: Resource) {
    if (!user) return;

    const duplicated = {
      file_name: `${resource.file_name} (Copy)`,
      file_path: resource.file_path,
      file_size: resource.file_size,
      file_type: resource.file_type,
      public_url: resource.public_url,
      description: resource.description,
      category: resource.category,
      uploaded_by: user.id,
    };

    await supabase.from('resources').insert(duplicated);
    loadResources();
  }

  function copyUrl(url: string, id: string) {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const filtered = resources.filter((r) => {
    const matchesSearch =
      !search ||
      r.file_name.toLowerCase().includes(search.toLowerCase()) ||
      r.description.toLowerCase().includes(search.toLowerCase());
    const matchesCat = filterCategory === 'all' || r.category === filterCategory;
    const matchesType = filterFileType === 'all' || getFileTypeGroup(r.file_type, r.file_name) === filterFileType;
    return matchesSearch && matchesCat && matchesType;
  });

  const hasActiveFilters = search || filterCategory !== 'all' || filterFileType !== 'all';

  function clearFilters() {
    setSearch('');
    setFilterCategory('all');
    setFilterFileType('all');
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-20 bg-slate-200 rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Resources</h1>
          <p className="text-sm text-slate-500">
            Upload files, documents, and images. Copy public URLs for use on the website.
          </p>
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleUpload}
            className="hidden"
            id="resource-upload"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="bg-teal-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Uploading...' : 'Upload Files'}
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
          <strong>Upload failed:</strong> {uploadError}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search files..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
            />
          </div>
          <div className="relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="pl-10 pr-8 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white appearance-none"
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs text-slate-500 font-medium">File type:</span>
          {(Object.keys(fileTypeLabels) as FileTypeFilter[]).map((t) => (
            <button
              key={t}
              onClick={() => setFilterFileType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                filterFileType === t
                  ? 'bg-teal-600 border-teal-600 text-white'
                  : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {fileTypeLabels[t]}
            </button>
          ))}
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-red-600 bg-red-50 border border-red-200 hover:bg-red-100 transition-colors"
            >
              <X className="w-3 h-3" /> Clear
            </button>
          )}
        </div>

        {hasActiveFilters && (
          <p className="text-xs text-slate-500">
            Showing <strong className="text-slate-700">{filtered.length}</strong> of {resources.length} files
          </p>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <div className="bg-slate-100 p-4 rounded-full w-fit mx-auto mb-4">
            <FileText className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="font-semibold text-slate-700 mb-1">No resources found</h3>
          <p className="text-sm text-slate-500">Upload files to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((resource) => {
            const Icon = getFileIcon(resource.file_type, resource.file_name);
            const isImage = resource.file_type.startsWith('image/') && !resource.file_type.includes('svg');

            return (
              <div
                key={resource.id}
                className="bg-white rounded-xl border border-slate-200 p-4 hover:shadow-sm transition-shadow"
              >
                <div className="flex gap-4">
                  <div className="shrink-0 w-16 h-16 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center">
                    {isImage ? (
                      <img
                        src={resource.public_url}
                        alt={resource.file_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Icon className="w-7 h-7 text-slate-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <p className="font-medium text-slate-800 text-sm truncate">
                            {resource.file_name}
                          </p>
                          <FileTypeBadge mimeType={resource.file_type} fileName={resource.file_name} />
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {formatBytes(resource.file_size)} &middot;{' '}
                          {new Date(resource.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => copyUrl(resource.public_url, resource.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                          title="Copy public URL"
                        >
                          {copiedId === resource.id ? (
                            <CheckCircle className="w-4 h-4 text-green-500" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => handleDuplicate(resource)}
                          className="p-2 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Duplicate"
                        >
                          <Files className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(resource)}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-3 mt-2">
                      <input
                        type="text"
                        placeholder="Description (auto-saves)"
                        value={editingDesc[resource.id] ?? ''}
                        onChange={(e) => handleDescChange(resource.id, e.target.value)}
                        className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                      <select
                        value={editingCat[resource.id] ?? 'general'}
                        onChange={(e) => handleCatChange(resource.id, e.target.value)}
                        className="px-2.5 py-1.5 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white"
                      >
                        {categoryOptions.map((c) => (
                          <option key={c} value={c}>
                            {c.charAt(0).toUpperCase() + c.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={resource.public_url}
                        className="flex-1 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-500 truncate"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="text-xs text-slate-400 text-center">
        {resources.length} file{resources.length !== 1 ? 's' : ''} uploaded
      </div>
    </div>
  );
}
