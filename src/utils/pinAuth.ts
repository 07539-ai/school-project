export type AdminAccessRole = 'admin' | 'teacher';

export const DEFAULT_ADMIN_PIN = '123456';
export const DEFAULT_TEACHER_PIN = '000000';

const ADMIN_PIN_STORAGE_KEY = 'cds_admin_pin_v1';
const TEACHER_PIN_STORAGE_KEY = 'cds_teacher_pin_v1';

export function isValidSixDigitPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

export function getPinConfig(): { adminPin: string; teacherPin: string } {
  try {
    const savedAdmin = localStorage.getItem(ADMIN_PIN_STORAGE_KEY);
    const savedTeacher = localStorage.getItem(TEACHER_PIN_STORAGE_KEY);

    const adminPin = savedAdmin && isValidSixDigitPin(savedAdmin) ? savedAdmin : DEFAULT_ADMIN_PIN;
    const teacherPin =
      savedTeacher && isValidSixDigitPin(savedTeacher) ? savedTeacher : DEFAULT_TEACHER_PIN;

    if (adminPin === teacherPin) {
      return { adminPin: DEFAULT_ADMIN_PIN, teacherPin: DEFAULT_TEACHER_PIN };
    }

    return { adminPin, teacherPin };
  } catch {
    return { adminPin: DEFAULT_ADMIN_PIN, teacherPin: DEFAULT_TEACHER_PIN };
  }
}

export function verifyPin(pin: string): AdminAccessRole | null {
  if (!isValidSixDigitPin(pin)) return null;
  const { adminPin, teacherPin } = getPinConfig();

  if (pin === adminPin) return 'admin';
  if (pin === teacherPin) return 'teacher';
  return null;
}

export function updatePinConfig({
  currentAdminPin,
  newAdminPin,
  newTeacherPin,
}: {
  currentAdminPin: string;
  newAdminPin: string;
  newTeacherPin: string;
}): { ok: boolean; error?: string } {
  const { adminPin } = getPinConfig();

  if (currentAdminPin !== adminPin) {
    return { ok: false, error: 'รหัสผ่านแอดมินปัจจุบันไม่ถูกต้อง' };
  }

  if (!isValidSixDigitPin(newAdminPin) || !isValidSixDigitPin(newTeacherPin)) {
    return { ok: false, error: 'รหัสผ่านต้องเป็นตัวเลข 6 หลักเท่านั้น (0-9)' };
  }

  if (newAdminPin === newTeacherPin) {
    return { ok: false, error: 'รหัสผ่านของแอดมินและครูต้องแตกต่างกัน ห้ามใช้รหัสซ้ำกัน' };
  }

  localStorage.setItem(ADMIN_PIN_STORAGE_KEY, newAdminPin);
  localStorage.setItem(TEACHER_PIN_STORAGE_KEY, newTeacherPin);
  return { ok: true };
}
