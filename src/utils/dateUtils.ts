export interface DeadlineStatus {
  status: 'expired' | 'urgent' | 'approaching' | 'normal';
  label: string;
  badgeClass: string;
  borderClass: string;
  bgClass: string;
  diffHours: number;
  diffDays: number;
  timeRemainingText: string;
  isClose: boolean; // within 3 days
}

export function getDeadlineStatus(deadlineIso: string): DeadlineStatus {
  const now = new Date();
  const deadline = new Date(deadlineIso);
  const diffMs = deadline.getTime() - now.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffMs <= 0) {
    return {
      status: 'expired',
      label: 'ครบกำหนดส่งแล้ว',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/60',
      borderClass: 'border-rose-300 dark:border-rose-800/60',
      bgClass: 'bg-rose-50 dark:bg-rose-950/40',
      diffHours: 0,
      diffDays: 0,
      timeRemainingText: 'หมดเขตการส่งแล้ว',
      isClose: false,
    };
  }

  const hoursRemainder = diffHours % 24;
  const minutesRemainder = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  let timeRemainingText = '';
  if (diffDays > 0) {
    timeRemainingText = `เหลืออีก ${diffDays} วัน ${hoursRemainder} ชั่วโมง`;
  } else if (diffHours > 0) {
    timeRemainingText = `เหลืออีก ${diffHours} ชั่วโมง ${minutesRemainder} นาที`;
  } else {
    timeRemainingText = `เหลืออีกเพียง ${minutesRemainder} นาทีเท่านั้น!`;
  }

  // Urgent: <= 24 hours
  if (diffHours <= 24) {
    return {
      status: 'urgent',
      label: 'ด่วนมาก · ใกล้หมดเขต',
      badgeClass: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/60',
      borderClass: 'border-rose-300 dark:border-rose-800/60',
      bgClass: 'bg-rose-50 dark:bg-rose-950/40',
      diffHours,
      diffDays,
      timeRemainingText,
      isClose: true,
    };
  }

  // Approaching: <= 72 hours (3 days)
  if (diffHours <= 72) {
    return {
      status: 'approaching',
      label: 'ใกล้ถึงกำหนดส่ง',
      badgeClass: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/60',
      borderClass: 'border-amber-300 dark:border-amber-800/60',
      bgClass: 'bg-amber-50 dark:bg-amber-950/40',
      diffHours,
      diffDays,
      timeRemainingText,
      isClose: true,
    };
  }

  // Normal: > 3 days
  return {
    status: 'normal',
    label: 'เปิดรับตามปกติ',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800/60',
    borderClass: 'border-emerald-200 dark:border-emerald-800/60',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/40',
    diffHours,
    diffDays,
    timeRemainingText,
    isClose: false,
  };
}

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export function formatThaiDateTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    const day = d.getDate();
    const month = THAI_MONTHS[d.getMonth()];
    const year = d.getFullYear() + 543;
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');

    return `${day} ${month} ${year} เวลา ${hours}:${minutes} น.`;
  } catch {
    return isoString;
  }
}

export function formatThaiDateOnly(isoString: string): string {
  try {
    const d = new Date(isoString);
    const day = d.getDate();
    const month = THAI_MONTHS[d.getMonth()];
    const year = d.getFullYear() + 543;
    return `${day} ${month} ${year}`;
  } catch {
    return isoString;
  }
}

/**
 * Generate a clean HTML email template for deadline reminders sent via Gmail
 */
