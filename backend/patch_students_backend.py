#!/usr/bin/env python3
"""
students.py dagi upload_photo funksiyasiga
embedding avtomatik yaratish qo'shadi.
"""

FILE = "/home/uzb/schoolguard/backend/api/students.py"

with open(FILE, 'r', encoding='utf-8') as f:
    content = f.read()

# Upload photo funksiyasining return qismini topamiz va embedding qo'shamiz
OLD_RETURN = '''    # Bazada fayl yo\'lini yangilash
    student.photo_path = filepath
    student.face_updated_at = datetime.utcnow()
    student.face_update_required = False
    db.commit()
    return {"message": "Fotosurat muvaffaqiyatli yuklandi.", "path": filepath}'''

NEW_RETURN = '''    # Bazada fayl yo\'lini yangilash
    student.photo_path = filepath
    student.face_updated_at = datetime.utcnow()
    student.face_update_required = False
    db.commit()

    # Embedding avtomatik yaratamiz (orqa fonda)
    import subprocess, sys
    try:
        script = "/home/uzb/schoolguard/backend/generate_embedding.py"
        subprocess.Popen([
            sys.executable, script,
            str(student_id),
            filepath,
            student.full_name,
            student.class_name or "N/A"
        ])
    except Exception as e:
        pass  # Embedding xatosi stream ni to\'xtatmasin

    return {"message": "Fotosurat muvaffaqiyatli yuklandi va embedding yaratilmoqda.", "path": filepath}'''

if OLD_RETURN in content:
    content = content.replace(OLD_RETURN, NEW_RETURN, 1)
    with open(FILE, 'w', encoding='utf-8') as f:
        f.write(content)
    print("✅ students.py yangilandi — embedding avtomatik yaratiladi!")
else:
    print("❌ Kerakli qism topilmadi — qo'lda o'zgartirish kerak")
    # Qayerda ekanini ko'rsatamiz
    idx = content.find("face_update_required = False")
    if idx > -1:
        print(f"   'face_update_required = False' {content[:idx].count(chr(10))+1}-qatorda")
