export type RequestType = '' | 'first' | 'renewal';

export interface PassportFormData {
  fullName: string;
  birthDate: string;
  wilaya: string;
  requestType: RequestType;
}

export type FormFieldKey = keyof PassportFormData;

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  updatedFields?: FormFieldKey[];
  isError?: boolean;
  isVoice?: boolean;
}

export interface ChecklistItemConfig {
  id: string;
  title: string;
  titleAr: string;
  required: boolean;
}

export interface OfficialLinkConfig {
  id: string;
  label: string;
  url: string;
}

export interface PassportChecklistConfig {
  label: string;
  renewalNotice: string;
  noteAr: string;
  simulatedDossierPrefix: string;
  simulatedProcessingNote: string;
  documents: ChecklistItemConfig[];
  officialLinks: OfficialLinkConfig[];
}
