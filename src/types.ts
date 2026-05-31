/**
 * ClipFlow TikTok Shared Type Definitions
 */

export enum VideoStatus {
  UPLOADED = "UPLOADED",
  PROCESSING = "PROCESSING",
  READY = "READY",
  FAILED = "FAILED",
  ARCHIVED = "ARCHIVED"
}

export enum ClipStatus {
  DRAFT = "DRAFT",
  PROCESSING = "PROCESSING",
  READY = "READY",
  SCHEDULED = "SCHEDULED",
  POSTED = "POSTED",
  FAILED = "FAILED",
  ARCHIVED = "ARCHIVED"
}

export enum CalendarStatus {
  DRAFT = "DRAFT",
  SCHEDULED = "SCHEDULED",
  REMINDER_SENT = "REMINDER_SENT",
  POSTED = "POSTED",
  FAILED = "FAILED",
  CANCELLED = "CANCELLED"
}

export type ClipFormat = "Original" | "TikTok 9:16" | "Square 1:1" | "YouTube Shorts 9:16" | "Instagram Reels 9:16";

export type PublishMode = "AUTO_PUBLISH_ENABLED" | "MANUAL_REMINDER_MODE";

export type SubtitleStyle =
  | "TikTok Bold"
  | "Alex Hormozi Style"
  | "Minimal White"
  | "Yellow Highlight"
  | "Dark Premium"
  | "Karaoke Word by Word";

export type CaptionTone =
  | "drôle"
  | "sérieux"
  | "viral"
  | "choquant"
  | "éducatif"
  | "storytelling"
  | "business"
  | "motivation"
  | "dark aesthetic";

export type SubtitleItem = {
  id: string;
  text: string;
  startTime: number; // in seconds
  endTime: number;   // in seconds
};

export interface SourceVideo {
  id: string;
  title: string;
  description: string;
  source: string; // e.g., "Upload local", "YouTube Link", etc.
  videoUrl: string; // Resolves to local video or pexels placeholder file
  duration: number; // in seconds
  fileSize: string; // e.g., "120 MB"
  format: string; // e.g., "MP4"
  resolution: string; // e.g., "1920x1080"
  dateImported: string; // ISO date
  thumbnail: string;
  status: VideoStatus;
  clipsCount: number;
  notes?: string;
}

export interface Clip {
  id: string;
  sourceVideoId: string;
  title: string;
  startTime: number; // in seconds
  endTime: number; // in seconds
  duration: number; // in seconds
  thumbnail: string;
  videoUrl?: string; // Generated cut clip URL
  status: ClipStatus;
  format: ClipFormat;
  caption: string;
  hashtags: string;
  tiktokAccountId?: string;
  scheduledAt?: string; // ISO date string
  
  // Custom format settings (TikTok Format Editor)
  cropMode?: "crop-center" | "background-blur" | "fit-borders" | "zoom-in";
  textTop?: string;
  watermark?: string;
  logo?: string;
  progressBar?: boolean;
  fontTitle?: string;
  fontColor?: string;
  textPosition?: "top" | "middle" | "bottom";
  preset?: string;
  
  // Subtitles
  subtitlesStyle?: SubtitleStyle;
  subtitles?: SubtitleItem[];
}

export interface TikTokAccount {
  id: string;
  name: string;
  username: string;
  avatar: string;
  followers?: number;
  niche: string;
  language: string;
  country: string;
  postFrequency: string; // e.g. "3 posts / week"
  targetPostsPerDay: number;
  bestPostTime: string; // e.g. "18:00"
  apiConnected: boolean;
  publishMode: PublishMode;
  notes?: string;
}

export interface ScheduledPost {
  id: string;
  clipId: string;
  tiktokAccountId: string;
  caption: string;
  hashtags: string;
  scheduledAt: string; // ISO timestamp
  timezone: string; // e.g., "Europe/Paris"
  status: CalendarStatus;
  publishMode: PublishMode;
  notes?: string;
  error?: string;
}

export interface VideoAnalytics {
  id: string;
  clipId: string;
  tiktokAccountId: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  engagementRate: number; // in percentage
  clipScore: number; // weighted score
  postedAt: string; // ISO timestamp
  tiktokUrl?: string;
}

export interface AppNotification {
  id: string;
  type: "success" | "warning" | "info" | "error";
  title: string;
  message: string;
  url?: string;
  createdAt: string;
  read: boolean;
}

export interface AutoClipSuggestion {
  id: string;
  title: string;
  startTime: number;
  endTime: number;
  duration: number;
  score: number; // 0 to 100
  reason: string;
  transcript: string;
}
