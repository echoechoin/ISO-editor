const messages = {
  zh: {
    selectIso: '选择 ISO 文件',
    isoImage: 'ISO 镜像',
    selectImportFiles: '选择要导入的文件',
    selectExportDir: '选择导出目标目录',
    saveAsIso: '另存为 ISO',
    exportFileOnly: '仅支持导出文件',
    exportFailed: '导出失败',
    validIso: '有效的 ISO 文件',
    selectIsoFile: '请选择 .iso 文件',
  },
  en: {
    selectIso: 'Select ISO File',
    isoImage: 'ISO Image',
    selectImportFiles: 'Select Files to Import',
    selectExportDir: 'Select Export Directory',
    saveAsIso: 'Save as ISO',
    exportFileOnly: 'Files only',
    exportFailed: 'Export failed',
    validIso: 'Valid ISO file',
    selectIsoFile: 'Please select a .iso file',
  },
};

export function t(lang, key) {
  const dict = messages[lang] || messages.zh;
  return dict[key] ?? messages.zh[key] ?? key;
}
