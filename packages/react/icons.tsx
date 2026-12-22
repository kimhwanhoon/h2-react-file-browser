import {
  createContext,
  useContext,
  type ComponentType,
  type SVGProps,
} from "react";
import {
  ArchiveRestore as DefaultArchiveRestore,
  ArrowDownWideNarrow as DefaultArrowDownWideNarrow,
  ArrowLeft as DefaultArrowLeft,
  ArrowRight as DefaultArrowRight,
  ArrowUpRight as DefaultArrowUpRight,
  Bookmark as DefaultBookmark,
  Check as DefaultCheck,
  ChevronDown as DefaultChevronDown,
  ChevronLeft as DefaultChevronLeft,
  ChevronRight as DefaultChevronRight,
  Circle as DefaultCircle,
  CircleAlert as DefaultCircleAlert,
  ClipboardPaste as DefaultClipboardPaste,
  Clock3 as DefaultClock3,
  Columns2 as DefaultColumns2,
  Columns3 as DefaultColumns3,
  Command as DefaultCommand,
  Copy as DefaultCopy,
  CornerDownLeft as DefaultCornerDownLeft,
  Download as DefaultDownload,
  Ellipsis as DefaultEllipsis,
  Eye as DefaultEye,
  FileCode as DefaultFileCode,
  FileText as DefaultFileText,
  FileType as DefaultFileType,
  FileWarning as DefaultFileWarning,
  Files as DefaultFiles,
  Film as DefaultFilm,
  Folder as DefaultFolder,
  FolderInput as DefaultFolderInput,
  FolderPlus as DefaultFolderPlus,
  Globe as DefaultGlobe,
  HardDrive as DefaultHardDrive,
  Headphones as DefaultHeadphones,
  History as DefaultHistory,
  Image as DefaultImage,
  Keyboard as DefaultKeyboard,
  LayoutGrid as DefaultLayoutGrid,
  List as DefaultList,
  ListChecks as DefaultListChecks,
  ListFilter as DefaultListFilter,
  LoaderCircle as DefaultLoaderCircle,
  Maximize as DefaultMaximize,
  Maximize2 as DefaultMaximize2,
  Menu as DefaultMenu,
  Minimize as DefaultMinimize,
  Minimize2 as DefaultMinimize2,
  Monitor as DefaultMonitor,
  Moon as DefaultMoon,
  Music as DefaultMusic,
  PanelLeftClose as DefaultPanelLeftClose,
  PanelLeftOpen as DefaultPanelLeftOpen,
  FolderSearch as DefaultFolderSearch,
  Palette as DefaultPalette,
  PanelRight as DefaultPanelRight,
  Pencil as DefaultPencil,
  Plus as DefaultPlus,
  Redo2 as DefaultRedo2,
  RotateCcw as DefaultRotateCcw,
  RotateCw as DefaultRotateCw,
  Save as DefaultSave,
  Scissors as DefaultScissors,
  Search as DefaultSearch,
  Send as DefaultSend,
  Settings2 as DefaultSettings2,
  Star as DefaultStar,
  Sun as DefaultSun,
  Tag as DefaultTag,
  Trash2 as DefaultTrash2,
  Undo2 as DefaultUndo2,
  Upload as DefaultUpload,
  Users as DefaultUsers,
  X as DefaultX,
  ZoomIn as DefaultZoomIn,
  ZoomOut as DefaultZoomOut,
} from "lucide-react";

export type FileBrowserIconName =
  | "archiveRestore"
  | "arrowDownWideNarrow"
  | "arrowLeft"
  | "arrowRight"
  | "arrowUpRight"
  | "bookmark"
  | "check"
  | "chevronDown"
  | "chevronLeft"
  | "chevronRight"
  | "circle"
  | "circleAlert"
  | "clipboardPaste"
  | "clock3"
  | "columns2"
  | "columns3"
  | "command"
  | "copy"
  | "cornerDownLeft"
  | "download"
  | "ellipsis"
  | "eye"
  | "fileCode"
  | "fileText"
  | "fileType"
  | "fileWarning"
  | "files"
  | "film"
  | "folder"
  | "folderInput"
  | "folderPlus"
  | "globe"
  | "hardDrive"
  | "headphones"
  | "history"
  | "image"
  | "keyboard"
  | "layoutGrid"
  | "list"
  | "listChecks"
  | "listFilter"
  | "loaderCircle"
  | "maximize"
  | "maximize2"
  | "menu"
  | "minimize"
  | "minimize2"
  | "monitor"
  | "moon"
  | "music"
  | "panelLeftClose"
  | "panelLeftOpen"
  | "folderSearch"
  | "palette"
  | "panelRight"
  | "pencil"
  | "plus"
  | "redo2"
  | "rotateCcw"
  | "rotateCw"
  | "save"
  | "scissors"
  | "search"
  | "send"
  | "settings2"
  | "star"
  | "sun"
  | "tag"
  | "trash2"
  | "undo2"
  | "upload"
  | "users"
  | "x"
  | "zoomIn"
  | "zoomOut";

