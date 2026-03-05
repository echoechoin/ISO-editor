import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useIsoEditor } from '../context/IsoEditorContext';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  InputBase,
} from '@mui/material';
import Folder from '@mui/icons-material/Folder';
import Delete from '@mui/icons-material/Delete';
import { FileIcon } from '../utils/fileIcons';
import FileDownload from '@mui/icons-material/FileDownload';
import DriveFileRenameOutline from '@mui/icons-material/DriveFileRenameOutline';
import CreateNewFolder from '@mui/icons-material/CreateNewFolder';
import { formatSize } from '../utils/formatSize';

function isPendingDelete(entryPath, deletions) {
  if (!deletions?.length) return false;
  const norm = (s) => (s || '').replace(/;1$/i, '');
  return deletions.some((p) => {
    const pNorm = norm(p).replace(/\/$/, '');
    const pathNorm = norm(entryPath);
    return pNorm === pathNorm || pathNorm.startsWith(pNorm + '/');
  });
}

function getImportsForCurrentDir(currentPathInIso, imports) {
  if (!imports?.length) return [];
  const dirPath = currentPathInIso ? `/${currentPathInIso}` : '/';
  return imports
    .filter((imp) => {
      const parent = imp.destInIso.replace(/\/[^/]+$/, '') || '/';
      return parent === dirPath;
    })
    .map((imp) => ({
      name: imp.name,
      type: 'file',
      size: imp.size ?? 0,
      _isImport: true,
      localPath: imp.localPath,
    }));
}

function getNewFoldersForCurrentDir(currentPathInIso, newFolders) {
  if (!newFolders?.length) return [];
  const dirPath = currentPathInIso ? `/${currentPathInIso}`.replace(/\/+/g, '/') : '/';
  return newFolders
    .filter((p) => {
      const parts = p.split('/').filter(Boolean);
      if (parts.length === 0) return false;
      const parentParts = parts.slice(0, -1);
      const parentPath = parentParts.length ? '/' + parentParts.join('/') : '/';
      return parentPath === dirPath;
    })
    .map((p) => ({
      name: p.split('/').filter(Boolean).pop() || '',
      type: 'directory',
      size: 0,
      _isNewFolder: true,
    }));
}

function getDisplayName(entry, fullPath, renames) {
  const r = (renames || []).find((x) => x.from === fullPath);
  return r ? r.to.split('/').filter(Boolean).pop() : entry.name;
}

