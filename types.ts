
export interface Participant {
  id: string;
  name: string;
  startupName: string;
  role: string; // e.g., CEO, CTO, Designer
  interests: string; // What they like
  characteristics: string; // Personality or vibe
  targetId?: string; // The ID of the person they are gifting TO
  pin: string; // 4-digit secret code
  
  // Mission Logic
  dailyMissions?: MissionSuggestion[]; // Resets daily
  spareMissions?: MissionSuggestion[]; // Spare missions for quick refresh
  lastMissionDate?: string; // YYYY-MM-DD (KST) to track resets
  
  hiddenMission?: HiddenMission; // Persists until game end
  
  assignedGifts?: GiftSuggestion[]; // Persisted gifts
}

export interface HiddenMission {
  title: string;
  description: string;
  type: 'PHOTO' | 'AUDIO'; // Proof type
  isCompleted: boolean;
  proofData?: string; // Base64 string of the image or audio
}

export enum GamePhase {
  LANDING = 'LANDING', // Entry point to resume or create
  SETUP = 'SETUP', // Admin creates the room
  REGISTRATION = 'REGISTRATION',
  LOBBY = 'LOBBY',
  MATCHED = 'MATCHED',
}

export interface GameConfig {
  roomName: string;
  roomPin: string; // PIN shared with participants to enter the room
  adminPassword: string; // Secret password for the admin to manage the game
}

export interface GiftSuggestion {
  name: string;
  reason: string;
  estimatedPrice: string;
}

export interface MissionSuggestion {
  id: string; // Unique ID for each mission
  title: string;
  description: string;
  refreshCount?: number; // Track refresh attempts
}
