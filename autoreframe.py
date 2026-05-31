import cv2
import argparse
import sys

def get_best_crop_x(video_path):
    # Load video
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        return None

    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    if width == 0 or height == 0:
        return None

    target_width = int(height * 9 / 16)
    default_crop_x = int((width - target_width) / 2)

    # Load Haar cascade face detector
    # Cascade classifiers are pre-compiled and included in opencv-libs
    cascade_paths = [
        "/usr/share/opencv4/haarcascades/haarcascade_frontalface_default.xml",
        "/usr/share/opencv/haarcascades/haarcascade_frontalface_default.xml",
        cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    ]
    
    face_cascade = None
    for path in cascade_paths:
        try:
            face_cascade = cv2.CascadeClassifier(path)
            if not face_cascade.empty():
                break
        except:
            continue

    if face_cascade is None or face_cascade.empty():
        # Fallback to center if cascade not found
        return default_crop_x

    # Sample frames to find faces
    face_x_coords = []
    frame_step = max(1, int(total_frames / 30)) # Sample ~30 frames across the video for speed
    
    frame_idx = 0
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break

        if frame_idx % frame_step == 0:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(100, 100))
            for (x, y, w, h) in faces:
                face_center_x = x + int(w / 2)
                face_x_coords.append(face_center_x)

        frame_idx += 1

    cap.release()

    if not face_x_coords:
        # If no face is detected, return center crop
        return default_crop_x

    # Calculate median face center to filter out outliers/false detections
    face_x_coords.sort()
    optimal_center_x = face_x_coords[len(face_x_coords) // 2]

    # Calculate crop x coordinate
    crop_x = int(optimal_center_x - (target_width / 2))
    
    # Clamp bounds so we don't go outside the video frame
    crop_x = max(0, min(width - target_width, crop_x))
    return crop_x

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="Path to input video file")
    args = parser.parse_args()

    try:
        crop_x = get_best_crop_x(args.input)
        if crop_x is not None:
            print(crop_x)
            sys.exit(0)
        else:
            print("-1")
            sys.exit(1)
    except Exception as e:
        print(f"Error: {str(e)}", file=sys.stderr)
        sys.exit(1)
