const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  log: (...args) => ipcRenderer.send('app:log', ...args),
  checkXorriso: () => ipcRenderer.invoke('app:checkXorriso'),
  ping: () => ipcRenderer.invoke('app:ping'),
  add: (a, b) => ipcRenderer.invoke('app:add', a, b),
  showOpenDialog: (locale) => ipcRenderer.invoke('dialog:openFile', locale ?? 'zh'),
  importSelectFiles: (locale) => ipcRenderer.invoke('dialog:openFilesForImport', locale ?? 'zh'),
  filterPathsToFiles: (paths) => ipcRenderer.invoke('dialog:filterPathsToFiles', paths ?? []),
  getPathForFile: (file) => (webUtils && webUtils.getPathForFile ? webUtils.getPathForFile(file) : ''),
  validateIso: (path, locale) => ipcRenderer.invoke('iso:validate', path, locale ?? 'zh'),
  getDirectory: (path, subPath) => ipcRenderer.invoke('iso:getDirectory', path, subPath ?? ''),
  exportEntry: (isoPath, pathInIso, entryName, entryType, locale) =>
    ipcRenderer.invoke('iso:exportEntry', isoPath, pathInIso ?? '', entryName, entryType, locale ?? 'zh'),
  exportLocalFile: (localPath, fileName, locale) =>
    ipcRenderer.invoke('iso:exportLocalFile', localPath, fileName, locale ?? 'zh'),
  saveIso: (filePath, pendingModifies, locale) =>
    ipcRenderer.invoke('iso:save', filePath, pendingModifies ?? { deletions: [], imports: [] }, locale ?? 'zh'),
});
