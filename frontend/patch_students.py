#!/usr/bin/env python3
"""
Students.jsx ga foto yuklash qo'shadi:
1. Forma ichida foto yuklash maydoni
2. O'quvchi saqlangandan keyin foto yuklanadi
3. Foto yuklanganidan keyin embedding avtomatik yaratiladi
"""

FILE = "/home/uzb/schoolguard/frontend/src/pages/Students.jsx"

with open(FILE, 'r', encoding='utf-8') as f:
    content = f.read()

# ── 1. State ga photoFile qo'shamiz ─────────────────────────────────────────
OLD_STATE = '''  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');'''

NEW_STATE = '''  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(student?.photo_url || null);'''

# ── 2. handleSave ga foto yuklash qo'shamiz ──────────────────────────────────
OLD_SAVE = '''  const handleSave = async () => {
    if (!form.full_name || !form.school_id) {
      setError("Ism va maktab majburiy maydonlar.");
      return;
    }
    setLoading(true);
    try {
      if (isEdit) {
        await studentsAPI.update(student.id, form);
      } else {
        await studentsAPI.create({ ...form, school_id: parseInt(form.school_id) });
      }
      onSave();
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Xato yuz berdi.');
    } finally {
      setLoading(false);
    }
  };'''

NEW_SAVE = '''  const handleSave = async () => {
    if (!form.full_name || !form.school_id) {
      setError("Ism va maktab majburiy maydonlar.");
      return;
    }
    setLoading(true);
    try {
      let savedStudent;
      if (isEdit) {
        await studentsAPI.update(student.id, form);
        savedStudent = { id: student.id };
      } else {
        const res = await studentsAPI.create({ ...form, school_id: parseInt(form.school_id) });
        savedStudent = res.data;
      }

      // Foto yuklash
      if (photoFile && savedStudent?.id) {
        try {
          await studentsAPI.uploadPhoto(savedStudent.id, photoFile);
        } catch (photoErr) {
          console.error('Foto yuklashda xato:', photoErr);
        }
      }

      onSave();
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Xato yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  };'''

# ── 3. Forma ichiga foto yuklash UI qo'shamiz ────────────────────────────────
OLD_FORM_START = '''        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          {/* Asosiy ma\'lumotlar */}'''

NEW_FORM_START = '''        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          {/* Foto yuklash */}
          <div className="flex flex-col items-center gap-2">
            <label htmlFor="photo-upload" className="cursor-pointer">
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-dashed border-blue-300 bg-blue-50 flex items-center justify-center hover:bg-blue-100 transition-colors">
                {photoPreview ? (
                  <img src={photoPreview} alt="preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center">
                    <span className="text-3xl block">📷</span>
                    <span className="text-[10px] text-blue-400">Foto yuklash</span>
                  </div>
                )}
              </div>
            </label>
            <input
              id="photo-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoChange}
            />
            {photoPreview && (
              <button
                onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}
                className="text-xs text-red-400 hover:text-red-600"
              >
                Rasmni o\'chirish
              </button>
            )}
          </div>

          {/* Asosiy ma\'lumotlar */}'''

# O'zgartirishlarni amalga oshiramiz
changed = 0

if OLD_STATE in content:
    content = content.replace(OLD_STATE, NEW_STATE, 1)
    changed += 1
    print("✅ State yangilandi")
else:
    print("❌ State topilmadi")

if OLD_SAVE in content:
    content = content.replace(OLD_SAVE, NEW_SAVE, 1)
    changed += 1
    print("✅ handleSave yangilandi")
else:
    print("❌ handleSave topilmadi")

if OLD_FORM_START in content:
    content = content.replace(OLD_FORM_START, NEW_FORM_START, 1)
    changed += 1
    print("✅ Foto yuklash UI qo'shildi")
else:
    print("❌ Forma boshi topilmadi")

if changed > 0:
    with open(FILE, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"\n✅ Jami {changed} ta o'zgartirish saqlandi!")
else:
    print("\n❌ Hech narsa o'zgarmadi")
