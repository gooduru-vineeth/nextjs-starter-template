export interface UserOverview {
  totalListeningSeconds: number;
  documentsCompleted: number;
  documentsInProgress: number;
  currentStreak: number;
  longestStreak: number;
  averageSpeed: number;
}

export interface HeatmapEntry {
  date: string;
  minutes: number;
}
