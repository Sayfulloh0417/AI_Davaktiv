import cv2

from core.config import settings
url = settings.ezviz_rtsp_url
cap = cv2.VideoCapture(url)

print("Kamera ochilmoqda... (chiqish uchun 'q' bosing)")

while True:
    ret, frame = cap.read()
    if not ret:
        print("Frame o'qilmadi")
        break
    
    # Kichraytirамiz (2560x1440 juda katta)
    frame = cv2.resize(frame, (1280, 720))
    cv2.imshow("Ezviz Kamera", frame)
    
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()
