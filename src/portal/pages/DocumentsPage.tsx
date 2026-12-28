import { documentsApi } from '@/lib/api/documents.api';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import {
  Search,
  Grid3X3,
  List,
  FileText,
  FileSpreadsheet,
  File,
  Image as ImageIcon,
  Download,
  MoreVertical,
  Folder,
  Star,
} from 'lucide-react';

const getFileIcon = (type: string) => {
  const t = (type || '').toUpperCase();
  switch (t) {
    case 'PDF':
      return <FileText className="w-8 h-8 text-red-400" />;
    case 'EXCEL':
      return <FileSpreadsheet className="w-8 h-8 text-green-400" />;
    case 'DOC':
      return <File className="w-8 h-8 text-blue-400" />;
    case 'IMAGE':
      return <ImageIcon className="w-8 h-8 text-pink-400" />;
    default:
      return <File className="w-8 h-8 text-white/40" />;
  }
};

export default function DocumentsPage() {
  const { documents } = useData();
  const { user } = useAuth();
  const starKey = `terravest:starred-documents:${user?.id ?? 'anon'}`;
  const [downloadError, setDownloadError] = useState('');
  const download = async (doc: { id: string; name: string }) => {
    setDownloadError('');
    try {
      await documentsApi.investorDownload(doc);
    } catch {
      setDownloadError('The download failed. Try again, or message the team if it keeps happening.');
    }
  };
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  // The search box in the page header opens this page with ?search=…
  const [params, setParams] = useSearchParams();
  const searchQuery = params.get('search') ?? '';
  const setSearchQuery = (value: string) => setParams(value ? { search: value } : {}, { replace: true });
  const [selectedType, setSelectedType] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null);
  // Stars are a personal shortcut, kept in this browser only.
  const [starred, setStarred] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(starKey) ?? '[]');
      return Array.isArray(saved) ? saved.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  // Simple detail modal handler
  const closeDetails = () => setSelectedDoc(null);

  // Derived data from API
  const docs = documents || [];
  const categories = ['All', ...Array.from(new Set(docs.map(doc => doc.category).filter(Boolean))).sort()];
  const types = Array.from(new Set(docs.map(doc => (doc.type || '').toUpperCase()).filter(Boolean))).sort();
  const filteredDocuments = docs.filter((doc) => {
    const matchesSearch = (doc?.name || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || (doc?.category || '') === selectedCategory;
    const matchesType = selectedType === 'All' || (doc?.type || '').toUpperCase() === selectedType;
    return matchesSearch && matchesCategory && matchesType;
  });

  const toggleSelection = (id: string) => {
    setSelectedDocuments(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const selectAll = () => {
    if (selectedDocuments.length === filteredDocuments.length) {
      setSelectedDocuments([]);
    } else {
      setSelectedDocuments(filteredDocuments.map((d) => d.id));
    }
  };

  const isStarred = (id: string) => starred.includes(id);
  const toggleStar = (id: string) => {
    setStarred(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      try { localStorage.setItem(starKey, JSON.stringify(next)); } catch { /* storage full or blocked: stars stay for this visit */ }
      return next;
    });
  };

  // Detail overlay when a document row is clicked
  const detailDoc = selectedDoc ? docs.find((d) => d.id === selectedDoc) : null;

  // Render modal if a doc is selected
  if (detailDoc) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
        <div className="bg-[#141414] border border-[#2A2A2A] rounded-xl p-6 w-96">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-white">Document Details</h3>
            <button onClick={closeDetails} className="text-white/60">Close</button>
          </div>
          <div className="text-white/80 text-sm">
            <p><strong>Name:</strong> {detailDoc.name}</p>
            <p><strong>Category:</strong> {detailDoc.category}</p>
            <p><strong>Type:</strong> {detailDoc.type}</p>
            <p><strong>Created At:</strong> {detailDoc.createdAt ? new Date(detailDoc.createdAt).toLocaleString() : ''}</p>
            {(detailDoc.hasFile || detailDoc.url) && (
              <p><button onClick={() => download(detailDoc)} className="text-[#8FB8A3] hover:underline">Download document</button></p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {downloadError && <p role="alert" className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-300">{downloadError}</p>}
      {/* Page header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white mb-1">Documents</h1>
          <p className="text-white/50">Access and manage your investment documents</p>
        </div>
        <div className="flex items-center gap-3">
          {selectedDocuments.length > 0 && (
            <>
              <div className="flex items-center gap-2 px-4 py-2 bg-[#8FB8A3]/10 border border-[#8FB8A3]/30 rounded-lg">
                <span className="text-sm text-[#8FB8A3]">{selectedDocuments.length} selected</span>
              </div>
              <button
                onClick={async () => {
                  for (const id of selectedDocuments) {
                    const doc = documents.find(d => d.id === id);
                    if (doc) await download(doc);
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 bg-[#8FB8A3] text-[#0A0A0A] rounded-lg font-medium hover:bg-[#7BA391] transition-colors"
              >
                <Download className="w-4 h-4" />
                <span className="text-sm">Download selected</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Quick categories */}
      <div className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedCategory === category
                ? 'bg-[#8FB8A3] text-[#0A0A0A]'
                : 'bg-[#141414] border border-[#2A2A2A] text-white/70 hover:text-white hover:border-[#8FB8A3]'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {starred.length > 0 && (
        <div>
          <h2 className="text-lg font-medium text-white mb-3">Starred</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {docs.filter((d) => isStarred(d.id)).slice(0, 4).map((doc) => (
              <div key={`starred-${doc.id}`} className="bg-[#141414] border border-[#2A2A2A] rounded-xl p-4 card-hover cursor-pointer" onClick={() => setSelectedDoc(doc.id)}>
                <div className="flex items-start gap-3">
                  {getFileIcon(doc.type)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{doc.name}</p>
                    <p className="text-xs text-white/40">{doc.category}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-medium text-white mb-3">Recent</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {docs.slice(0, 4).map((doc) => (
            <div key={`recent-${doc.id}`} className="bg-[#141414] border border-[#2A2A2A] rounded-xl p-4 card-hover cursor-pointer" onClick={() => setSelectedDoc(doc.id)}>
              <div className="flex items-start gap-3">
                {getFileIcon(doc.type)}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{doc.name}</p>
                  <p className="text-xs text-white/40">{doc.category}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filters and search */}
      <div className="bg-[#141414] border border-[#2A2A2A] rounded-xl p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents..."
              className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg pl-12 pr-4 py-2.5 text-white placeholder-white/30 focus:border-[#8FB8A3] transition-colors"
            />
          </div>

          <div>
            <label className="sr-only">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Category"
              className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-2.5 text-white focus:border-[#8FB8A3] transition-colors"
            >
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="sr-only">Type</label>
            <select
              aria-label="Type"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-2.5 text-white focus:border-[#8FB8A3] transition-colors"
            >
              <option value="All">All Types</option>
              {types.map(type => <option key={type} value={type}>{type}</option>)}
            </select>
          </div>

          {/* View mode toggle */}
          <div className="flex bg-[#1A1A1A] rounded-lg p-1 border border-[#2A2A2A]">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-[#2A2A2A] text-white' : 'text-white/40 hover:text-white'}`}
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-md transition-colors ${viewMode === 'list' ? 'bg-[#2A2A2A] text-white' : 'text-white/40 hover:text-white'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Documents (grid or list) */}
      {viewMode === 'grid' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredDocuments.map((doc) => (
            <div
              key={doc.id}
              className={`bg-[#141414] border rounded-xl p-5 card-hover group cursor-pointer ${selectedDocuments.includes(doc.id) ? 'border-[#8FB8A3] bg-[#8FB8A3]/5' : 'border-[#2A2A2A]'}`}
              onClick={() => setSelectedDoc(doc.id)}
            >
              <div className="flex items-start justify-between mb-4">
                {getFileIcon(doc.type)}
                <button 
                  onClick={(e) => { e.stopPropagation(); }}
                  className="p-2 text-white/30 hover:text-white hover:bg-[#2A2A2A] rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                  title="More"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-sm font-medium text-white mb-2 line-clamp-2">{doc.name}</h3>
              <div className="flex items-center justify-between text-xs text-white/40">
                <span>{doc.category}</span>
                <span>{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : ''}</span>
              </div>
              <div className="mt-4 pt-4 border-t border-[#2A2A2A]">
                <span className="inline-flex items-center px-2 py-1 bg-[#1A1A1A] rounded text-xs text-white/60">
                  <Folder className="w-3 h-3 mr-1" />
                  {doc.category}
                </span>
              </div>
              <div className="mt-3 w-full flex justify-between">
                <button className="text-xs text-white/70" title="Download" onClick={(e)=>{e.stopPropagation(); download(doc);}}>
                  Download
                </button>
                <button className="text-xs text-white/70" title="Star" onClick={(e)=>{e.stopPropagation(); toggleStar(doc.id);}}>
                  <Star className={`w-4 h-4 ${isStarred(doc.id) ? 'text-yellow-400' : 'text-white/70'}`} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-[#141414] border border-[#2A2A2A] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#2A2A2A]">
                <th className="py-4 px-6">
                  <input
                    type="checkbox"
                    checked={selectedDocuments.length === filteredDocuments.length && filteredDocuments.length > 0}
                    onChange={selectAll}
                    className="w-4 h-4 rounded border-[#2A2A2A] bg-[#1A1A1A] text-[#8FB8A3] focus:ring-[#8FB8A3] focus:ring-offset-0"
                  />
                </th>
                <th className="text-left py-4 px-6 text-sm font-medium text-white/50">Name</th>
                <th className="text-left py-4 px-6 text-sm font-medium text-white/50">Category</th>
                <th className="text-left py-4 px-6 text-sm font-medium text-white/50">Date</th>
                <th className="text-right py-4 px-6 text-sm font-medium text-white/50">Size</th>
                <th className="py-4 px-6"></th>
              </tr>
            </thead>
            <tbody>
              {filteredDocuments.map((doc) => (
                <tr key={doc.id} className={`border-b border-[#2A2A2A] cursor-pointer ${selectedDocuments.includes(doc.id) ? 'bg-[#8FB8A3]/5' : ''}`} onClick={()=>setSelectedDoc(doc.id)}>
                  <td className="py-4 px-6">
                    <input type="checkbox" checked={selectedDocuments.includes(doc.id)} onChange={()=>toggleSelection(doc.id)} className="w-4 h-4 rounded border-[#2A2A2A] bg-[#1A1A1A] text-[#8FB8A3]"/>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      {getFileIcon(doc.type)}
                      <span className="font-medium text-white">{doc.name}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="inline-flex items-center px-2.5 py-1 bg-[#1A1A1A] rounded-full text-xs text-white/60">{doc.category}</span>
                  </td>
                  <td className="py-4 px-6 text-white/50">{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : ''}</td>
                  <td className="py-4 px-6 text-right text-white/50">{doc.size || ''}</td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-1">
                      <button className="p-2 text-white/30 hover:text-[#8FB8A3] hover:bg-[#8FB8A3]/10 rounded-lg transition-colors" title="Star" onClick={(e)=>{e.stopPropagation(); toggleStar(doc.id);}}>
                        <Star className={`w-4 h-4 ${isStarred(doc.id) ? 'text-yellow-400' : 'text-white/70'}`} />
                      </button>
                      <button className="p-2 text-white/30 hover:text-white hover:bg-[#2A2A2A] rounded-lg transition-colors" title="Download" onClick={(e)=>{e.stopPropagation(); download(doc);}}>
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Empty state */}
      {filteredDocuments.length === 0 && (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-[#1A1A1A] rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-white/30" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">No documents found</h3>
          <p className="text-white/50">Try adjusting your search or filters</p>
        </div>
      )}
    </div>
  );
}
