export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export interface IntakeData {
  processDescription: string;
  triggers: string[];
  apps: string[];
  errorHandling: string[];
  toneOfVoice: string;
  additionalNotes: string;
}

export interface WorkflowResult {
  json: object;
  summary: string;
}
