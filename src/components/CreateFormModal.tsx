import React, { useState } from 'react';
import { X, Plus, Calendar, Clock, FileText, MapPin, User, AlertCircle } from 'lucide-react';
import { ConsentForm } from '../types';

interface CreateFormModalProps {
  onClose: () => void;
  onAddForm: (newForm: ConsentForm) => void;
}

export const CreateFormModal: React.FC<CreateFormModalProps> = ({
  onClose,
  onAddForm,
}) => {
  const [title, setTitle] = useState('');
  const [code, setCode] = useState(`CDS-ACT-2569-${Math.floor(10 + Math.random() * 90)}`);
  const [schoolName] = useState('โรงเรียนจิตรลดา');
  const [academicYear] = useState('2569');
  const [targetClass, setTargetClass] = useState('ชั้นประถมศึกษาปีที่ 4 - 6');
  const [description, setDescription] = useState('');
  const [activityDate, setActivityDate] = useState('2026-09-25T08:30');
  const [location, setLocation] = useState('');
  const [deadline, setDeadline] = useState('2026-09-12T16:30'); // default approaching deadline
  const [totalExpectedStudents, setTotalExpectedStudents] = useState(35);
  const [teacherName, setTeacherName] = useState('ครูประจำชั้น');
  const [teacherPhone, setTeacherPhone] = useState('081-999-8888');
  const [teacherEmail, setTeacherEmail] = useState('teacher@cds.ac.th');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim()) {
      setErrorMsg('กรุณาระบุหัวข้อแบบตอบรับ');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('กรุณาระบุรายละเอียดกิจกรรม/วัตถุประสงค์');
      return;
    }
    if (!deadline) {
      setErrorMsg('กรุณาระบุวันและเวลากำหนดส่ง');
      return;
    }

    const newForm: ConsentForm = {
      id: `form-${Date.now()}`,
      code,
      title,
      schoolName,
      academicYear,
      targetClass,
      description,
      detailedPoints: [
        'มีครูผู้ดูแลและเจ้าหน้าที่รักษาความปลอดภัยตลอดระยะเวลากิจกรรม',
        'มีประกันอุบัติเหตุนักเรียนครอบคลุมตามมาตรฐาน',
        'กรุณาตรวจสอบวันและเวลาให้ครบถ้วนก่อนลงชื่อ',
      ],
      activityDate: new Date(activityDate).toISOString(),
      location: location || 'ภายในบริเวณโรงเรียน',
      fee: 0,
      deadline: new Date(deadline).toISOString(),
      createdAt: new Date().toISOString(),
      teacherContact: {
        name: teacherName,
        position: 'ครูผู้ประสานงานกิจกรรม',
        phone: teacherPhone,
        email: teacherEmail,
      },
      totalExpectedStudents: Number(totalExpectedStudents) || 30,
      status: 'active',
    };

    onAddForm(newForm);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-7 shadow-2xl border border-slate-100 relative my-auto max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center shrink-0">
            <Plus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              สร้างแบบตอบรับ / ใบขอความยินยอมใหม่
            </h2>
            <p className="text-xs text-slate-500">
              กำหนดวันจัดกิจกรรมและกำหนดเวลาส่ง พร้อมระบบแจ้งเตือนอัตโนมัติ
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ชื่อแบบตอบรับ / หัวข้อกิจกรรม <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              id="new-form-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น ใบตอบรับกิจกรรมทัศนศึกษาท้องฟ้าจำลอง"
              required
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                รหัสแบบฟอร์ม
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                กลุ่มเป้าหมาย / ระดับชั้น
              </label>
              <input
                type="text"
                value={targetClass}
                onChange={(e) => setTargetClass(e.target.value)}
                placeholder="เช่น ป.4/1 - ป.4/3"
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              รายละเอียดกิจกรรม / ข้อมูลสำคัญ <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="ระบุวัตถุประสงค์ กำหนดการ และข้อตกลงในการเข้าร่วม..."
              required
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                วันและเวลาจัดกิจกรรม
              </label>
              <input
                type="datetime-local"
                value={activityDate}
                onChange={(e) => setActivityDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200">
              <label className="block text-xs font-bold text-amber-900 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-700" />
                วันและเวลากำหนดส่ง (Deadline) <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
                className="w-full px-3 py-1.5 text-sm bg-white border border-amber-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-amber-800 block mt-1">
                ระบบจะเริ่มแสดงเตือนเมื่อใกล้ถึงเวลา 72 ชั่วโมงก่อนกำหนด
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-rose-600" />
                สถานที่จัดกิจกรรม
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="เช่น หอประชุมใหญ่"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                จำนวนนักเรียนเป้าหมาย (คน)
              </label>
              <input
                type="number"
                value={totalExpectedStudents}
                onChange={(e) => setTotalExpectedStudents(Number(e.target.value))}
                min={1}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">
              {errorMsg}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              id="btn-publish-new-form"
              className="w-full py-3 px-4 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-medium text-sm flex items-center justify-center gap-2 transition shadow-md shadow-blue-900/10 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เผยแพร่แบบตอบรับออนไลน์ทันที</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
