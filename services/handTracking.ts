
// We declare global types because MediaPipe is loaded via script tags in index.html
declare global {
  interface Window {
    Hands: any;
    Camera: any;
  }
}

export class HandTrackingService {
  private hands: any;
  private camera: any;
  private onUpdate: (tension: number, x: number, y: number) => void;
  private onStatusChange: (connected: boolean) => void;

  constructor(
    onUpdate: (tension: number, x: number, y: number) => void,
    onStatusChange: (connected: boolean) => void
  ) {
    this.onUpdate = onUpdate;
    this.onStatusChange = onStatusChange;
  }

  async start(videoElement: HTMLVideoElement) {
    if (!window.Hands) {
      console.error('MediaPipe Hands not loaded');
      return;
    }

    this.hands = new window.Hands({
      locateFile: (file: string) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      },
    });

    this.hands.setOptions({
      maxNumHands: 1, // Focus on single hand control for rotation
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    this.hands.onResults((results: any) => {
      this.processResults(results);
    });

    if (this.camera) {
        await this.camera.stop();
    }

    this.camera = new window.Camera(videoElement, {
      onFrame: async () => {
        if (this.hands) {
          await this.hands.send({ image: videoElement });
        }
      },
      width: 640,
      height: 480,
    });

    try {
        await this.camera.start();
        this.onStatusChange(true);
    } catch (e) {
        console.error("Camera failed to start", e);
        this.onStatusChange(false);
    }
  }

  private processResults(results: any) {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      return; 
    }

    // Calculate tension for the first hand detected
    const landmarks = results.multiHandLandmarks[0];
    const tension = this.calculateHandTension(landmarks);
    const { x, y } = this.calculateHandPosition(landmarks);
    
    this.onUpdate(tension, x, y);
  }

  private calculateHandPosition(landmarks: any[]): { x: number, y: number } {
    // Use Wrist (0) and Middle Finger MCP (9) average for stability
    const wrist = landmarks[0];
    const middle = landmarks[9];
    
    const avgX = (wrist.x + middle.x) / 2;
    const avgY = (wrist.y + middle.y) / 2;

    // Map 0..1 to -1..1
    // Note: MediaPipe x is normalized 0-1 (left-right).
    // We invert X because the camera is usually mirrored for the user.
    return {
        x: (avgX - 0.5) * 2,
        y: -(avgY - 0.5) * 2 // Invert Y so up is up
    };
  }

  private calculateHandTension(landmarks: any[]): number {
    // 0: Wrist
    // 9: Middle Finger MCP
    const wrist = landmarks[0];
    const middleMcp = landmarks[9];
    
    const handSize = this.distance(wrist, middleMcp);
    if (handSize === 0) return 0;

    // Calculate average distance of fingertips to wrist
    const tips = [8, 12, 16, 20];
    let totalTipDistance = 0;
    
    tips.forEach(idx => {
      totalTipDistance += this.distance(wrist, landmarks[idx]);
    });
    
    const avgTipDistance = totalTipDistance / 4;
    
    // Normalize ratio
    const ratio = avgTipDistance / handSize;

    // Map Ratio to Tension
    // Closed Fist: Ratio ~ 0.8 -> Relaxed (0.0)
    // Open Hand: Ratio ~ 2.0+ -> Expanded (1.0)
    
    const minRatio = 0.8; 
    const maxRatio = 2.2; 
    
    let tension = (ratio - minRatio) / (maxRatio - minRatio);
    
    // Clamp to 0-1
    return Math.max(0, Math.min(1, tension));
  }

  private distance(p1: any, p2: any) {
    return Math.sqrt(
      Math.pow(p1.x - p2.x, 2) + 
      Math.pow(p1.y - p2.y, 2) + 
      Math.pow(p1.z - p2.z, 2)
    );
  }

  stop() {
    if (this.camera) {
      this.camera.stop();
      this.camera = null;
    }
    if (this.hands) {
      this.hands.close();
      this.hands = null;
    }
    this.onStatusChange(false);
  }
}
