import {
  AlarmClock, Apple, ArrowLeft, ArrowRight, Bed, Bell, BellRing, BookOpen, Brush, CalendarDays, Camera, Check, ChevronDown,
  ChevronLeft, ChevronRight, Cloud, Code, Coffee, Coins, Download, Dumbbell, FileSpreadsheet, Flame, FlaskConical, Footprints,
  Gamepad2, Gift, Globe, GripVertical, HardDrive, Heart, Hourglass, House, Languages, Laptop, LayoutGrid, Leaf, Lightbulb, Moon,
  Music, NotebookPen, Pencil, Phone, Plus, Repeat, Settings, Smile, Sparkles, Sun, Sunset, Target, TreePine, TrendingUp, Trophy,
  Upload, X, Zap, ListTodo, Tags, Trash2, type LucideIcon,
  Ban, Settings2, ChevronUp, Eye, EyeOff, Film, Tv, GraduationCap, Plane, Link2, Library, ExternalLink, Play, Bookmark, Search, Ellipsis,
} from 'lucide-react'

export type UiIcon = LucideIcon

// UI icons: thin line icons for an Apple / Notion feel.
export {
  AlarmClock, ArrowLeft, ArrowRight, Bell, BellRing, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Cloud, Download,
  FileSpreadsheet, Flame, FlaskConical, GripVertical, HardDrive, House, Languages, Moon, NotebookPen, Pencil, Plus, Repeat, Settings,
  Sparkles, Sun, Sunset, Trophy, TrendingUp, Upload, X, LayoutGrid as Grid, ListTodo, Tags, Trash2, Ban, Settings2, ChevronUp, Eye, EyeOff,
  BookOpen, Film, Tv, GraduationCap, Plane, Link2, Library, ExternalLink, Play, Bookmark, Search, Ellipsis,
}

/** Line icons offered for habits. Keys are stored on habits as "i:<Key>". */
export const HABIT_LINE: Record<string, LucideIcon> = {
  Leaf, Tree: TreePine, Sun, Moon, Sparkles, Heart, Smile, BookOpen, Notebook: NotebookPen, Pencil, Laptop, Code, Languages,
  Lightbulb, Target, Hourglass, Zap, Fire: Flame, Trophy, Mug: Coffee, Apple, Bed, Human: Footprints, Dumbbell, Music, Camera,
  Brush, Phone, Coins, Gift, Gamepad: Gamepad2, Globe,
}