export type FileBrowserIconProps = SVGProps<SVGSVGElement> & {
  size?: number | string;
};
export type FileBrowserIcons = Partial<
  Record<FileBrowserIconName, ComponentType<FileBrowserIconProps>>
>;
export const IconOverrides = createContext<FileBrowserIcons | undefined>(
  undefined,
);

function bind(
  name: FileBrowserIconName,
  className: string,
  Default: ComponentType<FileBrowserIconProps>,
) {
  return function BrowserIcon(props: FileBrowserIconProps) {
    const Override = useContext(IconOverrides)?.[name];
    if (!Override)
      return <Default aria-hidden="true" focusable="false" {...props} />;
    return (
      <Override
        width={24}
        height={24}
        aria-hidden="true"
        focusable="false"
        {...props}
        className={["lucide", className, props.className]
          .filter(Boolean)
          .join(" ")}
      />
    );
  };
}

export const ArchiveRestore = bind(
  "archiveRestore",
  "lucide-archive-restore",
  DefaultArchiveRestore,
);
export const ArrowDownWideNarrow = bind(
  "arrowDownWideNarrow",
  "lucide-arrow-down-wide-narrow",
  DefaultArrowDownWideNarrow,
);
export const ArrowLeft = bind(
  "arrowLeft",
  "lucide-arrow-left",
  DefaultArrowLeft,
);
export const ArrowRight = bind(
  "arrowRight",
  "lucide-arrow-right",
  DefaultArrowRight,
);
export const ArrowUpRight = bind(
  "arrowUpRight",
  "lucide-arrow-up-right",
  DefaultArrowUpRight,
);
export const Bookmark = bind("bookmark", "lucide-bookmark", DefaultBookmark);
export const Check = bind("check", "lucide-check", DefaultCheck);
export const ChevronDown = bind(
  "chevronDown",
  "lucide-chevron-down",
  DefaultChevronDown,
);
export const ChevronLeft = bind(
  "chevronLeft",
  "lucide-chevron-left",
  DefaultChevronLeft,
);
export const ChevronRight = bind(
  "chevronRight",
  "lucide-chevron-right",
  DefaultChevronRight,
);
export const Circle = bind("circle", "lucide-circle", DefaultCircle);
export const CircleAlert = bind(
  "circleAlert",
  "lucide-circle-alert",
  DefaultCircleAlert,
);
export const ClipboardPaste = bind(
  "clipboardPaste",
  "lucide-clipboard-paste",
  DefaultClipboardPaste,
);
export const Clock3 = bind("clock3", "lucide-clock-3", DefaultClock3);
export const Columns2 = bind("columns2", "lucide-columns-2", DefaultColumns2);
export const Columns3 = bind("columns3", "lucide-columns-3", DefaultColumns3);
export const Command = bind("command", "lucide-command", DefaultCommand);
export const Copy = bind("copy", "lucide-copy", DefaultCopy);
export const CornerDownLeft = bind(
  "cornerDownLeft",
  "lucide-corner-down-left",
  DefaultCornerDownLeft,
);
export const Download = bind("download", "lucide-download", DefaultDownload);
export const Ellipsis = bind("ellipsis", "lucide-ellipsis", DefaultEllipsis);
export const Eye = bind("eye", "lucide-eye", DefaultEye);
export const FileCode = bind("fileCode", "lucide-file-code", DefaultFileCode);
export const FileText = bind("fileText", "lucide-file-text", DefaultFileText);
export const FileType = bind("fileType", "lucide-file-type", DefaultFileType);
export const FileWarning = bind(
  "fileWarning",
  "lucide-file-warning",
  DefaultFileWarning,
);
export const Files = bind("files", "lucide-files", DefaultFiles);
export const Film = bind("film", "lucide-film", DefaultFilm);
export const Folder = bind("folder", "lucide-folder", DefaultFolder);
export const FolderInput = bind(
  "folderInput",
  "lucide-folder-input",
  DefaultFolderInput,
);
export const FolderPlus = bind(
  "folderPlus",
  "lucide-folder-plus",
  DefaultFolderPlus,
);
export const Globe = bind("globe", "lucide-globe", DefaultGlobe);
export const HardDrive = bind(
  "hardDrive",
  "lucide-hard-drive",
  DefaultHardDrive,
);
export const Headphones = bind(
  "headphones",
  "lucide-headphones",
  DefaultHeadphones,
);
export const History = bind("history", "lucide-history", DefaultHistory);
export const Image = bind("image", "lucide-image", DefaultImage);
export const Keyboard = bind("keyboard", "lucide-keyboard", DefaultKeyboard);
export const LayoutGrid = bind(
  "layoutGrid",
  "lucide-layout-grid",
  DefaultLayoutGrid,
);
export const List = bind("list", "lucide-list", DefaultList);
export const ListChecks = bind(
  "listChecks",
  "lucide-list-checks",
  DefaultListChecks,
);
export const ListFilter = bind(
  "listFilter",
  "lucide-list-filter",
  DefaultListFilter,
);
export const LoaderCircle = bind(
  "loaderCircle",
  "lucide-loader-circle",
  DefaultLoaderCircle,
);
export const Maximize = bind("maximize", "lucide-maximize", DefaultMaximize);
export const Maximize2 = bind(
  "maximize2",
  "lucide-maximize-2",
  DefaultMaximize2,
);
export const Menu = bind("menu", "lucide-menu", DefaultMenu);
export const Minimize = bind("minimize", "lucide-minimize", DefaultMinimize);
export const Minimize2 = bind(
  "minimize2",
  "lucide-minimize-2",
  DefaultMinimize2,
);
export const Monitor = bind("monitor", "lucide-monitor", DefaultMonitor);
export const Moon = bind("moon", "lucide-moon", DefaultMoon);
export const Music = bind("music", "lucide-music", DefaultMusic);
export const PanelLeftClose = bind(
  "panelLeftClose",
  "lucide-panel-left-close",
  DefaultPanelLeftClose,
);
export const PanelLeftOpen = bind(
  "panelLeftOpen",
  "lucide-panel-left-open",
  DefaultPanelLeftOpen,
);
export const FolderSearch = bind(
  "folderSearch",
  "lucide-folder-search",
  DefaultFolderSearch,
);
export const Palette = bind("palette", "lucide-palette", DefaultPalette);
export const PanelRight = bind(
  "panelRight",
  "lucide-panel-right",
  DefaultPanelRight,
);
export const Pencil = bind("pencil", "lucide-pencil", DefaultPencil);
export const Plus = bind("plus", "lucide-plus", DefaultPlus);
export const Redo2 = bind("redo2", "lucide-redo-2", DefaultRedo2);
export const RotateCcw = bind(
  "rotateCcw",
  "lucide-rotate-ccw",
  DefaultRotateCcw,
);
export const RotateCw = bind("rotateCw", "lucide-rotate-cw", DefaultRotateCw);
export const Save = bind("save", "lucide-save", DefaultSave);
export const Scissors = bind("scissors", "lucide-scissors", DefaultScissors);
export const Search = bind("search", "lucide-search", DefaultSearch);
export const Send = bind("send", "lucide-send", DefaultSend);
export const Settings2 = bind(
  "settings2",
  "lucide-settings-2",
  DefaultSettings2,
);
export const Star = bind("star", "lucide-star", DefaultStar);
export const Sun = bind("sun", "lucide-sun", DefaultSun);
export const Tag = bind("tag", "lucide-tag", DefaultTag);
export const Trash2 = bind("trash2", "lucide-trash-2", DefaultTrash2);
export const Undo2 = bind("undo2", "lucide-undo-2", DefaultUndo2);
export const Upload = bind("upload", "lucide-upload", DefaultUpload);
export const Users = bind("users", "lucide-users", DefaultUsers);
export const X = bind("x", "lucide-x", DefaultX);
export const ZoomIn = bind("zoomIn", "lucide-zoom-in", DefaultZoomIn);
export const ZoomOut = bind("zoomOut", "lucide-zoom-out", DefaultZoomOut);
