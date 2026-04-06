import cv2
import time

MODEL_PATH = "ai_models/face_detection_yunet_2023mar_int8.onnx"
INPUT_SIZE = (320, 320)

# Yuzlarni ko‘proq topishi uchun threshold pastroq
SCORE_THRESHOLD = 0.55
NMS_THRESHOLD = 0.3
TOP_K = 5000


def main():
    detector = cv2.FaceDetectorYN_create(
        MODEL_PATH,
        "",
        INPUT_SIZE,
        score_threshold=SCORE_THRESHOLD,
        nms_threshold=NMS_THRESHOLD,
        top_k=TOP_K
    )

    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("❌ Kamera ochilmadi. VideoCapture(1) ni sinab ko‘ring.")
        return

    # Ixtiyoriy: sifatni yaxshilash (ko‘proq yuz topadi)
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)

    prev_time = time.time()

    while True:
        ret, frame = cap.read()
        if not ret:
            print("❌ Frame olinmadi.")
            break

        h, w = frame.shape[:2]
        detector.setInputSize((w, h))  # har frame o‘lchamiga moslash

        _, faces = detector.detect(frame)

        # FPS
        now = time.time()
        fps = 1.0 / (now - prev_time) if now != prev_time else 0.0
        prev_time = now

        face_count = 0

        if faces is not None:
            face_count = len(faces)

            for f in faces:
                x, y, bw, bh = map(int, f[:4])
                score = float(f[-1])

                # Juda kichik yuzlarni chizmaslik (shovqin kamayadi)
                if bw < 40 or bh < 40:
                    continue

                cv2.rectangle(frame, (x, y), (x + bw, y + bh), (0, 255, 0), 2)
                cv2.putText(
                    frame,
                    f"{score:.2f}",
                    (x, y - 8),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    (0, 255, 0),
                    2
                )

        # Info
        cv2.putText(frame, f"FPS: {fps:.1f}", (10, 30),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)
        cv2.putText(frame, f"Faces: {face_count}", (10, 65),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)

        cv2.imshow("YuNet Face Detection - ALL FACES (press q)", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()