export function generateDeadlineReminderEmailHtml({
  parentName,
  studentName,
  formTitle,
  formCode,
  deadlineText,
  schoolName,
  timeRemainingText,
  teacherName,
  teacherPhone,
}: {
  parentName: string;
  studentName: string;
  formTitle: string;
  formCode: string;
  deadlineText: string;
  schoolName: string;
  timeRemainingText: string;
  teacherName: string;
  teacherPhone: string;
}): string {
  return `
    <div style="font-family: 'IBM Plex Sans Thai', 'Anuphan', 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">
      <div style="background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%); color: #ffffff; padding: 24px; border-radius: 8px 8px 0 0; text-align: center;">
        <h2 style="margin: 0 0 6px 0; font-size: 20px; font-weight: 600;">${schoolName}</h2>
        <p style="margin: 0; font-size: 14px; opacity: 0.9;">ระบบส่งใบตอบรับออนไลน์และแจ้งเตือนผู้ปกครอง</p>
      </div>

      <div style="background-color: #ffffff; padding: 24px; border-radius: 0 0 8px 8px; border: 1px solid #e2e8f0; border-top: none;">
        <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 14px 16px; margin-bottom: 20px; border-radius: 4px;">
          <strong style="color: #991b1b; display: block; font-size: 15px; margin-bottom: 4px;">⚠️ แจ้งเตือน: ใกล้ถึงกำหนดส่งใบตอบรับ (${timeRemainingText})</strong>
          <span style="color: #7f1d1d; font-size: 13px;">กรุณาดำเนินการกรอกข้อมูลและลงลายมือชื่อออนไลน์ก่อนเวลาที่กำหนด</span>
        </div>

        <p style="color: #1e293b; font-size: 15px; line-height: 1.6;">
          เรียน <strong>คุณ${parentName}</strong> (ผู้ปกครองของ <strong>${studentName}</strong>)
        </p>

        <p style="color: #334155; font-size: 14px; line-height: 1.6;">
          ทางโรงเรียนขอเรียนแจ้งเตือนว่า ขณะนี้ใกล้ถึงกำหนดเวลาปิดรับ <strong>${formTitle}</strong> (รหัส: ${formCode})
        </p>

        <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr>
              <td style="color: #64748b; padding: 6px 0; width: 35%;">เอกสาร:</td>
              <td style="color: #0f172a; font-weight: 600; padding: 6px 0;">${formTitle}</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 6px 0;">นักเรียน:</td>
              <td style="color: #0f172a; font-weight: 600; padding: 6px 0;">${studentName}</td>
            </tr>
            <tr>
              <td style="color: #ef4444; font-weight: 600; padding: 6px 0;">กำหนดส่งภายใน:</td>
              <td style="color: #dc2626; font-weight: 700; padding: 6px 0;">${deadlineText}</td>
            </tr>
          </table>
        </div>

        <p style="color: #475569; font-size: 13px; line-height: 1.6;">
          หากมีข้อสงสัยหรือต้องการสอบถามข้อมูลเพิ่มเติม สามารถติดต่อคุณครูผู้รับผิดชอบโครงการ: <strong>${teacherName}</strong> โทร. <strong>${teacherPhone}</strong>
        </p>

        <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; text-align: center; color: #94a3b8; font-size: 12px;">
          ข้อความนี้ถูกส่งโดยระบบอัตโนมัติจาก ${schoolName} ผ่าน Google Workspace (Gmail)
        </div>
      </div>
    </div>
  `;
}

/**
 * Generate Confirmation receipt HTML when parent completes signing
 */
export function generateSubmissionReceiptEmailHtml({
  parentName,
  studentName,
  studentClass,
  studentNumber,
  formTitle,
  formCode,
  decisionText,
  confirmationCode,
  signedAtText,
  schoolName,
}: {
  parentName: string;
  studentName: string;
  studentClass: string;
  studentNumber: string;
  formTitle: string;
  formCode: string;
  decisionText: string;
  confirmationCode: string;
  signedAtText: string;
  schoolName: string;
}): string {
  return `
    <div style="font-family: 'IBM Plex Sans Thai', 'Anuphan', 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">
      <div style="background: linear-gradient(135deg, #059669 0%, #047857 100%); color: #ffffff; padding: 24px; border-radius: 8px 8px 0 0; text-align: center;">
        <h2 style="margin: 0 0 6px 0; font-size: 20px; font-weight: 600;">หลักฐานการส่งใบตอบรับออนไลน์</h2>
        <p style="margin: 0; font-size: 14px; opacity: 0.9;">${schoolName}</p>
      </div>

      <div style="background-color: #ffffff; padding: 24px; border-radius: 0 0 8px 8px; border: 1px solid #e2e8f0; border-top: none;">
        <div style="text-align: center; margin-bottom: 20px;">
          <span style="display: inline-block; background-color: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; font-size: 13px; font-weight: 600; padding: 6px 14px; border-radius: 9999px;">
            รหัสยืนยัน: ${confirmationCode}
          </span>
        </div>

        <p style="color: #1e293b; font-size: 15px; line-height: 1.6;">
          เรียน <strong>คุณ${parentName}</strong>
        </p>

        <p style="color: #334155; font-size: 14px; line-height: 1.6;">
          ทางโรงเรียนได้รับใบตอบรับของ <strong>${studentName}</strong> (ชั้น ${studentClass} เลขที่ ${studentNumber}) สำหรับ <strong>${formTitle}</strong> เรียบร้อยแล้ว
        </p>

        <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr>
              <td style="color: #475569; padding: 6px 0; width: 35%;">ผลการตอบรับ:</td>
              <td style="color: #047857; font-weight: 700; padding: 6px 0;">${decisionText}</td>
            </tr>
            <tr>
              <td style="color: #475569; padding: 6px 0;">ลงชื่อโดย:</td>
              <td style="color: #0f172a; font-weight: 600; padding: 6px 0;">${parentName} (ลงลายมือชื่อดิจิทัล)</td>
            </tr>
            <tr>
              <td style="color: #475569; padding: 6px 0;">เวลาที่บันทึก:</td>
              <td style="color: #0f172a; padding: 6px 0;">${signedAtText}</td>
            </tr>
          </table>
        </div>

        <p style="color: #64748b; font-size: 13px; line-height: 1.6;">
          ท่านสามารถเก็บอีเมลฉบับนี้ไว้เป็นหลักฐานการส่งแบบตอบรับออนไลน์
        </p>

        <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; text-align: center; color: #94a3b8; font-size: 12px;">
          ${schoolName} • ส่งผ่านระบบ Google Workspace
        </div>
      </div>
    </div>
  `;
}
