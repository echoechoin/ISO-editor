import { execFileSync, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

const SECTOR_SIZE = 2048;

// GUI 应用（如打包后的 Electron）不继承终端 PATH，需补充 Homebrew 等常见路径
const EXTRA_PATHS = {
  darwin: ['/opt/homebrew/bin', '/usr/local/bin'],
  linux: ['/usr/local/bin', '/usr/bin'],
  win32: [],
};

function getExecEnv() {
  const platform = os.platform();
  const extra = EXTRA_PATHS[platform] || [];
  const existing = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  const combined = [...extra, ...existing];
  const pathStr = combined.join(path.delimiter);
  return { ...process.env, PATH: pathStr };
}

/**
 * 检测 xorriso 命令是否可用
 * @returns {boolean}
 */
export function checkXorrisoAvailable() {
  try {
    execFileSync('xorriso', ['-version'], {
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
      env: getExecEnv(),
    });
    return true;
  } catch (err) {
    if (err.code === 'ENOENT' || err.errno === -2) return false;
    return true; // 其他错误（如权限）视为已安装
  }
}

function logXorriso(args) {
  console.log('[xorriso]', ['xorriso', ...args].join(' '));
}

/**
 * 使用 xorriso -indev <iso> -lsl <dir> 列出 ISO 内目录。
 * 输出格式类似 ls -l，例如：dr-xr-xr-x    1 0        0               0 May  1  2024 'EFI'
 * @returns {Array<{ name: string, type: 'file'|'directory', size: number }>}
 */
export function listIsoDir(isoPath, dirPath) {
  const pathInIso = dirPath || '/';
  let out;
  const listArgs = ['-indev', isoPath, '-lsl', pathInIso];
  try {
    logXorriso(listArgs);
    out = execFileSync('xorriso', listArgs, {
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024,
      env: getExecEnv(),
    });
  } catch (err) {
    const msg = (err.stderr || err.message || String(err)).slice(0, 500);
    throw new Error(`xorriso 执行失败: ${msg}`);
  }
  const entries = [];
  const lines = out.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (
      trimmed.startsWith('GNU xorriso') ||
      trimmed.startsWith('xorriso ') ||
      trimmed.startsWith('libisofs') ||
      trimmed.startsWith('Drive ') ||
      trimmed.startsWith('Media ') ||
      trimmed.startsWith('Boot ') ||
      trimmed.startsWith('Volume ') ||
      trimmed.startsWith('total ')
    )
      continue;
    const first = trimmed[0];
    const type = first === 'd' ? 'directory' : first === '-' ? 'file' : null;
    if (type === null) continue;
    const parts = trimmed.split(/\s+/);
    if (parts.length < 5) continue;
    const sizeVal = parseInt(parts[4], 10);
    const size = Number.isInteger(sizeVal) && sizeVal >= 0 ? sizeVal : 0;
    // xorriso -lsl 对含空格的文件名用单引号包裹，如 '考研数学三大计算 参考答案.pdf'
    // 若用 split(/\s+/) 会拆散，需从首个以 ' 开头的 part 起拼接至行尾再剥引号
    let rawName;
    const quoteStart = parts.findIndex((p) => p.startsWith("'"));
    if (quoteStart >= 0) {
      rawName = parts.slice(quoteStart).join(' ').replace(/^'|'$/g, '');
    } else {
      rawName = parts[parts.length - 1].replace(/^'|'$/g, '');
    }
    const name = rawName.replace(/;1$/i, '');
    if (name === '.' || name === '') continue;
    if (name === '..') {
      entries.push({ name: '..', type: 'directory', size: 0 });
      continue;
    }
    entries.push({ name, rawName, type, size: type === 'directory' ? 0 : size });
  }
  return entries;
}

/**
 * 使用 xorriso -osirrox on -indev <iso> -extract <path_in_iso> <dest> 从 ISO 导出文件。
 * @param {string} isoPath - ISO 文件路径
 * @param {string} pathInIsoFull - ISO 内完整路径，如 /boot/grub.cfg
 * @param {string} destPath - 导出目标本地路径
 */
