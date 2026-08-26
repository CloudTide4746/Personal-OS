export interface GameToStudyRecord {
  id?: number;
  legacyId: string;
  createdAt: Date;
  selectedTasks: string[];
  whatHappened: string;
  whatRemaining: string;
  minVictory: string;
  lowDiffTask: string;
  mainTask: string;
}
