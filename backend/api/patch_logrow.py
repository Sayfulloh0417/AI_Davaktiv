#!/usr/bin/env python3
"""
Dashboard.jsx ga 2 ta o'zgartirish:
1. LiveCameraView — WebSocket dan face_img ni sessionStorage ga saqlaydi
2. LogRow — sessionStorage dan yuz rasmini ko'rsatadi, bosganda modal ochadi
"""

FILE = "/home/uzb/schoolguard/frontend/src/pages/Dashboard.jsx"

with open(FILE, 'r', encoding='utf-8') as f:
    content = f.read()

# ── 1. LogRow funksiyasini yangilaymiz ──────────────────────────────────────
OLD_LOGROW = '''function LogRow({ log }) {
  return (
    <div className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 transition-colors">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
        log.direction === 'entry' ? 'bg-green-100' : 'bg-red-100'
      }`}>
        <span className="text-sm">{log.direction === 'entry' ? '⬆️' : '⬇️'}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-800 text-xs truncate">
          {log.student_name || `O'quvchi #${log.student_id}`}
        </p>
        <p className="text-[10px] text-gray-400">{log.camera_id || 'Kamera'}</p>
      </div>
      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium flex-shrink-0 ${
        log.status === 'on_time' ? 'bg-green-100 text-green-700' :
        log.status === 'late'    ? 'bg-amber-100 text-amber-700' :
                                   'bg-red-100 text-red-700'
      }`}>
        {log.status === 'on_time' ? "Vaqtida" :
         log.status === 'late'    ? 'Kech' : 'Erta'}
      </span>
      <span className="text-[10px] font-mono text-gray-400 flex-shrink-0">
        {new Date(log.timestamp).toLocaleTimeString('uz-UZ', {
          hour: '2-digit', minute: '2-digit'
        })}
      </span>
    </div>
  );
}'''

NEW_LOGROW = '''function LogRow({ log }) {
  const [showImg, setShowImg] = React.useState(false);
  const faceImg = sessionStorage.getItem(`face_${log.student_id}`);

  return (
    <>
      <div
        className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
        onClick={() => faceImg && setShowImg(true)}
      >
        {/* Yuz rasmi yoki emoji */}
        <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-gray-200 bg-gray-100 flex items-center justify-center">
          {faceImg ? (
            <img src={`data:image/jpeg;base64,${faceImg}`} alt="yuz" className="w-full h-full object-cover" />
          ) : (
            <span className="text-sm">{log.direction === 'entry' ? '⬆️' : '⬇️'}</span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-800 text-xs truncate">
            {log.student_name || `O'quvchi #${log.student_id}`}
          </p>
          <p className="text-[10px] text-gray-400">{log.camera_id || 'Kamera'}</p>
        </div>

        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium flex-shrink-0 ${
          log.status === 'on_time' ? 'bg-green-100 text-green-700' :
          log.status === 'late'    ? 'bg-amber-100 text-amber-700' :
                                     'bg-red-100 text-red-700'
        }`}>
          {log.status === 'on_time' ? "Vaqtida" :
           log.status === 'late'    ? 'Kech' : 'Erta'}
        </span>

        <span className="text-[10px] font-mono text-gray-400 flex-shrink-0">
          {new Date(log.timestamp).toLocaleTimeString('uz-UZ', {
            hour: '2-digit', minute: '2-digit'
          })}
        </span>
      </div>

      {/* Yuz rasmi modali */}
      {showImg && faceImg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.7)' }}
          onClick={() => setShowImg(false)}
        >
          <div className="bg-white rounded-2xl p-4 shadow-2xl text-center max-w-xs w-full mx-4">
            <img
              src={`data:image/jpeg;base64,${faceImg}`}
              alt="yuz"
              className="w-48 h-48 object-cover rounded-xl mx-auto mb-3 border-2 border-gray-200"
            />
            <p className="font-bold text-gray-800 text-base">
              {log.student_name || `O'quvchi #${log.student_id}`}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {log.direction === 'entry' ? '⬆️ Kirdi' : '⬇️ Chiqdi'} — {new Date(log.timestamp).toLocaleTimeString('uz-UZ')}
            </p>
            <button
              onClick={() => setShowImg(false)}
              className="mt-3 bg-gray-100 hover:bg-gray-200 text-gray-600 px-6 py-2 rounded-xl text-sm"
            >
              Yopish
            </button>
          </div>
        </div>
      )}
    </>
  );
}'''

# ── 2. LiveCameraView da face_img ni sessionStorage ga saqlaymiz ─────────────
OLD_ONMESSAGE = '''      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.frame && imgRef.current) {
            imgRef.current.src = `data:image/jpeg;base64,${msg.frame}`;
            setStatus('live');
          }
          if (msg.faces) setFaces(msg.faces);
          if (msg.error)  setStatus('error');
        } catch (e) {}
      };'''

NEW_ONMESSAGE = '''      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.frame && imgRef.current) {
            imgRef.current.src = `data:image/jpeg;base64,${msg.frame}`;
            setStatus('live');
          }
          if (msg.faces) {
            setFaces(msg.faces);
            // Tanilgan o'quvchilarning yuz rasmini sessionStorage ga saqlaymiz
            msg.faces.forEach(f => {
              if (f.is_known && f.student_id && f.face_img) {
                sessionStorage.setItem(`face_${f.student_id}`, f.face_img);
              }
            });
          }
          if (msg.error) setStatus('error');
        } catch (e) {}
      };'''

# O'zgartirishlarni amalga oshiramiz
changed = 0

if OLD_LOGROW in content:
    content = content.replace(OLD_LOGROW, NEW_LOGROW, 1)
    changed += 1
    print("✅ LogRow yangilandi")
else:
    print("❌ LogRow topilmadi")

if OLD_ONMESSAGE in content:
    content = content.replace(OLD_ONMESSAGE, NEW_ONMESSAGE, 1)
    changed += 1
    print("✅ onmessage yangilandi")
else:
    print("❌ onmessage topilmadi")

if changed > 0:
    with open(FILE, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"\n✅ Jami {changed} ta o'zgartirish saqlandi!")
else:
    print("\n❌ Hech narsa o'zgarmadi")
