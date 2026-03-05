import { ipcMain, dialog, BrowserWindow } from 'electron';
import path from 'path';
import fs from 'fs';
import { listIsoDir, extractFile, saveIsoWithElTorito } from '../lib/xorriso.js';
import { t } from '../i18n.js';

export function registerIsoHandlers() {
  // 校验是否为 ISO 文件（仅按扩展名）
  ipcMain.handle('iso:validate', (_, filePath, locale = 'zh') => {
    const lower = (filePath || '').toLowerCase();
    const isIso = lower.endsWith('.iso');
    return {
      valid: isIso,
      path: filePath,
      message: isIso ? t(locale, 'validIso') : t(locale, 'selectIsoFile'),
    };
  });

  // 使用 xorriso -indev <iso> -lsl <dir> 返回 ISO 目录列表
  ipcMain.handle('iso:getDirectory', (_, filePath, subPath) => {
    const pathInIso = (typeof subPath === 'string' ? subPath : '') || '';
    const xorrisoDir = pathInIso === '' ? '/' : `/${pathInIso}`;
    let entries;
    try {
      entries = listIsoDir(filePath, xorrisoDir);
    } catch (err) {
      return { path: filePath, subPath: pathInIso, entries: [], error: err.message };
    }
    if (pathInIso !== '' && !entries.some((e) => e.name === '..')) {
      entries.unshift({ name: '..', type: 'directory', size: 0 });
    }
    return { path: filePath, subPath: pathInIso, entries };
  });

  // 导出文件（仅文件，不支持目录）
  ipcMain.handle('iso:exportEntry', async (event, filePath, pathInIso, entryName, entryType, locale = 'zh') => {
    if (entryType !== 'file') {
      return { ok: false, error: t(locale, 'exportFileOnly') };
    }
    const win = BrowserWindow.fromWebContents(event.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: t(locale, 'selectExportDir'),
      properties: ['openDirectory'],
    });
    if (canceled || !filePaths || filePaths.length === 0) {
      return { ok: false, canceled: true };
    }
    const destDir = filePaths[0];
    const pathInIsoFull = pathInIso ? `/${pathInIso}/${entryName}` : `/${entryName}`;
    const destFileName = entryName.replace(/;1$/i, '');
    const destPath = path.join(destDir, destFileName);
    try {
      extractFile(filePath, pathInIsoFull, destPath);
      return { ok: true, destPath };
    } catch (err) {
      const msg = (err.stderr || err.message || String(err)).slice(0, 500);
      return { ok: false, error: `${t(locale, 'exportFailed')}: ${msg}` };
    }
  });

  // 导出本地文件（导入列表中尚未写入 ISO 的文件）到用户选择的目录
  ipcMain.handle('iso:exportLocalFile', async (event, localPath, fileName, locale = 'zh') => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: t(locale, 'selectExportDir'),
      properties: ['openDirectory'],
    });
    if (canceled || !filePaths?.length) return { ok: false, canceled: true };
    const destPath = path.join(filePaths[0], fileName);
    try {
      fs.copyFileSync(localPath, destPath);
      return { ok: true, destPath };
    } catch (err) {
      return { ok: false, error: err?.message || t(locale, 'exportFailed') };
    }
  });

  // 保存 ISO：弹出“另存为”选择输出路径，执行待删除/导入后写入
  ipcMain.handle('iso:save', async (event, filePath, pendingModifies = {}, locale = 'zh') => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const { canceled, filePath: outPath } = await dialog.showSaveDialog(win, {
      title: t(locale, 'saveAsIso'),
      defaultPath: filePath,
      filters: [{ name: t(locale, 'isoImage'), extensions: ['iso'] }],
    });
    if (canceled || !outPath) return { ok: false, canceled: true };
    const { deletions = [], imports = [], renames = [], newFolders = [] } = pendingModifies;
    const result = saveIsoWithElTorito(filePath, outPath, null, deletions, imports, renames, newFolders);
    return result.ok ? { ok: true, savedPath: outPath } : result;
  });
}
