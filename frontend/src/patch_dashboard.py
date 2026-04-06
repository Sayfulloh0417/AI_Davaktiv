#!/usr/bin/env python3
"""
Dashboard.jsx dagi LiveCameraView funksiyasini
WebSocket versiyasi bilan almashtiradi.
"""
import re

FILE = "/home/uzb/schoolguard/frontend/src/pages/Dashboard.jsx"

OLD = '''function LiveCameraView({ onClose }) {
  const videoRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState('');
  const streamRef = useRef(null);

  const startCamera = async () => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: true,
        audio: false 
      });
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
          setIsActive(true);
          setError('');
        } catch (playError) {
          console.error('Play xatosi:', playError);
          setError('Videoni ishga tushirishda xatolik');
        }
      }
    } catch (err) {
      console.error('Kamera xatosi:', err);
      setError('Kamerani ochish mumkin emas. Ruxsatlarni tekshiring.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
  };

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-800">📹 Jonli Kamera</h2>
        <button
          onClick={() => {
            stopCamera();
            onClose();
          }}
          className="text-gray-400 hover:text-gray-600 text-2xl"
        >
          ✕
        </button>
      </div>

      <div className="relative bg-black rounded-xl overflow-hidden" style={{ aspectRatio: '16/9' }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
        
        {!isActive && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
            <div className="text-center text-gray-400">
              <span className="text-5xl mb-3 block">📷</span>
              <p className="text-base">Kamera ishga tushirilmoqda...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-90">
            <div className="text-center text-red-400 p-4">
              <span className="text-5xl mb-3 block">⚠️</span>
              <p className="text-base">{error}</p>
              <button
                onClick={startCamera}
                className="mt-3 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg text-base"
              >
                Qayta urinish
              </button>
            </div>
          </div>
        )}

        {isActive && (
          <div className="absolute top-3 left-3 bg-green-500 text-white text-sm px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
            JONLI
          </div>
        )}
      </div>

      <div className="flex gap-3 mt-4">
        {!isActive ? (
          <button
            onClick={startCamera}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl text-base font-medium flex items-center justify-center gap-2"
          >
            ▶ Qayta ulash
          </button>
        ) : (
          <button
            onClick={stopCamera}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl text-base font-medium flex items-center justify-center gap-2"
          >
            ⏹ To\'xtatish
          </button>
        )}
        <button
          onClick={() => {
            if (videoRef.current && isActive) {
              const canvas = document.createElement('canvas');
              canvas.width = videoRef.current.videoWidth;
              canvas.height = videoRef.current.videoHeight;
              canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
              const link = document.createElement('a');
              link.download = 'screenshot.png';
              link.href = canvas.toDataURL('image/png');
              link.click();
            }
          }}
          className="bg-gray-100 hover:bg-gray-200 text-gray-600 p-3 rounded-xl"
          title="Suratga olish"
        >
          <span className="text-2xl">📸</span>
        </button>
      </div>

      <div className="mt-3 text-sm text-gray-400 text-center">
        <p>Kameradan foydalanish uchun ruxsat bering</p>
      </div>
    </div>
  );
}'''

NEW = '''function LiveCameraView({ onClose, cameraId = 'webcam_0' }) {
  const imgRef  = useRef(null);
  const wsRef   = useRef(null);
  const [status, setStatus]   = useState('connecting'); // connecting | live | error
  const [faces,  setFaces]    = useState([]);

  useEffect(() => {
    let active = true;

    const connect = () => {
      const ws = new WebSocket(`ws://localhost:8000/api/camera/stream/${cameraId}`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (active) setStatus('connecting');
      };

      ws.onmessage = (event) => {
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
      };

      ws.onerror = () => { if (active) setStatus('error'); };
      ws.onclose = () => { if (active) setStatus('error'); };
    };

    connect();

    return () => {
      active = false;
      if (wsRef.current) wsRef.current.close();
    };
  }, [cameraId]);

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-800">📹 Jonli Kamera</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">✕</button>
      </div>

      {/* Video oqimi */}
      <div className="relative bg-black rounded-xl overflow-hidden" style={{ aspectRatio: '16/9' }}>
        <img
          ref={imgRef}
          alt="Kamera oqimi"
          className="w-full h-full object-cover"
          style={{ display: status === 'live' ? 'block' : 'none' }}
        />

        {/* Yuz to'rtburchaklari */}
        {status === 'live' && faces.map((f, i) => (
          <div key={i} style={{
            position: 'absolute',
            left:   `${(f.x1 / 1280) * 100}%`,
            top:    `${(f.y1 / 720)  * 100}%`,
            width:  `${((f.x2 - f.x1) / 1280) * 100}%`,
            height: `${((f.y2 - f.y1) / 720)  * 100}%`,
            border: `2px solid ${f.is_known ? '#22c55e' : '#ef4444'}`,
            borderRadius: '4px',
          }}>
            <span style={{
              position: 'absolute', top: '-22px', left: '0',
              background: f.is_known ? '#22c55e' : '#ef4444',
              color: '#fff', fontSize: '11px', padding: '1px 6px',
              borderRadius: '4px', whiteSpace: 'nowrap'
            }}>
              {f.label} {f.is_known ? `(${(f.confidence * 100).toFixed(0)}%)` : ''}
            </span>
          </div>
        ))}

        {status !== 'live' && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
            <div className="text-center text-gray-400">
              <span className="text-5xl mb-3 block">📷</span>
              <p className="text-base">
                {status === 'connecting' ? 'Kamera ishga tushirilmoqda...' : 'Kameraga ulanib bo\'lmadi'}
              </p>
              {status === 'error' && (
                <button
                  onClick={() => { setStatus('connecting'); if (wsRef.current) wsRef.current.close(); }}
                  className="mt-3 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg text-base"
                >
                  Qayta urinish
                </button>
              )}
            </div>
          </div>
        )}

        {status === 'live' && (
          <div className="absolute top-3 left-3 bg-green-500 text-white text-sm px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
            JONLI
          </div>
        )}
      </div>

      {/* Tugmalar */}
      <div className="flex gap-3 mt-4">
        <button
          onClick={onClose}
          className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl text-base font-medium flex items-center justify-center gap-2"
        >
          ⏹ To\'xtatish
        </button>
        <button
          onClick={() => {
            if (imgRef.current && status === 'live') {
              const link = document.createElement('a');
              link.download = 'screenshot.png';
              link.href = imgRef.current.src;
              link.click();
            }
          }}
          className="bg-gray-100 hover:bg-gray-200 text-gray-600 p-3 rounded-xl"
          title="Suratga olish"
        >
          <span className="text-2xl">📸</span>
        </button>
      </div>

      <div className="mt-3 text-sm text-gray-400 text-center">
        <p>Kameradan foydalanish uchun ruxsat bering</p>
      </div>
    </div>
  );
}'''

with open(FILE, 'r', encoding='utf-8') as f:
    content = f.read()

if OLD.strip() in content:
    content = content.replace(OLD.strip(), NEW.strip(), 1)
    with open(FILE, 'w', encoding='utf-8') as f:
        f.write(content)
    print("✅ LiveCameraView muvaffaqiyatli yangilandi!")
else:
    print("❌ Eski kod topilmadi — qo'lda almashtirish kerak")
    # Qaysi qismdan topilishini tekshiramiz
    if "getUserMedia" in content:
        print("   getUserMedia hali bor")
    if "LiveCameraView" in content:
        print("   LiveCameraView funksiyasi bor")
