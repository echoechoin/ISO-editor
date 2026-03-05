import React from 'react';
import {
  InsertDriveFile,
  PictureAsPdf,
  Image,
  VideoFile,
  AudioFile,
  Code,
  Description,
  Archive,
  DataObject,
  TableChart,
  Slideshow,
  FontDownload,
} from '@mui/icons-material';

const EXTENSION_ICON_MAP = {
  // 文档
  pdf: PictureAsPdf,
  doc: Description,
  docx: Description,
  txt: Description,
  rtf: Description,
  odt: Description,
  md: Description,
  markdown: Description,

  // 图片
  png: Image,
  jpg: Image,
  jpeg: Image,
  gif: Image,
  webp: Image,
  svg: Image,
  ico: Image,
  bmp: Image,
  tiff: Image,
  tif: Image,

  // 视频
  mp4: VideoFile,
  mkv: VideoFile,
  avi: VideoFile,
  mov: VideoFile,
  wmv: VideoFile,
  flv: VideoFile,
  webm: VideoFile,
  m4v: VideoFile,

  // 音频
  mp3: AudioFile,
  wav: AudioFile,
  flac: AudioFile,
  aac: AudioFile,
  ogg: AudioFile,
  wma: AudioFile,
  m4a: AudioFile,

  // 代码
  js: Code,
  jsx: Code,
  ts: Code,
  tsx: Code,
  py: Code,
  java: Code,
  c: Code,
  cpp: Code,
  h: Code,
  hpp: Code,
  go: Code,
  rs: Code,
  rb: Code,
  php: Code,
  swift: Code,
  kt: Code,
  scala: Code,
  sh: Code,
  bash: Code,
  zsh: Code,
  json: Code,
  xml: Code,
  yaml: Code,
  yml: Code,
  html: Code,
  htm: Code,
  css: Code,
  scss: Code,
  sass: Code,
  sql: Code,

  // 压缩包
  zip: Archive,
  rar: Archive,
  '7z': Archive,
  tar: Archive,
  gz: Archive,
  tgz: Archive,
  bz2: Archive,
  xz: Archive,

  // 数据 / 表格
  csv: TableChart,
  xls: TableChart,
  xlsx: TableChart,
  ods: TableChart,

  // 演示
  ppt: Slideshow,
  pptx: Slideshow,
  odp: Slideshow,

  // 字体
  ttf: FontDownload,
  otf: FontDownload,
  woff: FontDownload,
  woff2: FontDownload,

  // ISO / 镜像
  iso: DataObject,
  img: DataObject,
  bin: DataObject,
};

const DEFAULT_ICON = InsertDriveFile;

/**
 * 根据文件名获取对应的文件类型图标组件
 * @param {string} fileName - 文件名（含扩展名）
 * @returns {React.Component} MUI 图标组件
 */
export function getFileIcon(fileName) {
  if (!fileName || typeof fileName !== 'string') return DEFAULT_ICON;
  const name = fileName.replace(/;1$/i, ''); // ISO 9660 文件名可能带 ;1 后缀
  const ext = name.split('.').pop()?.toLowerCase() || '';
  return EXTENSION_ICON_MAP[ext] ?? DEFAULT_ICON;
}

/**
 * 渲染文件图标
 * @param {string} fileName - 文件名
 * @param {object} props - 传递给图标的 props（如 fontSize, color）
 */
export function FileIcon({ fileName, ...props }) {
  const IconComponent = getFileIcon(fileName);
  return <IconComponent {...props} />;
}