export function extractFile(isoPath, pathInIsoFull, destPath) {
  const extractArgs = ['-osirrox', 'on', '-indev', isoPath, '-extract', pathInIsoFull, destPath];
  logXorriso(extractArgs);
  execFileSync('xorriso', extractArgs, {
    encoding: 'utf-8',
    maxBuffer: 50 * 1024 * 1024,
    env: getExecEnv(),
  });
}

/**
 * 运行 xorriso -indev <iso> -report_el_torito plain 获取 El Torito 引导信息。
 * @returns {string} 原始报告文本
 */
export function reportElTorito(isoPath) {
  const reportArgs = ['-indev', isoPath, '-report_el_torito', 'plain'];
  try {
    logXorriso(reportArgs);
    return execFileSync('xorriso', reportArgs, {
      encoding: 'utf-8',
      maxBuffer: 64 * 1024,
      env: getExecEnv(),
    });
  } catch (err) {
    const msg = (err.stderr || err.message || String(err)).slice(0, 500);
    throw new Error(`xorriso report_el_torito 失败: ${msg}`);
  }
}

/**
 * 解析 -report_el_torito plain 输出。
 * 支持：El Torito boot img（platform）、El Torito img path（ISO 内路径）、El Torito img blks（块数）、或同一行含 Ldsiz/LBA。
 * 优先使用 pathInIso 通过 xorriso -extract 提取，无 path 时再用 lba/blocks 做 raw 读取。
 * @param {string} report
 * @returns {Array<{ platform: string, pathInIso?: string, lba?: number, blocks?: number }>}
 */
