export interface Comment {
  id: string;
  userName: string;
  userEmail: string;
  text: string;
  createdAt: string;
  isOfficial: boolean;
}

export interface AIAnalysis {
  suggestedCategory: string;
  suggestedSeverity: 'Low' | 'Medium' | 'High' | 'Critical';
  estimatedResolutionDays: number;
  primaryDepartment: string;
  riskFactors: string;
  actionPlan: string;
}

export interface StatusTimelineEntry {
  status: 'Submitted' | 'Verified' | 'In Progress' | 'Resolved';
  updatedAt: string;
  note: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'Submitted' | 'Verified' | 'In Progress' | 'Resolved';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  latitude: number;
  longitude: number;
  locationName: string;
  reportedBy: string;
  reportedAt: string;
  image?: string;
  validations: string[]; // List of user emails who validated
  fakes: string[]; // List of user emails who marked as fake
  comments: Comment[];
  aiAnalysis?: AIAnalysis;
  statusTimeline: StatusTimelineEntry[];
}

export interface Citizen {
  name: string;
  email: string;
  points: number;
  badges: { id: string; name: string; icon: string; description: string; unlockedAt: string }[];
  reportedCount: number;
  validatedCount: number;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  points: number;
  participants: string[]; // List of participant emails
  date: string;
  status: 'active' | 'completed';
  category: string;
}

export interface PredictiveInsight {
  id: string;
  title: string;
  description: string;
  severity: 'Low' | 'Medium' | 'High';
  hotspotArea: string;
  recommendedAction: string;
}

export interface CivicAIResponse {
  message: string;
  suggestedAction?: string;
  suggestedChallengeId?: string;
}
