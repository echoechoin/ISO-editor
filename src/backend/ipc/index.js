import { ipcMain } from 'electron';
import os from 'os';
import { registerDialogHandlers } from './dialog.js';
import { registerIsoHandlers } from './iso.js';
import { checkXorrisoAvailable } from '../lib/xorriso.js';

export function registerIpcHandlers() {
  ipcMain.on('app:log', (_, ...args) => console.log('[renderer]', ...args));
  ipcMain.handle('app:checkXorriso', () => ({
    available: checkXorrisoAvailable(),
    platform: os.platform(),
  }));
  registerDialogHandlers();
  registerIsoHandlers();
}
