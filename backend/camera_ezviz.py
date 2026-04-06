import cv2

url = "rtsp://admin:MCJXVV@192.168.0.102:554/h264/ch1/main/av_stream"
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
