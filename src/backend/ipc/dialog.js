import { ipcMain, dialog, BrowserWindow } from 'electron';
import fs from 'fs';
import path from 'path';
import { t } from '../i18n.js';

export function registerDialogHandlers() {
  ipcMain.handle('dialog:openFile', async (event, locale = 'zh') => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: t(locale, 'selectIso'),
      filters: [{ name: t(locale, 'isoImage'), extensions: ['iso'] }],
      properties: ['openFile'],
    });
    if (canceled || filePaths.length === 0) return null;
    return filePaths[0];
  });

  // 选择要导入到 ISO 的文件（多选），仅文件，不含文件夹，返回 [{ localPath, name, size }]
  ipcMain.handle('dialog:openFilesForImport', async (event, locale = 'zh') => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: t(locale, 'selectImportFiles'),
      properties: ['openFile', 'multiSelections'],
    });
    if (canceled || !filePaths?.length) return [];
    const result = [];
    for (const p of filePaths) {
      try {
        const stat = fs.statSync(p);
        if (stat.isDirectory()) continue;
        result.push({
          localPath: p,
          name: path.basename(p),
          size: stat.size,
        });
      } catch (_) {}
    }
    return result;
  });

  // 将路径列表过滤为仅文件，返回 [{ localPath, name, size }]（用于拖拽导入）
  ipcMain.handle('dialog:filterPathsToFiles', async (event, paths) => {
    if (!Array.isArray(paths) || paths.length === 0) return [];
    const result = [];
    for (const p of paths) {
      if (typeof p !== 'string') continue;
      try {
        const stat = fs.statSync(p);
        if (stat.isDirectory()) continue;
        result.push({
          localPath: p,
          name: path.basename(p),
          size: stat.size,
        });
      } catch (_) {}
    }
    return result;
  });
}