export function parseElToritoReport(report) {
  const lines = report.split('\n');
  const byIndex = {}; // idx -> { platform?, pathInIso?, lba?, blocks? }

  for (const line of lines) {
    const t = line.trim();
    // El Torito img path :   1  /isolinux/isolinux.bin
    const pathMatch = t.match(/El Torito img path\s*:\s*(\d+)\s+(.+)/);
    if (pathMatch) {
      const [, idx, isoPath] = pathMatch;
      const pathInIso = isoPath.trim().replace(/^['"]|['"]$/g, '');
      if (!byIndex[idx]) byIndex[idx] = {};
      byIndex[idx].pathInIso = pathInIso.startsWith('/') ? pathInIso : `/${pathInIso}`;
      continue;
    }
    // El Torito boot img :   1  BIOS  y   none  0x0000  0x00      4      528185 → 同行含 Ldsiz、LBA
    const longMatch = t.match(/El Torito boot img\s*:\s*(\d+)\s+(\w+)\s+.+\s+(\d+)\s+(\d+)\s*$/);
    if (longMatch) {
      const [, idx, platform, ldsiz, lba] = longMatch;
      if (!byIndex[idx]) byIndex[idx] = {};
      byIndex[idx].platform = platform;
      byIndex[idx].lba = parseInt(lba, 10);
      byIndex[idx].blocks = parseInt(ldsiz, 10);
      continue;
    }
    // El Torito boot img  N  PLAT  LBA（短格式）
    const bootMatch = t.match(/El Torito boot img\s+(\d+)\s+(\S+)\s+.+\s+(\d+)\s*$/);
    if (bootMatch) {
      const [, idx, platform, lba] = bootMatch;
      if (!byIndex[idx]) byIndex[idx] = {};
      byIndex[idx].platform = platform;
      byIndex[idx].lba = parseInt(lba, 10);
      continue;
    }
    const blksMatch = t.match(/El Torito img blks\s+(\d+)\s+(\d+)/);
    if (blksMatch) {
      const [, idx, blocks] = blksMatch;
      if (!byIndex[idx]) byIndex[idx] = {};
      byIndex[idx].blocks = parseInt(blocks, 10);
    }
  }

  return Object.entries(byIndex)
    .filter(([, e]) => e.platform && (e.pathInIso || (e.lba != null && e.blocks != null && e.blocks > 0)))
    .map(([, e]) => e);
}

/**
 * 从 ISO 中提取 El Torito 引导映像到临时目录（用于保存时重新构造引导）。
 * 优先用 xorriso -extract 按 pathInIso 提取（如 /isolinux/isolinux.bin、/boot/efi.img）；
 * 无 pathInIso 时再用 lba/blocks 做 raw 扇区读取。
 * @param {string} isoPath
 * @returns {{ tmpDir: string, biosPath: string | null, efiPath: string | null, bootImages: Array<{ platform: string, path: string }> }}
 */
export function extractElToritoBootImages(isoPath) {
  const report = reportElTorito(isoPath);
  const entries = parseElToritoReport(report);
  if (entries.length === 0) {
    return { tmpDir: '', biosPath: null, efiPath: null, bootImages: [] };
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'iso-editor-eltorito-'));
  const bootImages = [];
  let biosPath = null;
  let efiPath = null;

  for (const entry of entries) {
    const { platform } = entry;
    const outPath = path.join(tmpDir, `${platform}.img`);

    if (entry.pathInIso) {
      extractFile(isoPath, entry.pathInIso, outPath);
    } else if (entry.lba != null && entry.blocks != null && entry.blocks > 0) {
      const fd = fs.openSync(isoPath, 'r');
      try {
        const start = entry.lba * SECTOR_SIZE;
        const len = entry.blocks * SECTOR_SIZE;
        const buf = Buffer.alloc(len);
        fs.readSync(fd, buf, 0, len, start);
        fs.writeFileSync(outPath, buf);
      } finally {
        fs.closeSync(fd);
      }
    } else {
      continue;
    }

    bootImages.push({ platform, path: outPath });
    if (platform === 'BIOS') biosPath = outPath;
    if (platform === 'UEFI') efiPath = outPath;
  }

  return { tmpDir, biosPath, efiPath, bootImages };
}

/**
 * 根据已提取的 El Torito 映像构建 xorriso 引导参数（用于 -indev / -outdev 重写时保留引导）。
 * 参考 mk-rayos.sh：discard 后重新注入 BIOS/UEFI 映像。
 * @param {{ tmpDir: string, biosPath: string | null, efiPath: string | null }} extracted
 * @returns {string[]} xorriso 参数数组
 */
export function buildXorrisoBootArgs(extracted) {
  const { biosPath, efiPath } = extracted;
  if (!biosPath && !efiPath) {
    return ['-boot_image', 'any', 'keep'];
  }
  const args = ['-boot_image', 'any', 'discard'];
  if (biosPath) {
    args.push('-map', biosPath, '/isolinux/isolinux.bin');
    args.push('-boot_image', 'isolinux', 'dir=/isolinux');
  }
  if (efiPath) {
    if (biosPath) args.push('-boot_image', 'any', 'next');
    args.push('-map', efiPath, '/boot/efi.img');
    args.push('-boot_image', 'any', 'efi_path=/boot/efi.img');
    args.push('-boot_image', 'any', 'platform_id=0xef');
    args.push('-boot_image', 'any', 'emul_type=no_emulation');
  }
  return args;
}

/**
 * 将 ISO 保存到目标路径，并重新注入已提取的 El Torito 引导映像（若有）。
 * @param {string} isoPath - 源 ISO 路径
 * @param {string} outPath - 输出 ISO 路径
 * @param {{ tmpDir?: string, biosPath?: string | null, efiPath?: string | null }} [existingExtracted] - 若已提取过可传入，否则内部会提取
 * @param {string[]} [pathsToDelete] - 待删除的 ISO 内路径
 * @param {Array<{ localPath: string, destInIso: string }>} [imports] - 待导入：本地路径 -> ISO 内路径
 * @param {Array<{ from: string, to: string }>} [renames] - 待重命名：原路径 -> 新路径
 * @param {string[]} [newFolders] - 待新建的 ISO 内目录路径
 * @returns {{ ok: boolean, error?: string }}
 */
export function saveIsoWithElTorito(
  isoPath,
  outPath,
  existingExtracted = null,
  pathsToDelete = [],
  imports = [],
  renames = [],
  newFolders = []
) {
  let extracted = existingExtracted;
  let didExtract = false;
  try {
    if (!extracted || (!extracted.biosPath && !extracted.efiPath)) {
      const result = extractElToritoBootImages(isoPath);
      if (result.bootImages.length === 0) {
        extracted = { tmpDir: '', biosPath: null, efiPath: null };
      } else {
        extracted = result;
        didExtract = true;
      }
    }
    const bootArgs = buildXorrisoBootArgs(extracted);
    const rmArgs = [...pathsToDelete]
      .filter((p) => p && typeof p === 'string')
      .sort((a, b) => b.length - a.length) // 子路径在前，先删子再删父
      .flatMap((p) => ['-rm_r', p]); // -rm_r 可删除目录树，-rm 仅能删文件
    const validImports = (imports || []).filter(
      (i) => i?.localPath && i?.destInIso && fs.existsSync(i.localPath)
    );
    const mvArgs = (renames || [])
      .filter((r) => r?.from && r?.to)
      .flatMap((r) => ['-mv', r.from, r.to]);
    const mkdirArgs = [...(newFolders || [])]
      .filter((p) => p && typeof p === 'string')
      .sort((a, b) => a.length - b.length) // 父目录在前，先建父再建子
      .flatMap((p) => ['-mkdir', p]);
    // -indev 与 -outdev 不同且输出文件已存在时，xorriso 会报 FAILURE；先删除输出文件
    const outPathResolved = path.resolve(outPath);
    const isoPathResolved = path.resolve(isoPath);
    if (outPathResolved !== isoPathResolved && fs.existsSync(outPath)) {
      fs.unlinkSync(outPath);
    }
    // xorriso 要求：可变长度命令（-rm、-mv、-mkdir）需用 -- 终止参数列表
    // -mkdir 需在 -map 之前执行，确保目标目录存在；-mkdir 后也需 -- 否则会误把 -map、-commit 当路径创建
    // -return_with SORRY 0：-rm 找不到路径等 SORRY 级问题不导致非零退出
    const mapArgs = validImports.flatMap((i) => ['-map', i.localPath, i.destInIso]);
    const saveArgs = [
      '-indev',
      isoPath,
      '-outdev',
      outPath,
      '-return_with',
      'SORRY',
      '0',
      ...bootArgs,
      ...rmArgs,
      ...mvArgs,
      '--',
      ...mkdirArgs,
      ...(mkdirArgs.length > 0 ? ['--'] : []), // 终止 -mkdir 参数列表，避免 -map 被当作路径
      ...mapArgs,
      '-commit',
    ];
    logXorriso(saveArgs);
    // 含空格的路径：用 shell 执行，每个参数用单引号包裹（路径内单引号用 '\'' 转义）
    const hasSpaces = saveArgs.some((a) => typeof a === 'string' && a.includes(' '));
    const shellQuote = (s) => `'${String(s).replace(/'/g, "'\\''")}'`;
    const execOpts = { encoding: 'utf-8', maxBuffer: 50 * 1024 * 1024, env: getExecEnv() };
    if (hasSpaces) {
      const cmd = ['xorriso', ...saveArgs].map(shellQuote).join(' ');
      execSync(cmd, execOpts);
    } else {
      execFileSync('xorriso', saveArgs, execOpts);
    }
    return { ok: true };
  } catch (err) {
    const stderr = (err.stderr || err.stdout || err.message || String(err)).slice(0, 800);
    console.error('[xorriso] 保存失败:', stderr);
    return { ok: false, error: `保存失败: ${stderr}` };
  } finally {
    if (didExtract && extracted?.tmpDir && fs.existsSync(extracted.tmpDir)) {
      try {
        fs.rmSync(extracted.tmpDir, { recursive: true });
      } catch (_) {}
    }
  }
}
