import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const IsoEditorContext = createContext(null);

export function useIsoEditor() {
  const ctx = useContext(IsoEditorContext);
  if (!ctx) throw new Error('useIsoEditor must be used within IsoEditorProvider');
  return ctx;
}

export function IsoEditorProvider({ children }) {
  const { t, i18n } = useTranslation();
  const [filePath, setFilePath] = useState('');
  const [validateResult, setValidateResult] = useState(null);
  const [directory, setDirectory] = useState(null);
  const [directoryError, setDirectoryError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [viewMode, setViewMode] = useState('main');
  const [currentPathInIso, setCurrentPathInIso] = useState('');
  const [backHistory, setBackHistory] = useState([]);
  const [forwardHistory, setForwardHistory] = useState([]);
  const [selectedEntryKey, setSelectedEntryKey] = useState(null);
  const [exportResult, setExportResult] = useState(null);
  const [exportingKey, setExportingKey] = useState(null);
  const [saveResult, setSaveResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteConfirmEntry, setDeleteConfirmEntry] = useState(null);
  const [importError, setImportError] = useState(null);
  const [importDragOver, setImportDragOver] = useState(false);
  const [newFolderDialogOpen, setNewFolderDialogOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [pendingModifies, setPendingModifies] = useState({
    deletions: [],
    imports: [],
    renames: [],
    newFolders: [],
  });
  const [undoHistory, setUndoHistory] = useState([]);
  const [redoHistory, setRedoHistory] = useState([]);

  useEffect(() => {
    if (window.electronAPI?.log) {
      window.electronAPI.log('[pendingModifies]', JSON.stringify(pendingModifies, null, 2));
    }
  }, [pendingModifies]);

  const applyModify = useCallback(
    (updater) => {
      setUndoHistory((h) => [...h, pendingModifies]);
      setRedoHistory([]);
      setPendingModifies(updater);
    },
    [pendingModifies]
  );

  const handleUndo = useCallback(() => {
    if (undoHistory.length === 0) return;
    const prev = undoHistory[undoHistory.length - 1];
    setRedoHistory((h) => [...h, pendingModifies]);
    setUndoHistory((h) => h.slice(0, -1));
    setPendingModifies(prev);
  }, [undoHistory, pendingModifies]);

  const handleRedo = useCallback(() => {
    if (redoHistory.length === 0) return;
    const next = redoHistory[redoHistory.length - 1];
    setUndoHistory((h) => [...h, pendingModifies]);
    setRedoHistory((h) => h.slice(0, -1));
    setPendingModifies(next);
  }, [redoHistory, pendingModifies]);

  const checkIsIso = useCallback((pathOrName) => {
    const s = (pathOrName || '').toLowerCase();
    return s.endsWith('.iso');
  }, []);

  const validateAndLoadDirectory = useCallback(
    async (path) => {
      if (!path) return;
      setLoading(true);
      setValidateResult(null);
      setDirectory(null);
      setDirectoryError(null);
      try {
        const result = await window.electronAPI.validateIso(path, i18n.language);
        setFilePath(path);
        setValidateResult(result);
        if (result.valid) {
          setViewMode('directory');
          setCurrentPathInIso('');
          setBackHistory([]);
          setForwardHistory([]);
          setPendingModifies({ deletions: [], imports: [], renames: [], newFolders: [] });
          setUndoHistory([]);
          setRedoHistory([]);
          if (window.electronAPI.getDirectory) {
            const dir = await window.electronAPI.getDirectory(path, '');
            setDirectory(dir);
          } else {
            setDirectoryError(t('messages.getDirectoryUnavailable'));
          }
        }
      } catch (err) {
        setDirectoryError(err?.message || t('messages.loadDirFailed'));
      } finally {
        setLoading(false);
      }
    },
    [t, i18n.language]
  );

  const handleSelectClick = useCallback(async () => {
    const path = await window.electronAPI.showOpenDialog(i18n.language);
    await validateAndLoadDirectory(path);
  }, [validateAndLoadDirectory, i18n.language]);

  const handleDrop = useCallback(
    async (e) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      let path = '';
      if (window.electronAPI.getPathForFile) {
        path = window.electronAPI.getPathForFile(file);
      }
      if (path) {
        await validateAndLoadDirectory(path);
      } else {
        const name = file.name || '';
        if (checkIsIso(name)) {
          setValidateResult({
            valid: false,
            path: '',
            message: t('messages.selectIsoViaButton'),
          });
        } else {
          setValidateResult({
            valid: false,
            path: '',
            message: t('messages.selectIsoFile'),
          });
        }
      }
    },
    [validateAndLoadDirectory, checkIsIso, t]
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleBackToMain = useCallback(() => {
    setViewMode('main');
    setFilePath('');
    setValidateResult(null);
    setDirectory(null);
    setDirectoryError(null);
    setCurrentPathInIso('');
    setBackHistory([]);
    setForwardHistory([]);
    setExportResult(null);
    setSaveResult(null);
    setPendingModifies({ deletions: [], imports: [], renames: [], newFolders: [] });
    setUndoHistory([]);
    setRedoHistory([]);
    setLoading(false);
  }, []);

  const loadDirectoryAt = useCallback(
    async (subPath) => {
      if (!filePath || !window.electronAPI.getDirectory) return;
      const pathInIso = typeof subPath === 'string' ? subPath : '';
      setLoading(true);
      setDirectoryError(null);
      setExportResult(null);
      setSaveResult(null);
      setSelectedEntryKey(null);
      try {
        const dir = await window.electronAPI.getDirectory(filePath, pathInIso);
        if (dir && Array.isArray(dir.entries)) {
          setCurrentPathInIso(pathInIso);
          setDirectory(dir);
          setDirectoryError(dir.error || null);
        } else {
          setDirectoryError(t('messages.dirDataError'));
        }
      } catch (err) {
        setDirectoryError(err?.message || t('messages.loadDirFailed'));
      } finally {
        setLoading(false);
      }
    },
    [filePath, t]
  );

  const handleOpenFolder = useCallback(
    (e, entry) => {
      if (entry.type !== 'directory') return;
      e.preventDefault();
      e.stopPropagation();
      const name = entry.name || '';
      if (name === '..') {
        const parts = currentPathInIso.split('/').filter(Boolean);
        parts.pop();
        loadDirectoryAt(parts.join('/'));
        return;
      }
      const nextPath = currentPathInIso ? `${currentPathInIso}/${name}` : name;
      setBackHistory((prev) => [...prev, currentPathInIso]);
      setForwardHistory([]);
      loadDirectoryAt(nextPath);
    },
    [currentPathInIso, loadDirectoryAt]
  );

  const handleBackInBrowser = useCallback(() => {
    if (backHistory.length > 0) {
      const target = backHistory[backHistory.length - 1];
      setBackHistory((prev) => prev.slice(0, -1));
      setForwardHistory((prev) => [...prev, currentPathInIso]);
      loadDirectoryAt(target);
      return;
    }
    if (currentPathInIso === '') return;
    const parts = currentPathInIso.split('/').filter(Boolean);
    parts.pop();
    loadDirectoryAt(parts.join('/'));
  }, [currentPathInIso, backHistory, loadDirectoryAt]);

  const handleForwardInBrowser = useCallback(() => {
    if (forwardHistory.length === 0) return;
    const target = forwardHistory[forwardHistory.length - 1];
    setForwardHistory((prev) => prev.slice(0, -1));
    setBackHistory((prev) => [...prev, currentPathInIso]);
    loadDirectoryAt(target);
  }, [currentPathInIso, forwardHistory, loadDirectoryAt]);

  const handleSave = useCallback(async () => {
    setSaveResult(null);
    if (!window.electronAPI?.saveIso) return;
    setSaving(true);
    try {
      const result = await window.electronAPI.saveIso(filePath, pendingModifies, i18n.language);
      if (result?.ok) {
        setSaveResult({ success: true, message: t('messages.savedTo', { path: result.savedPath }) });
        setPendingModifies({ deletions: [], imports: [], renames: [], newFolders: [] });
        setUndoHistory([]);
        setRedoHistory([]);
        setFilePath(result.savedPath);
        if (window.electronAPI.getDirectory) {
          setLoading(true);
          try {
            const dir = await window.electronAPI.getDirectory(result.savedPath, currentPathInIso);
            if (dir && Array.isArray(dir.entries)) {
              setDirectory(dir);
              setDirectoryError(dir.error || null);
            }
          } catch (err) {
            setDirectoryError(err?.message || t('messages.loadDirFailed'));
          } finally {
            setLoading(false);
          }
        }
      } else if (!result?.canceled) {
        setSaveResult({ success: false, message: result?.error || t('messages.saveFailed') });
      }
    } catch (err) {
      setSaveResult({ success: false, message: err?.message || t('messages.saveFailed') });
    } finally {
      setSaving(false);
    }
  }, [filePath, pendingModifies, currentPathInIso, t, i18n.language]);

  const addFilesToImports = useCallback(
    async (files, destPathInIso) => {
      if (!files?.length) return;
      setImportError(null);
      const dest = destPathInIso !== undefined ? destPathInIso : currentPathInIso;
      const destDir = dest ? `/${dest}`.replace(/\/+/g, '/') : '/';

      const getExistingNames = async () => {
        const names = new Set();
        const norm = (s) => (s || '').replace(/;1$/i, '');
        if (dest === currentPathInIso && directory?.entries) {
          for (const e of directory.entries) {
            const fullPath =
              currentPathInIso ? `/${currentPathInIso}/${e.rawName ?? e.name}` : `/${e.rawName ?? e.name}`;
            if (!pendingModifies.deletions?.some((d) => d === fullPath || fullPath.startsWith(d + '/'))) {
              names.add(norm(e.rawName ?? e.name));
            }
          }
        } else if (filePath && window.electronAPI?.getDirectory) {
          const dir = await window.electronAPI.getDirectory(filePath, dest);
          if (dir?.entries) {
            for (const e of dir.entries) {
              names.add(norm(e.rawName ?? e.name));
            }
          }
        }
        for (const imp of pendingModifies.imports ?? []) {
          const parent = imp.destInIso.replace(/\/[^/]+$/, '') || '/';
          if (parent === destDir) names.add(imp.name);
        }
        for (const p of pendingModifies.newFolders ?? []) {
          const parts = p.split('/').filter(Boolean);
          const parentPath = parts.length > 1 ? '/' + parts.slice(0, -1).join('/') : '/';
          if (parentPath === destDir) names.add(parts[parts.length - 1] || '');
        }
        for (const r of pendingModifies.renames ?? []) {
          if (!r.to) continue;
          const toParent = r.to.replace(/\/[^/]+$/, '') || '/';
          if (toParent === destDir) names.add(r.to.split('/').filter(Boolean).pop() || '');
        }
        return names;
      };

      const existingNames = await getExistingNames();
      const duplicates = files.filter((f) => existingNames.has(f.name));
      if (duplicates.length > 0) {
        setImportError(t('messages.importDuplicate', { names: duplicates.map((d) => d.name).join(', ') }));
        return;
      }

      applyModify((prev) => {
        const newImports = files.map((f) => ({
          localPath: f.localPath,
          destInIso: `${destDir}/${f.name}`.replace(/\/+/g, '/'),
          name: f.name,
          size: f.size ?? 0,
        }));
        const imports = [...(prev.imports ?? [])];
        for (const imp of newImports) {
          if (!imports.some((i) => i.destInIso === imp.destInIso)) {
            imports.push(imp);
          }
        }
        return { ...prev, imports };
      });
    },
    [currentPathInIso, directory, filePath, pendingModifies, t, applyModify]
  );

  const handleImport = useCallback(async () => {
    if (!window.electronAPI?.importSelectFiles) return;
    const files = await window.electronAPI.importSelectFiles(i18n.language);
    await addFilesToImports(files);
  }, [addFilesToImports, i18n.language]);

  const handleImportDrop = useCallback(
    async (e, destPathInIso) => {
      e.preventDefault();
      setImportDragOver(false);
      const fileList = e.dataTransfer?.files;
      if (!fileList?.length || !window.electronAPI?.getPathForFile) return;
      const paths = [];
      for (let i = 0; i < fileList.length; i++) {
        const p = window.electronAPI.getPathForFile(fileList[i]);
        if (p) paths.push(p);
      }
      if (!paths.length) return;
      const files = window.electronAPI?.filterPathsToFiles
        ? await window.electronAPI.filterPathsToFiles(paths)
        : paths.map((p) => ({
            localPath: p,
            name: p.split(/[/\\]/).pop() || '',
            size: 0,
          }));
      if (!files.length) return;
      await addFilesToImports(files, destPathInIso);
    },
    [addFilesToImports]
  );

  const handleImportDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setImportDragOver(true);
  }, []);

  const handleImportDragLeave = useCallback((e) => {
    e.preventDefault();
    setImportDragOver(false);
  }, []);

  const handleNewFolder = useCallback(() => {
    setNewFolderName(t('directory.newFolder'));
    setNewFolderDialogOpen(true);
  }, [t]);

  const handleNewFolderDialogClose = useCallback(() => {
    setNewFolderDialogOpen(false);
  }, []);

  const handleNewFolderDialogSubmit = useCallback(() => {
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      handleNewFolderDialogClose();
      return;
    }
    if (/[\\/:*?"<>|]/.test(trimmed)) {
      window.alert(t('messages.folderNameInvalid'));
      return;
    }
    const fullPath = (currentPathInIso ? `/${currentPathInIso}/${trimmed}` : `/${trimmed}`).replace(
      /\/+/g,
      '/'
    );
    applyModify((prev) => {
      const folders = prev.newFolders ?? [];
      if (folders.includes(fullPath)) return prev;
      return { ...prev, newFolders: [...folders, fullPath] };
    });
    handleNewFolderDialogClose();
  }, [currentPathInIso, newFolderName, handleNewFolderDialogClose, t, applyModify]);

  const handleRenameEntry = useCallback(
    (entry, newName) => {
      if (!newName || !newName.trim()) return;
      const trimmed = newName.trim();
      if (/[\\/:*?"<>|]/.test(trimmed)) {
        window.alert(t('messages.nameInvalid'));
        return;
      }
      const baseName = entry.rawName ?? entry.name;
      const fullPath = currentPathInIso ? `/${currentPathInIso}/${baseName}` : `/${baseName}`;
      const parentPath = currentPathInIso ? `/${currentPathInIso}` : '/';
      const newFullPath = `${parentPath}/${trimmed}`.replace(/\/+/g, '/');
      if (fullPath === newFullPath) return;
      if (entry._isImport) {
        applyModify((prev) => ({
          ...prev,
          imports: (prev.imports ?? []).map((i) =>
            i.destInIso === fullPath ? { ...i, destInIso: newFullPath, name: trimmed } : i
          ),
        }));
      } else {
        applyModify((prev) => {
          const renames = (prev.renames ?? []).filter((r) => r.from !== fullPath);
          renames.push({ from: fullPath, to: newFullPath });
          const deletions = (prev.deletions ?? []).filter(
            (d) => d !== fullPath && !d.startsWith(fullPath + '/')
          );
          return { ...prev, renames, deletions };
        });
      }
    },
    [currentPathInIso, t, applyModify]
  );

  const performDeleteEntry = useCallback(
    (entry) => {
      if (!entry || entry.name === '..') return;
      const baseName = entry.rawName ?? entry.name;
      const fullPath = currentPathInIso ? `/${currentPathInIso}/${baseName}` : `/${baseName}`;
      if (entry._isImport) {
        applyModify((prev) => ({
          ...prev,
          imports: (prev.imports ?? []).filter((i) => i.destInIso !== fullPath),
        }));
      } else if (entry._isNewFolder) {
        applyModify((prev) => ({
          ...prev,
          newFolders: (prev.newFolders ?? []).filter((p) => p !== fullPath),
        }));
      } else {
        applyModify((prev) => {
          const deletions = prev.deletions ?? [];
          return deletions.includes(fullPath) ? prev : { ...prev, deletions: [...deletions, fullPath] };
        });
      }
    },
    [currentPathInIso, applyModify]
  );

  const handleDeleteEntry = useCallback(
    (e, entry) => {
      e?.stopPropagation?.();
      if (entry?.name === '..') return;
      setDeleteConfirmEntry(entry);
    },
    []
  );

  const handleDeleteConfirm = useCallback(() => {
    if (deleteConfirmEntry) {
      performDeleteEntry(deleteConfirmEntry);
      setDeleteConfirmEntry(null);
    }
  }, [deleteConfirmEntry, performDeleteEntry]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirmEntry(null);
  }, []);

  const handleExportEntry = useCallback(
    async (e, entry) => {
      e.stopPropagation();
      if (entry.type !== 'file') return;
      const key = currentPathInIso ? `${currentPathInIso}/${entry.name}` : entry.name;
      setExportResult(null);
      setExportingKey(key);
      if (entry._isImport && !window.electronAPI?.exportLocalFile) {
        setExportingKey(null);
        return;
      }
      if (!entry._isImport && !window.electronAPI?.exportEntry) {
        setExportingKey(null);
        return;
      }
      if (entry._isImport && !entry.localPath) {
        setExportingKey(null);
        return;
      }
      try {
        const result = entry._isImport
          ? await window.electronAPI.exportLocalFile(entry.localPath, entry.name, i18n.language)
          : await window.electronAPI.exportEntry(
              filePath,
              currentPathInIso,
              entry.rawName ?? entry.name,
              entry.type,
              i18n.language
            );
        if (result?.ok) {
          setExportResult({ success: true, message: t('messages.exportedTo', { path: result.destPath }) });
        } else if (!result?.canceled) {
          setExportResult({ success: false, message: result?.error || t('messages.exportFailed') });
        }
      } catch (err) {
        setExportResult({ success: false, message: err?.message || t('messages.exportFailed') });
      } finally {
        setExportingKey(null);
      }
    },
    [filePath, currentPathInIso, t, i18n.language]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        const hasMods =
          (pendingModifies.deletions?.length ?? 0) > 0 ||
          (pendingModifies.imports?.length ?? 0) > 0 ||
          (pendingModifies.renames?.length ?? 0) > 0 ||
          (pendingModifies.newFolders?.length ?? 0) > 0;
        if (viewMode === 'directory' && filePath && hasMods) {
          handleSave();
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          if (viewMode === 'directory' && redoHistory.length > 0) handleRedo();
        } else {
          e.preventDefault();
          if (viewMode === 'directory' && undoHistory.length > 0) handleUndo();
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'y') {
        e.preventDefault();
        if (viewMode === 'directory' && redoHistory.length > 0) handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, filePath, pendingModifies, handleSave, handleUndo, handleRedo, undoHistory.length, redoHistory.length]);

  const value = {
    filePath,
    validateResult,
    directory,
    directoryError,
    loading,
    dragOver,
    viewMode,
    currentPathInIso,
    backHistory,
    forwardHistory,
    selectedEntryKey,
    setSelectedEntryKey,
    exportResult,
    setExportResult,
    exportingKey,
    saveResult,
    setSaveResult,
    saving,
    deleteConfirmEntry,
    importError,
    setImportError,
    importDragOver,
    newFolderDialogOpen,
    newFolderName,
    setNewFolderName,
    pendingModifies,
    handleSelectClick,
    handleDrop,
    handleDragOver,
    handleDragLeave,
    handleBackToMain,
    handleBackInBrowser,
    handleForwardInBrowser,
    handleSave,
    handleImport,
    handleImportDrop,
    handleImportDragOver,
    handleImportDragLeave,
    handleOpenFolder,
    handleDeleteEntry,
    handleDeleteConfirm,
    handleDeleteCancel,
    handleNewFolder,
    handleRenameEntry,
    handleExportEntry,
    handleNewFolderDialogClose,
    handleNewFolderDialogSubmit,
    handleUndo,
    handleRedo,
    canUndo: undoHistory.length > 0,
    canRedo: redoHistory.length > 0,
    hasModifications:
      (pendingModifies.deletions?.length ?? 0) > 0 ||
      (pendingModifies.imports?.length ?? 0) > 0 ||
      (pendingModifies.renames?.length ?? 0) > 0 ||
      (pendingModifies.newFolders?.length ?? 0) > 0,
  };

  return (
    <IsoEditorContext.Provider value={value}>
      {children}
    </IsoEditorContext.Provider>
  );
}
