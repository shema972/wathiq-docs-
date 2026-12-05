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
  titleFr: string;
  titleAr: string;
  note: string;
  required: boolean;
}

export interface PassportChecklistConfig {
  label: string;
  noteFr: string;
  noteAr: string;
  simulatedDossierPrefix: string;
  simulatedProcessingNote: string;
  commonDocuments: ChecklistItemConfig[];
  firstPassportDocuments: ChecklistItemConfig[];
  renewalDocuments: ChecklistItemConfig[];
}
