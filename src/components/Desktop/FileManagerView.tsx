import React, { useState, useMemo } from 'react';

export interface VfsFileNodeDescriptor {
  id: string;
  name: string;
  isFolder: boolean;
  path: string;
  sizeBytes?: number;
  mimeType?: string;
  extension?: string;
  updatedAt?: string;
}

export interface FileManagerViewProps {
  nodes: VfsFileNodeDescriptor[];
  currentFolderId?: string | null;
  breadcrumbs?: Array<{ id: string | null; name: string }>;
  viewMode?: 'grid' | 'list';
  onOpenFolder?: (folderId: string, folderName: string) => void;
  onOpenFile?: (file: VfsFileNodeDescriptor) => void;
  onCreateFolder?: (folderName: string) => void;
  onDeleteNode?: (id: string, name: string) => void;
  onRenameNode?: (id: string, currentName: string) => void;
  onNavigateBreadcrumb?: (folderId: string | null) => void;
  onUploadFile?: (file: File) => void;
  className?: string;
}

export const formatFileSize = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
};

export const FileManagerView: React.FC<FileManagerViewProps> = ({
  nodes,
  currentFolderId = null,
  breadcrumbs = [{ id: null, name: 'Home' }],
  viewMode: initialViewMode = 'grid',
  onOpenFolder,
  onOpenFile,
  onCreateFolder,
  onDeleteNode,
  onRenameNode,
  onNavigateBreadcrumb,
  onUploadFile,
  className = '',
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(initialViewMode);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const filteredNodes = useMemo(() => {
    if (!searchQuery.trim()) return nodes;
    const q = searchQuery.toLowerCase();
    return nodes.filter((n) => n.name.toLowerCase().includes(q));
  }, [nodes, searchQuery]);

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderName.trim() && onCreateFolder) {
      onCreateFolder(newFolderName.trim());
      setNewFolderName('');
      setIsCreatingFolder(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onUploadFile) {
      onUploadFile(file);
    }
    e.target.value = '';
  };

  const renderFileIcon = (node: VfsFileNodeDescriptor) => {
    if (node.isFolder) {
      return (
        <svg className="w-8 h-8 text-amber-500 fill-current" viewBox="0 0 20 20">
          <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
        </svg>
      );
    }

    const ext = (node.extension || node.name.split('.').pop() || '').toLowerCase();

    if (['pdf'].includes(ext)) {
      return (
        <svg className="w-8 h-8 text-rose-500" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
            clipRule="evenodd"
          />
        </svg>
      );
    }

    if (['png', 'jpg', 'jpeg', 'svg', 'webp', 'gif'].includes(ext)) {
      return (
        <svg className="w-8 h-8 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
            clipRule="evenodd"
          />
        </svg>
      );
    }

    if (['json', 'ts', 'js', 'py', 'sql', 'html', 'css'].includes(ext)) {
      return (
        <svg className="w-8 h-8 text-sky-500" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      );
    }

    return (
      <svg className="w-8 h-8 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
          clipRule="evenodd"
        />
      </svg>
    );
  };

  return (
    <div
      data-testid="file-manager-view"
      className={`w-full h-full flex flex-col bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden ${className}`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between p-2.5 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 gap-2">
        {/* Left Actions: Breadcrumbs */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-medium text-slate-600 dark:text-slate-400">
          {breadcrumbs.map((bc, idx) => (
            <React.Fragment key={bc.id ?? 'root'}>
              {idx > 0 && <span className="text-slate-400 dark:text-slate-600">/</span>}
              <button
                type="button"
                onClick={() => onNavigateBreadcrumb && onNavigateBreadcrumb(bc.id)}
                className={`hover:text-primary-600 dark:hover:text-primary-400 px-1 py-0.5 rounded transition-colors ${
                  idx === breadcrumbs.length - 1 ? 'font-semibold text-slate-900 dark:text-slate-100' : ''
                }`}
              >
                {bc.name}
              </button>
            </React.Fragment>
          ))}
        </div>

        {/* Right Actions: Search, Upload, New Folder, View Mode */}
        <div className="flex items-center gap-2">
          {/* Search Input */}
          <div className="relative">
            <input
              type="text"
              data-testid="file-manager-search"
              placeholder="Filter files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-36 sm:w-48 pl-7 pr-2 py-1 text-xs bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md outline-none focus:border-primary-500"
            />
            <svg
              className="w-3.5 h-3.5 absolute left-2 top-2 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>

          {/* New Folder Button */}
          <button
            type="button"
            onClick={() => setIsCreatingFolder(true)}
            className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md flex items-center gap-1 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>New Folder</span>
          </button>

          {/* Upload Button */}
          <label className="px-2.5 py-1 text-xs font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-md flex items-center gap-1 cursor-pointer transition-colors shadow-sm">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <span>Upload</span>
            <input type="file" onChange={handleFileInputChange} className="hidden" />
          </label>

          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-md p-0.5 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
              className={`p-1 rounded ${viewMode === 'grid' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-400'}`}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                />
              </svg>
            </button>
            <button
              type="button"
              aria-label="List view"
              onClick={() => setViewMode('list')}
              className={`p-1 rounded ${viewMode === 'list' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-400'}`}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* New Folder Modal / Input Bar */}
      {isCreatingFolder && (
        <form
          onSubmit={handleCreateFolderSubmit}
          className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-xs"
        >
          <span className="font-medium text-slate-700 dark:text-slate-300">Folder Name:</span>
          <input
            type="text"
            autoFocus
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="e.g. Invoices, Reports"
            className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded outline-none focus:border-primary-500 text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="px-2.5 py-1 bg-primary-600 hover:bg-primary-700 text-white rounded font-medium"
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCreatingFolder(false);
              setNewFolderName('');
            }}
            className="px-2.5 py-1 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-300 rounded font-medium"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Content Area: Empty State or Grid / List */}
      <div className="flex-1 p-3 overflow-y-auto">
        {filteredNodes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 py-12">
            <svg className="w-12 h-12 stroke-current mb-3 opacity-60" fill="none" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z"
              />
            </svg>
            <p className="text-sm font-medium">This folder is empty</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Upload files or create a new folder to organize your workspace
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
            {filteredNodes.map((node) => {
              const isSelected = selectedNodeId === node.id;
              return (
                <div
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  onDoubleClick={() => {
                    if (node.isFolder && onOpenFolder) {
                      onOpenFolder(node.id, node.name);
                    } else if (!node.isFolder && onOpenFile) {
                      onOpenFile(node);
                    }
                  }}
                  className={`group relative flex flex-col items-center p-2.5 rounded-lg border cursor-pointer select-none transition-all ${
                    isSelected
                      ? 'bg-primary-50/70 dark:bg-primary-950/40 border-primary-400 dark:border-primary-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs'
                  }`}
                >
                  <div className="mb-2">{renderFileIcon(node)}</div>
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-200 text-center truncate w-full">
                    {node.name}
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                    {node.isFolder ? 'Folder' : formatFileSize(node.sizeBytes)}
                  </span>

                  {/* Context action buttons on hover */}
                  <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 flex items-center gap-0.5 bg-white/90 dark:bg-slate-800/90 rounded p-0.5 shadow-xs transition-opacity">
                    {onRenameNode && (
                      <button
                        type="button"
                        title="Rename"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRenameNode(node.id, node.name);
                        }}
                        className="p-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                          />
                        </svg>
                      </button>
                    )}
                    {onDeleteNode && (
                      <button
                        type="button"
                        title="Delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteNode(node.id, node.name);
                        }}
                        className="p-1 text-slate-500 hover:text-red-600 rounded"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2 px-3">Name</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">Size</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredNodes.map((node) => {
                  const isSelected = selectedNodeId === node.id;
                  return (
                    <tr
                      key={node.id}
                      onClick={() => setSelectedNodeId(node.id)}
                      onDoubleClick={() => {
                        if (node.isFolder && onOpenFolder) {
                          onOpenFolder(node.id, node.name);
                        } else if (!node.isFolder && onOpenFile) {
                          onOpenFile(node);
                        }
                      }}
                      className={`border-b border-slate-100 dark:border-slate-800/60 cursor-pointer select-none transition-colors ${
                        isSelected ? 'bg-primary-50/60 dark:bg-primary-950/40' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-2 px-3 flex items-center gap-2">
                        <div className="scale-75 origin-left">{renderFileIcon(node)}</div>
                        <span className="font-medium text-slate-800 dark:text-slate-200">{node.name}</span>
                      </td>
                      <td className="py-2 px-3 text-slate-500 dark:text-slate-400">
                        {node.isFolder ? 'Folder' : node.extension?.toUpperCase() || 'File'}
                      </td>
                      <td className="py-2 px-3 text-slate-500 dark:text-slate-400">
                        {node.isFolder ? '—' : formatFileSize(node.sizeBytes)}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {onRenameNode && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRenameNode(node.id, node.name);
                              }}
                              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                                />
                              </svg>
                            </button>
                          )}
                          {onDeleteNode && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteNode(node.id, node.name);
                              }}
                              className="p-1 text-slate-400 hover:text-red-600 rounded"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