export default function DirectoryTable() {
  const { t } = useTranslation();
  const {
    directory,
    currentPathInIso,
    selectedEntryKey,
    setSelectedEntryKey,
    exportingKey,
    pendingModifies,
    handleOpenFolder,
    handleDeleteEntry,
    handleNewFolder,
    handleRenameEntry,
    handleExportEntry,
    handleImportDrop,
    handleImportDragOver,
    handleImportDragLeave,
  } = useIsoEditor();
  const [contextMenu, setContextMenu] = useState(null);
  const [editingKey, setEditingKey] = useState(null);
  const [editingValue, setEditingValue] = useState('');
  const [dragOverEntryKey, setDragOverEntryKey] = useState(null);
  const inputRef = useRef(null);
  const { deletions = [], imports = [], renames = [], newFolders = [] } = pendingModifies || {};
  const rawEntries = directory?.entries || [];
  const filtered = rawEntries.filter((entry) => {
    const baseName = entry.rawName ?? entry.name;
    const fullPath = currentPathInIso ? `/${currentPathInIso}/${baseName}` : `/${baseName}`;
    return !isPendingDelete(fullPath, deletions);
  });
  const importEntries = getImportsForCurrentDir(currentPathInIso, imports);
  const newFolderEntries = getNewFoldersForCurrentDir(currentPathInIso, newFolders);
  const existingNames = new Set(filtered.map((e) => e.name));
  const newImports = importEntries.filter((e) => !existingNames.has(e.name));
  for (const imp of newImports) existingNames.add(imp.name);
  const newFoldersFiltered = newFolderEntries.filter(
    (e) => !filtered.some((f) => (f.rawName ?? f.name) === e.name)
  );
  const entries = [...filtered, ...newFoldersFiltered, ...newImports];

  useEffect(() => {
    if (editingKey && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingKey]);

  const handleContextMenu = (e, entry) => {
    e.preventDefault();
    e.stopPropagation();
    if (entry.name === '..') return;
    setContextMenu({ mouseX: e.clientX, mouseY: e.clientY, entry });
  };

  const handleCloseContextMenu = () => setContextMenu(null);

  const handleNewFolderClick = () => {
    handleCloseContextMenu();
    handleNewFolder?.();
  };

  const handleRenameClick = () => {
    const entry = contextMenu?.entry;
    handleCloseContextMenu();
    if (!entry || !handleRenameEntry) return;
    const baseName = entry.rawName ?? entry.name;
    const fullPath = currentPathInIso ? `/${currentPathInIso}/${baseName}` : `/${baseName}`;
    const displayName = getDisplayName(entry, fullPath, renames);
    const entryKey = currentPathInIso ? `${currentPathInIso}/${displayName}` : displayName;
    setEditingKey(entryKey);
    setEditingValue(displayName);
  };

  const handleRenameSubmit = () => {
    if (!editingKey || !handleRenameEntry) return;
    const entry = entries.find((e) => {
      const baseName = e.rawName ?? e.name;
      const fullPath = currentPathInIso ? `/${currentPathInIso}/${baseName}` : `/${baseName}`;
      const disp = getDisplayName(e, fullPath, renames);
      const key = currentPathInIso ? `${currentPathInIso}/${disp}` : disp;
      return key === editingKey;
    });
    if (entry) {
      handleRenameEntry(entry, editingValue);
    }
    setEditingKey(null);
    setEditingValue('');
  };

  const handleRenameCancel = () => {
    setEditingKey(null);
    setEditingValue('');
  };

  const startRenameForEntry = useCallback(
    (entry) => {
      if (!entry || entry.name === '..' || !handleRenameEntry) return;
      const baseName = entry.rawName ?? entry.name;
      const fullPath = currentPathInIso ? `/${currentPathInIso}/${baseName}` : `/${baseName}`;
      const displayName = getDisplayName(entry, fullPath, renames);
      const entryKey = currentPathInIso ? `${currentPathInIso}/${displayName}` : displayName;
      setEditingKey(entryKey);
      setEditingValue(displayName);
    },
    [currentPathInIso, renames, handleRenameEntry]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'F2' && selectedEntryKey) {
        const entry = entries.find((en) => {
          const bn = en.rawName ?? en.name;
          const fp = currentPathInIso ? `/${currentPathInIso}/${bn}` : `/${bn}`;
          const disp = getDisplayName(en, fp, renames);
          const key = currentPathInIso ? `${currentPathInIso}/${disp}` : disp;
          return key === selectedEntryKey;
        });
        if (entry) {
          e.preventDefault();
          startRenameForEntry(entry);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEntryKey, entries, currentPathInIso, renames, startRenameForEntry]);

  const getDestPathForEntry = useCallback(
    (entry) => {
      if (entry.name === '..') {
        const parts = currentPathInIso.split('/').filter(Boolean);
        parts.pop();
        return parts.join('/');
      }
      if (entry.type === 'directory') {
        const name = entry.rawName ?? entry.name;
        return currentPathInIso ? `${currentPathInIso}/${name}` : name;
      }
      return currentPathInIso;
    },
    [currentPathInIso]
  );

  const handleContainerDragOver = useCallback(
    (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      setDragOverEntryKey(null);
      handleImportDragOver?.(e);
    },
    [handleImportDragOver]
  );

  const handleContainerDragLeave = useCallback(
    (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) {
        setDragOverEntryKey(null);
        handleImportDragLeave?.(e);
      }
    },
    [handleImportDragLeave]
  );

  const handleContainerDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragOverEntryKey(null);
      handleImportDrop?.(e, currentPathInIso);
    },
    [handleImportDrop, currentPathInIso]
  );

  const handleRowDragOver = useCallback(
    (e, entryKey, destPath) => {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'copy';
      setDragOverEntryKey(entryKey);
      handleImportDragOver?.(e);
    },
    [handleImportDragOver]
  );

  const handleRowDragLeave = useCallback((e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverEntryKey(null);
    }
  }, []);

  const handleRowDrop = useCallback(
    (e, destPath) => {
      e.preventDefault();
      e.stopPropagation();
      setDragOverEntryKey(null);
      handleImportDrop?.(e, destPath);
    },
    [handleImportDrop]
  );

  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{ flex: 1, minHeight: 0, overflow: 'auto' }}
      tabIndex={0}
      onDragOver={handleContainerDragOver}
      onDragLeave={handleContainerDragLeave}
      onDrop={handleContainerDrop}
      onContextMenu={(e) => {
        if (e.target.closest('tbody tr')) return;
        e.preventDefault();
        setContextMenu({ mouseX: e.clientX, mouseY: e.clientY, entry: null });
      }}
    >
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell width={40} />
            <TableCell>{t('directory.fileName')}</TableCell>
            <TableCell align="right">{t('directory.size')}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {entries.map((entry, i) => {
            const baseName = entry.rawName ?? entry.name;
            const fullPath = currentPathInIso ? `/${currentPathInIso}/${baseName}` : `/${baseName}`;
            const displayName = getDisplayName(entry, fullPath, renames);
            const entryKey = currentPathInIso ? `${currentPathInIso}/${displayName}` : displayName;
            const isSelected = selectedEntryKey === entryKey;
            const isEditing = editingKey === entryKey;
            const destPath = getDestPathForEntry(entry);
            const isDragOver = dragOverEntryKey === entryKey;
            return (
              <TableRow
                key={`${entry.name}-${i}`}
                selected={isSelected}
                onContextMenu={(e) => handleContextMenu(e, entry)}
                onClick={() => setSelectedEntryKey(entryKey)}
                onDragOver={(e) => handleRowDragOver(e, entryKey, destPath)}
                onDragLeave={handleRowDragLeave}
                onDrop={(e) => handleRowDrop(e, destPath)}
                onDoubleClick={(e) => {
                  if (entry.type === 'directory') {
                    e.preventDefault();
                    handleOpenFolder(e, entry);
                  }
                }}
                role={entry.type === 'directory' ? 'button' : undefined}
                tabIndex={entry.type === 'directory' ? 0 : undefined}
                onKeyDown={(e) => {
                  if (entry.type === 'directory' && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    handleOpenFolder(e, entry);
                  }
                }}
                sx={{
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                  ...(entry.type === 'directory' && isDragOver && {
                    bgcolor: 'action.selected',
                    borderLeft: '3px solid',
                    borderColor: 'primary.main',
                  }),
                }}
              >
                <TableCell>
                  {entry.type === 'directory' ? (
                    <Folder fontSize="small" color="action" />
                  ) : (
                    <FileIcon fileName={displayName} fontSize="small" color="action" />
                  )}
                </TableCell>
                <TableCell
                  sx={{
                    minWidth: 0,
                    maxWidth: 320,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isEditing ? (
                    <InputBase
                      inputRef={inputRef}
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onBlur={handleRenameSubmit}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleRenameSubmit();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          handleRenameCancel();
                        }
                      }}
                      onClick={(e) => e.stopPropagation()}
                      sx={{
                        fontSize: 'inherit',
                        width: '100%',
                        '& input': { py: 0, px: 0.5 },
                      }}
                    />
                  ) : (
                    displayName
                  )}
                </TableCell>
                <TableCell align="right">{formatSize(entry.size)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <Menu
        open={contextMenu !== null}
        onClose={handleCloseContextMenu}
        anchorReference="anchorPosition"
        anchorPosition={
          contextMenu ? { top: contextMenu.mouseY, left: contextMenu.mouseX } : undefined
        }
        slotProps={{
          paper: {
            sx: { minWidth: 120, py: '2px', px: 0 },
          },
        }}
      >
        <MenuItem onClick={handleNewFolderClick} sx={{ py: '2px', px: 1.5, minHeight: 'auto' }}>
          <ListItemIcon sx={{ minWidth: 28 }}>
            <CreateNewFolder fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={t('directory.newFolder')} primaryTypographyProps={{ fontSize: '0.8125rem' }} />
        </MenuItem>
        {contextMenu?.entry && (
          <>
            <MenuItem onClick={handleRenameClick} sx={{ py: '2px', px: 1.5, minHeight: 'auto' }}>
              <ListItemIcon sx={{ minWidth: 28 }}>
                <DriveFileRenameOutline fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('directory.rename')} primaryTypographyProps={{ fontSize: '0.8125rem' }} />
            </MenuItem>
            <MenuItem
              onClick={() => {
                handleCloseContextMenu();
                handleDeleteEntry?.({ preventDefault: () => {}, stopPropagation: () => {} }, contextMenu.entry);
              }}
              sx={{ py: '2px', px: 1.5, minHeight: 'auto' }}
            >
              <ListItemIcon sx={{ minWidth: 28 }}>
                <Delete fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('directory.delete')} primaryTypographyProps={{ fontSize: '0.8125rem' }} />
            </MenuItem>
            {!contextMenu.entry._isNewFolder && (
              <MenuItem
                onClick={() => {
                  handleCloseContextMenu();
                  if (contextMenu.entry.type === 'file') {
                    handleExportEntry?.({ preventDefault: () => {}, stopPropagation: () => {} }, contextMenu.entry);
                  }
                }}
                disabled={
                  contextMenu.entry.type === 'directory' ||
                  exportingKey ===
                    (currentPathInIso
                      ? `${currentPathInIso}/${contextMenu.entry.name}`
                      : contextMenu.entry.name)
                }
                sx={{ py: '2px', px: 1.5, minHeight: 'auto' }}
              >
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <FileDownload fontSize="small" />
                </ListItemIcon>
                <ListItemText
                  primary={contextMenu.entry.type === 'directory' ? t('directory.exportFileOnly') : t('directory.export')}
                  primaryTypographyProps={{ fontSize: '0.8125rem' }}
                />
              </MenuItem>
            )}
          </>
        )}
      </Menu>
    </TableContainer>
  );
}
