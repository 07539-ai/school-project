export interface ConsentForm {
  id: string;
  code: string;
  title: string;
  schoolName: string;
  academicYear: string;
  targetClass: string;
  description: string;
  detailedPoints: string[];
  activityDate: string;
  location: string;
  fee: number;
  deadline: string; // ISO string: YYYY-MM-DDTHH:mm:ss
  createdAt: string;
  teacherContact: {
    name: string;
    position: string;
    phone: string;
    email: string;
  };
  totalExpectedStudents: number;
  status: 'active' | 'closed';
}

export interface Student {
  id: string;
  studentId: string;
  name: string;
  classroom: string;
  number: string;
  parentName: string;
  parentEmail: string;
  parentPhone: string;
}

export interface Submission {
  id: string;
  formId: string;
  confirmationCode: string;
  studentName: string;
  studentClass: string;
  studentNumber: string;
  parentName: string;
  parentRelationship: 'บิดา' | 'มารดา' | 'ผู้ปกครอง' | 'ญาติ';
  parentPhone: string;
  parentEmail: string;
  decision: 'agree' | 'disagree';
  disagreeReason?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  medicalNotes?: string;
  signatureDataUrl: string;
  signedAt: string; // ISO string
  calendarEventId?: string;
  gmailConfirmationSent?: boolean;
}

export interface ReminderLog {
  id: string;
  formId: string;
  formTitle: string;
  studentName: string;
  recipientEmail: string;
  sentAt: string;
  status: 'success' | 'failed';
  channel: 'gmail' | 'calendar';
  messagePreview: string;
}
