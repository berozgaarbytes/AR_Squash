const videoElement = document.getElementById('video_input');
const canvasElement = document.getElementById('canvas_output');
const canvasCtx = canvasElement.getContext('2d');
const scoreElement = document.getElementById('score');

let score = 0;
let ball = { x: 300, y: 100, vx: 5, vy: 5, radius: 15 };

function onResults(results) {
  // 1. Prepare Canvas
  canvasElement.width = window.innerWidth;
  canvasElement.height = window.innerHeight;
  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
  
  // 2. Draw Camera Feed
  canvasCtx.translate(canvasElement.width, 0);
  canvasCtx.scale(-1, 1); // Mirror for AR
  canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

  // 3. Move Ball
  ball.x += ball.vx;
  ball.y += ball.vy;

  // Wall Bounces
  if (ball.x < 0 || ball.x > canvasElement.width) ball.vx *= -1;
  if (ball.y < 0) ball.vy *= -1;
  if (ball.y > canvasElement.height) { // Reset on floor
    ball.y = 100; ball.vy = 5; score = 0;
    scoreElement.innerText = score;
  }

  // 4. Hand Collision
  if (results.multiHandLandmarks) {
    for (const landmarks of results.multiHandLandmarks) {
      // Use Middle Finger MCP (Landmark 9) as the racket center
      const rx = landmarks[9].x * canvasElement.width;
      const ry = landmarks[9].y * canvasElement.height;
      
      const dist = Math.hypot(ball.x - rx, ball.y - ry);
      if (dist < 80) { // Hit!
        ball.vy = -Math.abs(ball.vy) * 1.05; // Bounce up + Speed up
        ball.vx += (ball.x - rx) * 0.2; // Add spin based on where you hit
        score++;
        scoreElement.innerText = score;
        
        // Visual Feedback (Flash)
        canvasCtx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        canvasCtx.beginPath();
        canvasCtx.arc(rx, ry, 100, 0, 2 * Math.PI);
        canvasCtx.fill();
      }
    }
  }

  // 5. Draw Ball
  canvasCtx.fillStyle = '#FFD700';
  canvasCtx.shadowBlur = 15;
  canvasCtx.shadowColor = "white";
  canvasCtx.beginPath();
  canvasCtx.arc(ball.x, ball.y, ball.radius, 0, 2 * Math.PI);
  canvasCtx.fill();
  
  canvasCtx.restore();
}

const hands = new Hands({locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`});
hands.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
hands.onResults(onResults);

const camera = new Camera(videoElement, {
  onFrame: async () => { await hands.send({image: videoElement}); },
  width: 640, height: 480
});
camera.start();
