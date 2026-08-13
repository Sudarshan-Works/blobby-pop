const IS_TOUCH = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
const IS_MOBILE = IS_TOUCH && window.innerWidth < 769;

const BLOB_COLORS = ['#ff6b9d', '#00e5ff', '#ffe642', '#69f0ae', '#b388ff', '#ff9100'];

function haptic(type = 'light') {
  if (!navigator.vibrate) return;
  try {
    switch(type) {
      case 'light': navigator.vibrate(10); break;
      case 'medium': navigator.vibrate(25); break;
      case 'heavy': navigator.vibrate([30,20,40]); break;
      case 'success': navigator.vibrate([15,30,15,30,50]); break;
      case 'error': navigator.vibrate([50,30,50]); break;
    }
  } catch (e) {}
}

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.initialized = false;
  }
  
  init() {
    if (this.initialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.initialized = true;
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }
  }

  _playOsc(type, freqStart, freqEnd, duration, vol, filterFreq = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, t + duration);
    }
    
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + duration);
    
    let targetNode = gain;
    
    if (filterFreq !== null) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      gain.connect(filter);
      targetNode = filter;
    }
    
    targetNode.connect(this.ctx.destination);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + duration);
  }

  pop(pitch = 1) {
    this._playOsc('sine', 600 * pitch, 1200 * pitch, 0.2, 0.4, 2000);
    this._playOsc('sine', 300 * pitch, null, 0.2, 0.2);
  }

  select() {
    this._playOsc('sine', 500, 700, 0.12, 0.2);
  }

  matchSuccess(pitch = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    
    const playNote = (f, time, vol) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.frequency.value = f;
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.15);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.15);
    };
    
    playNote(800 * pitch, t, 0.3);
    playNote(1100 * pitch, t + 0.08, 0.3);
  }

  mismatch() {
    this._playOsc('triangle', 250, 150, 0.15, 0.3);
  }

  combo(level) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const baseFreq = 400 + level * 80;
    
    const playNote = (f, time) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.2, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.1);
    };
    
    playNote(baseFreq, t);
    playNote(baseFreq * 1.25, t + 0.08);
    playNote(baseFreq * 1.5, t + 0.16);
  }

  reward() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    
    const playNote = (f, time, dur) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.1, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + dur);
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2000, time);
      filter.frequency.exponentialRampToValueAtTime(400, time + dur);
      
      osc.connect(gain);
      gain.connect(filter);
      filter.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + dur);
    };
    
    playNote(523.25, t, 0.2);
    playNote(659.25, t + 0.12, 0.2);
    playNote(783.99, t + 0.24, 0.2);
    playNote(1046.50, t + 0.36, 0.4);
  }

  gameOver() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    
    const playNote = (f, time) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.2, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 800;
      
      osc.connect(gain);
      gain.connect(filter);
      filter.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.2);
    };
    
    playNote(400, t);
    playNote(350, t + 0.15);
    playNote(300, t + 0.3);
    playNote(250, t + 0.45);
  }
}

class Particle {
  constructor(x, y, color, type = 'circle') {
    this.x = x;
    this.y = y;
    this.color = color;
    this.type = type;
    this.vx = (Math.random() - 0.5) * 8;
    this.vy = (Math.random() - 0.5) * 8;
    this.life = 1;
    this.decay = 0.02 + Math.random() * 0.03;
    this.size = 2 + Math.random() * 6;
    this.angle = Math.random() * Math.PI * 2;
    this.vAngle = (Math.random() - 0.5) * 0.2;
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vx *= 0.92;
    this.vy *= 0.92;
    this.angle += this.vAngle;
    this.life -= this.decay;
  }
  draw(ctx) {
    if (this.life <= 0) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.globalAlpha = this.life;
    ctx.fillStyle = this.color;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 2;

    if (this.type === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, this.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        ctx.lineTo(Math.cos((18+i*72)/180*Math.PI)*this.size, -Math.sin((18+i*72)/180*Math.PI)*this.size);
        ctx.lineTo(Math.cos((54+i*72)/180*Math.PI)*this.size*0.5, -Math.sin((54+i*72)/180*Math.PI)*this.size*0.5);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

class ParticleSystem {
  constructor() {
    this.particles = [];
  }
  burstRing(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const p = new Particle(x, y, color, Math.random() > 0.5 ? 'circle' : 'star');
      const angle = (i / count) * Math.PI * 2;
      const speed = 4 + Math.random() * 4;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      this.particles.push(p);
    }
  }
  fireworks(x, y, color) {
    for (let i = 0; i < 30; i++) {
      const p = new Particle(x, y, color, 'star');
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 8;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.decay = 0.01 + Math.random() * 0.02;
      this.particles.push(p);
    }
  }
  emitLine(x1, y1, x2, y2, color) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const count = Math.floor(dist / 10);
    for (let i = 0; i < count; i++) {
      const p = new Particle(x1 + (dx * i) / count, y1 + (dy * i) / count, color, 'circle');
      p.vx = (Math.random() - 0.5) * 2;
      p.vy = (Math.random() - 0.5) * 2;
      p.decay = 0.05;
      this.particles.push(p);
    }
  }
  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update();
      if (this.particles[i].life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }
  draw(ctx) {
    for (const p of this.particles) {
      p.draw(ctx);
    }
  }
}

class Blob {
  constructor(x, y, r, color, id) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    this.r = r;
    this.baseR = r;
    this.color = color;
    this.selected = false;
    this.popping = false;
    this.popScale = 1;
    this.popAlpha = 1;
    
    this.wobblePhase = Math.random() * Math.PI * 2;
    this.wobbleIntensity = 0;
    this.squishX = 1;
    this.squishY = 1;
    this.floatPhase = Math.random() * Math.PI * 2;
    
    this.eyeTargetX = 0;
    this.eyeTargetY = 0;
    this.eyeX = 0;
    this.eyeY = 0;
    
    this.entranceScale = 0;
    this.glow = 0;
    this.hover = false;
    
    this.shakeIntensity = 0;
    this.shakePhase = 0;
  }
  
  lightenColor(hex, percent) {
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = Math.min(255, Math.floor(r + (255 - r) * percent));
    g = Math.min(255, Math.floor(g + (255 - g) * percent));
    b = Math.min(255, Math.floor(b + (255 - b) * percent));
    return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
  }

  update(dt, mouseX, mouseY) {
    if (this.entranceScale < 1) {
      this.entranceScale += dt * 5;
      if (this.entranceScale > 1) this.entranceScale = 1;
    }
    
    if (this.popping) {
      this.popScale += dt * 5;
      this.popAlpha -= dt * 5;
      return;
    }
    
    this.x += (this.targetX - this.x) * 10 * dt;
    this.y += (this.targetY - this.y) * 10 * dt;
    
    this.floatPhase += dt * 2;
    
    this.wobblePhase += dt * 10;
    this.wobbleIntensity *= 0.9;
    if (this.wobbleIntensity < 0.01) this.wobbleIntensity = 0;
    
    this.squishX = 1 + Math.sin(this.wobblePhase) * this.wobbleIntensity;
    this.squishY = 1 + Math.cos(this.wobblePhase) * this.wobbleIntensity;
    
    if (this.shakeIntensity > 0) {
      this.shakePhase += dt * 50;
      this.shakeIntensity -= dt * 2;
      if (this.shakeIntensity < 0) this.shakeIntensity = 0;
    }
    
    if (mouseX !== undefined && mouseY !== undefined) {
      const dx = mouseX - this.x;
      const dy = mouseY - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 200 && dist > 0) {
        this.eyeTargetX = (dx / dist) * (this.r * 0.2);
        this.eyeTargetY = (dy / dist) * (this.r * 0.2);
      } else {
        this.eyeTargetX = 0;
        this.eyeTargetY = 0;
      }
    }
    
    this.eyeX += (this.eyeTargetX - this.eyeX) * 10 * dt;
    this.eyeY += (this.eyeTargetY - this.eyeY) * 10 * dt;
    
    this.glow = this.selected ? 1 : (this.hover ? 0.5 : 0);
  }

  draw(ctx) {
    if (this.popAlpha <= 0) return;
    
    ctx.save();
    
    let drawX = this.x;
    let drawY = this.y + (Math.sin(this.floatPhase) * this.baseR * 0.1);
    
    if (this.shakeIntensity > 0) {
      drawX += Math.sin(this.shakePhase) * this.shakeIntensity * this.baseR * 0.2;
    }
    
    ctx.translate(drawX, drawY);
    
    const scale = this.popping ? this.popScale : this.entranceScale;
    ctx.scale(scale * this.squishX, scale * this.squishY);
    ctx.globalAlpha = this.popAlpha;
    
    if (this.glow > 0 && !this.popping) {
      ctx.beginPath();
      ctx.arc(0, 0, this.r * 1.2, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.globalAlpha = this.glow * 0.4;
      ctx.fill();
      ctx.globalAlpha = this.popAlpha;
    }
    
    const grad = ctx.createRadialGradient(
      -this.r * 0.3, -this.r * 0.3, this.r * 0.1,
      0, 0, this.r
    );
    grad.addColorStop(0, this.lightenColor(this.color, 0.4));
    grad.addColorStop(1, this.color);
    
    ctx.beginPath();
    ctx.arc(0, 0, this.r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(-this.r * 0.3, -this.r * 0.3, this.r * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fill();
    
    this.drawFace(ctx, this.r);
    
    if (this.selected && !this.popping) {
      ctx.beginPath();
      ctx.arc(0, 0, this.r * 1.15, 0, Math.PI * 2);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -performance.now() / 50;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    
    ctx.restore();
  }

  drawFace(ctx, r) {
    ctx.save();
    ctx.translate(this.eyeX, this.eyeY);
    
    const eyeR = r * 0.15;
    const eyeSpacing = r * 0.35;
    
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(-eyeSpacing, -r * 0.1, eyeR, 0, Math.PI * 2);
    ctx.arc(eyeSpacing, -r * 0.1, eyeR, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#fff';
    const pupilR = eyeR * 0.4;
    ctx.beginPath();
    ctx.arc(-eyeSpacing + eyeR*0.2, -r * 0.1 - eyeR*0.2, pupilR, 0, Math.PI * 2);
    ctx.arc(eyeSpacing + eyeR*0.2, -r * 0.1 - eyeR*0.2, pupilR, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    if (this.selected) {
      ctx.arc(0, r * 0.2, r * 0.25, 0, Math.PI);
      ctx.fillStyle = '#000';
      ctx.fill();
    } else if (this.hover) {
      ctx.arc(0, r * 0.2, r * 0.15, 0, Math.PI);
      ctx.lineWidth = r * 0.08;
      ctx.strokeStyle = '#000';
      ctx.stroke();
    } else {
      ctx.arc(0, r * 0.1, r * 0.1, 0, Math.PI);
      ctx.lineWidth = r * 0.06;
      ctx.strokeStyle = '#000';
      ctx.stroke();
    }
    
    ctx.restore();
  }

  startPop() {
    this.popping = true;
  }

  hitTest(mx, my) {
    const drawY = this.y + (Math.sin(this.floatPhase) * this.baseR * 0.1);
    const dist = Math.hypot(mx - this.x, my - drawY);
    const mult = IS_TOUCH ? 1.4 : 1.2;
    return dist <= this.r * mult;
  }

  triggerWobble(intensity = 0.3) {
    this.wobbleIntensity = intensity;
  }
  
  triggerShake() {
    this.shakeIntensity = 1;
    this.shakePhase = 0;
  }
}

class Shockwave {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.radius = 10;
    this.life = 1;
  }
  update() {
    this.radius += 8;
    this.life -= 0.05;
  }
  draw(ctx) {
    if (this.life <= 0) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 4 * this.life;
    ctx.globalAlpha = this.life;
    ctx.stroke();
    ctx.restore();
  }
}

class BackgroundRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
  }
  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.ctx.scale(dpr, dpr);
    this.initAmbient();
  }
  initAmbient() {
    this.particles = [];
    const w = window.innerWidth;
    const h = window.innerHeight;
    const count = IS_MOBILE ? 35 : 70;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.5 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 1.5
      });
    }
  }
  draw(time) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    
    const grad = this.ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, Math.max(w, h));
    grad.addColorStop(0, '#150030');
    grad.addColorStop(0.5, '#0d001a');
    grad.addColorStop(1, '#0a0015');
    
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, w, h);
    
    this.ctx.save();
    for (const p of this.particles) {
      const alpha = 0.3 + Math.sin(time / 1000 * p.speed + p.phase) * 0.3;
      this.ctx.globalAlpha = Math.max(0, alpha);
      this.ctx.fillStyle = '#fff';
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.restore();
  }
}

class CursorTrail {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.points = [];
    this.targetX = -100;
    this.targetY = -100;
    for(let i=0; i<15; i++) {
      this.points.push({x: -100, y: -100});
    }
  }
  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.ctx.scale(dpr, dpr);
  }
  setTarget(x, y) {
    this.targetX = x;
    this.targetY = y;
  }
  update() {
    if (IS_TOUCH) return;
    let prevX = this.targetX;
    let prevY = this.targetY;
    for(let i=0; i<this.points.length; i++) {
      const p = this.points[i];
      p.x += (prevX - p.x) * 0.4;
      p.y += (prevY - p.y) * 0.4;
      prevX = p.x;
      prevY = p.y;
    }
  }
  draw(isActive) {
    if (IS_TOUCH || !isActive) {
      this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      return;
    }
    this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    this.ctx.save();
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.beginPath();
    this.ctx.moveTo(this.points[0].x, this.points[0].y);
    for(let i=1; i<this.points.length; i++) {
      this.ctx.lineTo(this.points[i].x, this.points[i].y);
    }
    this.ctx.strokeStyle = 'rgba(0, 229, 255, 0.4)';
    this.ctx.lineWidth = 4;
    this.ctx.stroke();
    
    this.ctx.beginPath();
    this.ctx.arc(this.targetX, this.targetY, 4, 0, Math.PI*2);
    this.ctx.fillStyle = '#00e5ff';
    this.ctx.shadowBlur = 10;
    this.ctx.shadowColor = '#00e5ff';
    this.ctx.fill();
    this.ctx.restore();
  }
}

class Game {
  constructor() {
    this.gameCanvas = document.getElementById('gameCanvas');
    this.gameCtx = this.gameCanvas.getContext('2d');
    
    this.audio = new AudioEngine();
    this.particles = new ParticleSystem();
    this.bg = new BackgroundRenderer(document.getElementById('bgCanvas'));
    this.trail = new CursorTrail(document.getElementById('trailCanvas'));
    
    this.state = 'title'; // title, playing, roundComplete, gameOver
    
    this.blobs = [];
    this.shockwaves = [];
    
    this.score = 0;
    this.highScore = parseInt(localStorage.getItem('blobbyPopHighScore') || '0', 10);
    
    this.round = 1;
    this.combo = 0;
    this.maxCombo = 0;
    this.lastPopTime = 0;
    this.comboTimeout = IS_TOUCH ? 1800 : 1500;
    
    this.blobsPopped = 0;
    this.totalBlobsPopped = 0;
    this.totalBlobsInRound = 0;
    this.pairsMatched = 0;
    this.totalPairsMatched = 0;
    
    this.timeLeft = 0;
    this.roundTime = 0;
    
    this.playerLevel = parseInt(localStorage.getItem('blobbyPopLevel') || '1', 10);
    this.playerXP = parseInt(localStorage.getItem('blobbyPopXP') || '0', 10);
    this.xpToLevel = this.playerLevel * 1000;
    
    this.selectedBlob = null;
    this.isDragging = false;
    this.dragStartBlob = null;
    this.dragX = 0;
    this.dragY = 0;
    
    this.rawMouseX = -100;
    this.rawMouseY = -100;
    
    this.lastTime = performance.now();
    this.time = 0;
    this.blobIdCounter = 0;
    
    this._instructionTimeout = null;
    this._comboHideTimeout = null;
    
    window.addEventListener('resize', () => this.resize());
    this.resize();
    
    this.setupEvents();
    this.updateTitleUI();
    
    requestAnimationFrame((t) => this.loop(t));
  }
  
  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.gameCanvas.width = this.w * dpr;
    this.gameCanvas.height = this.h * dpr;
    this.gameCtx.scale(dpr, dpr);
    this.bg.resize();
    this.trail.resize();
  }
  
  getBlobSize() {
    if (IS_MOBILE) {
      return Math.max(28, Math.min(this.w, this.h) * 0.065) - this.round * 0.4;
    }
    return Math.max(22, 38 - this.round * 0.6);
  }
  
  getHudHeight() {
    return (IS_MOBILE && this.w < 400) ? 65 : (IS_MOBILE ? 75 : 90);
  }
  
  setupEvents() {
    this.gameCanvas.addEventListener('contextmenu', e => e.preventDefault());
    
    if (IS_TOUCH) {
      this.setupTouchEvents();
    } else {
      this.setupMouseEvents();
    }
  }
  
  setupMouseEvents() {
    window.addEventListener('pointermove', e => {
      this.rawMouseX = e.clientX;
      this.rawMouseY = e.clientY;
      this.trail.setTarget(e.clientX, e.clientY);
      
      if (this.state === 'playing') {
        this.blobs.forEach(b => {
          b.hover = !b.popping && b.hitTest(e.clientX, e.clientY);
        });
      }
    });
    
    window.addEventListener('pointerdown', e => {
      this.audio.init();
      if (e.button !== 0) return;
      this.handleClick(e.clientX, e.clientY);
    });
  }
  
  setupTouchEvents() {
    const opts = { passive: false };
    document.addEventListener('touchstart', e => {
      if (e.target === this.gameCanvas) e.preventDefault();
    }, opts);
    document.addEventListener('touchmove', e => {
      if (e.target === this.gameCanvas) e.preventDefault();
    }, opts);
    
    this.gameCanvas.addEventListener('touchstart', e => {
      this.audio.init();
      if (this.state !== 'playing') return;
      const touch = e.changedTouches[0];
      this.rawMouseX = touch.clientX;
      this.rawMouseY = touch.clientY;
      
      const blob = this.findBlobAt(touch.clientX, touch.clientY);
      if (blob && !blob.popping) {
        this.isDragging = true;
        this.dragStartBlob = blob;
        this.dragX = touch.clientX;
        this.dragY = touch.clientY;
        this.selectBlob(blob);
      }
    }, { passive: true });
    
    this.gameCanvas.addEventListener('touchmove', e => {
      if (!this.isDragging || this.state !== 'playing') return;
      const touch = e.changedTouches[0];
      this.rawMouseX = touch.clientX;
      this.rawMouseY = touch.clientY;
      this.dragX = touch.clientX;
      this.dragY = touch.clientY;
    }, { passive: true });
    
    this.gameCanvas.addEventListener('touchend', e => {
      if (this.state !== 'playing' || !this.isDragging) return;
      this.isDragging = false;
      const touch = e.changedTouches[0];
      const endBlob = this.findBlobAt(touch.clientX, touch.clientY);
      
      if (endBlob && !endBlob.popping && endBlob !== this.dragStartBlob) {
        if (endBlob.color === this.dragStartBlob.color) {
          this.matchPopBlobs(this.dragStartBlob, endBlob);
        } else {
          this.mismatchBlobs(this.dragStartBlob, endBlob);
        }
      } else {
        if (!endBlob || endBlob === this.dragStartBlob) {
           if (endBlob === this.dragStartBlob) {
             this.soloPopBlob(this.dragStartBlob);
           }
        }
        if (this.dragStartBlob) {
          this.dragStartBlob.selected = false;
        }
      }
      this.selectedBlob = null;
      this.dragStartBlob = null;
    }, { passive: true });
  }
  
  findBlobAt(x, y) {
    for (let i = this.blobs.length - 1; i >= 0; i--) {
      if (this.blobs[i].hitTest(x, y)) return this.blobs[i];
    }
    return null;
  }
  
  setCursorMode(gameplay) {
    if (gameplay) {
      document.body.classList.add('gameplay-active');
    } else {
      document.body.classList.remove('gameplay-active');
    }
  }
  
  tryFullscreen() {
    if (IS_MOBILE && document.documentElement.requestFullscreen) {
      try { document.documentElement.requestFullscreen(); } catch (e) {}
    }
  }
  
  updateTitleUI() {
    const hs = document.getElementById('titleHighScore');
    if (hs) hs.textContent = this.highScore;
  }
  
  startGame() {
    this.tryFullscreen();
    this.score = 0;
    this.round = 1;
    this.combo = 0;
    this.maxCombo = 0;
    this.totalBlobsPopped = 0;
    this.totalPairsMatched = 0;
    this.selectedBlob = null;
    this.isDragging = false;
    
    this.playerLevel = parseInt(localStorage.getItem('blobbyPopLevel') || '1', 10);
    this.playerXP = parseInt(localStorage.getItem('blobbyPopXP') || '0', 10);
    this.xpToLevel = this.playerLevel * 1000;
    
    this.hideAllScreens();
    this.startRound();
  }
  
  startRound() {
    this.state = 'playing';
    this.setCursorMode(true);
    this.blobs = [];
    this.shockwaves = [];
    this.blobsPopped = 0;
    this.pairsMatched = 0;
    this.combo = 0;
    this.selectedBlob = null;
    
    const hud = document.getElementById('hud');
    if (hud) hud.classList.remove('hidden');
    
    const baseCount = IS_MOBILE ? Math.min(6 + this.round * 2, 24) : Math.min(8 + this.round * 2, 36);
    let blobCount = baseCount;
    if (blobCount % 2 !== 0) blobCount++;
    
    this.roundTime = Math.max(10, (IS_MOBILE ? 22 : 20) - this.round * 0.4);
    this.timeLeft = this.roundTime;
    this.totalBlobsInRound = blobCount;
    
    const colors = [];
    for (let i = 0; i < blobCount / 2; i++) {
      const c = BLOB_COLORS[Math.floor(Math.random() * BLOB_COLORS.length)];
      colors.push(c, c);
    }
    for (let i = colors.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [colors[i], colors[j]] = [colors[j], colors[i]];
    }
    
    const blobSize = this.getBlobSize();
    const hudH = this.getHudHeight();
    const pad = blobSize * 2.5;
    
    for (let i = 0; i < blobCount; i++) {
      let x, y, tries = 0;
      do {
        x = pad + Math.random() * (this.w - pad * 2);
        y = hudH + pad + Math.random() * (this.h - hudH - pad * 2);
        tries++;
      } while (tries < 50 && this.blobs.some(b => Math.hypot(b.x - x, b.y - y) < blobSize * 2.5));
      
      this.blobs.push(new Blob(x, y, blobSize, colors[i], this.blobIdCounter++));
    }
    
    this.updateHUD();
    this.showInstruction();
  }
  
  nextRound() {
    this.round++;
    this.hideAllScreens();
    this.startRound();
  }
  
  endRound() {
    this.state = 'roundComplete';
    this.setCursorMode(false);
    
    const hud = document.getElementById('hud');
    if (hud) hud.classList.add('hidden');
    this.hideInstruction();
    
    this.audio.reward();
    haptic('success');
    
    const timeBonus = Math.floor(this.timeLeft * 10 * this.round);
    const comboBonus = this.maxCombo * 100;
    const matchBonus = this.pairsMatched * 200;
    const roundTotal = timeBonus + comboBonus + matchBonus;
    
    this.score += roundTotal;
    
    const xpEarned = roundTotal;
    this.playerXP += xpEarned;
    let leveledUp = false;
    if (this.playerXP >= this.xpToLevel) {
      this.playerXP -= this.xpToLevel;
      this.playerLevel++;
      this.xpToLevel = this.playerLevel * 1000;
      leveledUp = true;
    }
    
    localStorage.setItem('blobbyPopXP', this.playerXP);
    localStorage.setItem('blobbyPopLevel', this.playerLevel);
    
    document.getElementById('statPopped').textContent = this.blobsPopped;
    document.getElementById('statMatches').textContent = this.pairsMatched;
    document.getElementById('statCombo').textContent = `x${this.maxCombo}`;
    document.getElementById('statTimeBonus').textContent = `+${timeBonus}`;
    document.getElementById('statRoundScore').textContent = roundTotal;
    
    const xpFill = document.getElementById('xpFill');
    const xpLevelEl = document.getElementById('xpLevel');
    if (xpFill) xpFill.style.width = `${(this.playerXP / this.xpToLevel) * 100}%`;
    if (xpLevelEl) xpLevelEl.textContent = this.playerLevel;
    
    this.screenFlash();
    this.screenShake('medium');
    this.particles.fireworks(this.w / 2, this.h / 2, '#ffe642');
    
    const screen = document.getElementById('roundComplete');
    if (screen) {
      screen.classList.remove('hidden');
      screen.classList.add('active');
    }
  }
  
  gameOverScreen() {
    this.state = 'gameOver';
    this.setCursorMode(false);
    
    const hud = document.getElementById('hud');
    if (hud) hud.classList.add('hidden');
    this.hideInstruction();
    
    this.audio.gameOver();
    haptic('error');
    
    let isNewRecord = false;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem('blobbyPopHighScore', this.score);
      isNewRecord = true;
    }
    
    document.getElementById('goScore').textContent = this.score;
    document.getElementById('goBest').textContent = this.highScore;
    document.getElementById('newRecord').classList.toggle('hidden', !isNewRecord);
    document.getElementById('goRounds').textContent = this.round;
    document.getElementById('goPopped').textContent = this.totalBlobsPopped;
    document.getElementById('goMaxCombo').textContent = this.maxCombo;
    
    const screen = document.getElementById('gameOver');
    if (screen) {
      screen.classList.remove('hidden');
      screen.classList.add('active');
    }
  }
  
  returnToTitle() {
    this.hideAllScreens();
    this.state = 'title';
    const screen = document.getElementById('titleScreen');
    if (screen) {
      screen.classList.remove('hidden');
      screen.classList.add('active');
    }
    this.updateTitleUI();
  }
  
  hideAllScreens() {
    document.querySelectorAll('.screen').forEach(s => {
      s.classList.remove('active');
      s.classList.add('hidden');
    });
  }
  
  showInstruction() {
    const wrapper = document.getElementById('roundInstruction');
    const el = document.getElementById('instructionText');
    if (el) {
      el.innerHTML = IS_TOUCH ? '👉 <strong>Drag to match</strong> same color pairs!' : '🎯 <strong>Click match pairs</strong> for 3× bonus!';
    }
    if (wrapper) wrapper.classList.remove('hidden');
    clearTimeout(this._instructionTimeout);
    this._instructionTimeout = setTimeout(() => this.hideInstruction(), 3000);
  }
  
  hideInstruction() {
    const wrapper = document.getElementById('roundInstruction');
    if (wrapper) wrapper.classList.add('hidden');
  }
  
  handleClick(x, y) {
    if (this.state !== 'playing') return;
    const blob = this.findBlobAt(x, y);
    if (!blob || blob.popping) return;
    
    if (!this.selectedBlob) {
      this.selectBlob(blob);
    } else if (this.selectedBlob === blob) {
      this.soloPopBlob(blob);
      this.selectedBlob = null;
    } else if (this.selectedBlob.color === blob.color) {
      this.matchPopBlobs(this.selectedBlob, blob);
      this.selectedBlob = null;
    } else {
      this.mismatchBlobs(this.selectedBlob, blob);
    }
  }
  
  selectBlob(blob) {
    blob.selected = true;
    this.selectedBlob = blob;
    this.audio.select();
    haptic('light');
    this.wobbleNearby(blob, blob.r * 3, 0.5);
  }
  
  soloPopBlob(blob) {
    blob.startPop();
    const pts = 10 * this.round;
    this.score += pts;
    this.blobsPopped++;
    this.totalBlobsPopped++;
    
    this.audio.pop();
    haptic('light');
    
    this.particles.burstRing(blob.x, blob.y, blob.color, 8);
    this.shockwaves.push(new Shockwave(blob.x, blob.y, blob.color));
    this.showFloatingScore(blob.x, blob.y, `+${pts}`);
    
    this.updateHUD();
    this.checkRoundComplete();
  }
  
  matchPopBlobs(b1, b2) {
    b1.startPop();
    b2.startPop();
    
    this.blobsPopped += 2;
    this.totalBlobsPopped += 2;
    this.pairsMatched++;
    this.totalPairsMatched++;
    
    const now = performance.now();
    if (now - this.lastPopTime < this.comboTimeout) {
      this.combo++;
    } else {
      this.combo = 1;
    }
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    
    this.lastPopTime = now;
    
    const pts = 10 * this.round * 3 * Math.min(this.combo, 10);
    this.score += pts;
    
    const pitch = 1 + Math.min(this.combo * 0.1, 1);
    this.audio.matchSuccess(pitch);
    
    if (this.combo >= 3) this.audio.combo(Math.min(this.combo - 2, 8));
    
    if (this.combo > 5) haptic('heavy');
    else if (this.combo > 2) haptic('medium');
    else haptic('light');
    
    this.particles.burstRing(b1.x, b1.y, b1.color, 12);
    this.particles.burstRing(b2.x, b2.y, b2.color, 12);
    this.particles.emitLine(b1.x, b1.y, b2.x, b2.y, b1.color);
    this.shockwaves.push(new Shockwave(b1.x, b1.y, b1.color));
    this.shockwaves.push(new Shockwave(b2.x, b2.y, b2.color));
    
    this.showFloatingScore(b1.x, b1.y, `+${Math.floor(pts/2)}`, this.combo >= 3);
    this.showFloatingScore(b2.x, b2.y, `+${Math.ceil(pts/2)}`, this.combo >= 3);
    
    if (this.combo >= 2) {
      this.showComboPopup(`${this.combo}x COMBO!`);
      this.screenShake(this.combo >= 5 ? 'big' : 'medium');
    }
    if (this.combo >= 5) this.screenFlash();
    
    this.wobbleNearby(b1, b1.r * 4, 1);
    this.wobbleNearby(b2, b2.r * 4, 1);
    
    this.updateHUD();
    this.checkRoundComplete();
  }
  
  mismatchBlobs(oldBlob, newBlob) {
    oldBlob.selected = false;
    oldBlob.triggerShake();
    
    this.audio.mismatch();
    haptic('error');
    
    this.combo = 0;
    this.selectBlob(newBlob);
  }
  
  checkRoundComplete() {
    const alive = this.blobs.filter(b => !b.popping);
    if (alive.length === 0) {
      setTimeout(() => { if (this.state === 'playing') this.endRound(); }, 400);
    }
  }
  
  wobbleNearby(blob, range, intensity) {
    for (const b of this.blobs) {
      if (b === blob || b.popping) continue;
      if (Math.hypot(b.x - blob.x, b.y - blob.y) < range) {
        b.triggerWobble(intensity);
      }
    }
  }
  
  showFloatingScore(x, y, text, isBig = false) {
    const el = document.createElement('div');
    el.className = `floating-score ${isBig ? 'big' : ''}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }
  
  showComboPopup(text) {
    const el = document.getElementById('comboPopup');
    if (!el) return;
    const comboText = document.getElementById('comboText');
    if (comboText) comboText.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(this._comboHideTimeout);
    this._comboHideTimeout = setTimeout(() => {
      el.classList.add('hidden');
    }, 600);
  }
  
  updateHUD() {
    const scoreEl = document.getElementById('hudScore');
    if (scoreEl) {
      scoreEl.textContent = this.score;
      scoreEl.style.transform = 'scale(1.2)';
      setTimeout(() => scoreEl.style.transform = 'scale(1)', 150);
    }
    
    const levelEl = document.getElementById('hudLevel');
    if (levelEl) levelEl.textContent = `ROUND ${this.round}`;
    
    const comboEl = document.getElementById('hudCombo');
    if (comboEl) comboEl.textContent = `x${Math.max(1, this.combo)}`;
    
    const remaining = this.blobs.filter(b => !b.popping).length;
    const poppedInRound = this.totalBlobsInRound - remaining;
    
    const countEl = document.getElementById('hudBlobCount');
    if (countEl) countEl.textContent = poppedInRound;
    
    const totalEl = document.getElementById('hudBlobTotal');
    if (totalEl) totalEl.textContent = this.totalBlobsInRound;
    
    const fillEl = document.getElementById('hudProgressFill');
    if (fillEl) fillEl.style.width = `${(poppedInRound / this.totalBlobsInRound) * 100}%`;
  }
  
  screenShake(type) {
    const b = document.body;
    b.className = b.className.replace(/shake-\w+/g, '').trim();
    void b.offsetWidth;
    b.classList.add(`shake-${type}`);
    setTimeout(() => {
      b.classList.remove(`shake-${type}`);
    }, 500);
  }
  
  screenFlash() {
    const el = document.createElement('div');
    el.style.position = 'fixed';
    el.style.inset = '0';
    el.style.backgroundColor = 'white';
    el.style.opacity = '0.5';
    el.style.pointerEvents = 'none';
    el.style.zIndex = '9999';
    el.style.transition = 'opacity 0.3s ease-out';
    document.body.appendChild(el);
    
    requestAnimationFrame(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    });
  }
  
  drawDragLine(ctx) {
    if (!this.isDragging || !this.dragStartBlob || this.dragStartBlob.popping) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(this.dragStartBlob.x, this.dragStartBlob.y);
    ctx.lineTo(this.dragX, this.dragY);
    ctx.strokeStyle = this.dragStartBlob.color;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.6;
    ctx.stroke();
    
    const endBlob = this.findBlobAt(this.dragX, this.dragY);
    if (endBlob && endBlob !== this.dragStartBlob && !endBlob.popping) {
      ctx.beginPath();
      ctx.arc(endBlob.x, endBlob.y, endBlob.r * 1.2, 0, Math.PI * 2);
      ctx.strokeStyle = endBlob.color === this.dragStartBlob.color ? '#00ff00' : '#ff0000';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore();
  }
  
  drawConnectionLine(ctx) {
    if (IS_TOUCH || !this.selectedBlob || this.selectedBlob.popping) return;
    const endBlob = this.findBlobAt(this.rawMouseX, this.rawMouseY);
    if (!endBlob || endBlob === this.selectedBlob || endBlob.popping) return;
    
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(this.selectedBlob.x, this.selectedBlob.y);
    ctx.lineTo(endBlob.x, endBlob.y);
    ctx.strokeStyle = this.selectedBlob.color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.setLineDash([10, 10]);
    ctx.lineDashOffset = -performance.now() / 20;
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    ctx.restore();
  }
  
  loop(timestamp) {
    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;
    this.time = timestamp;
    
    this.trail.update();
    
    let mx = this.rawMouseX, my = this.rawMouseY;
    if (!IS_TOUCH && this.trail.points.length > 0) {
      mx = this.trail.points[0].x;
      my = this.trail.points[0].y;
    }
    
    this.bg.draw(this.time);
    this.gameCtx.clearRect(0, 0, this.w, this.h);
    
    if (this.state === 'playing') {
      this.timeLeft -= dt;
      const fill = document.getElementById('hudTimerFill');
      if (fill) {
        if (this.timeLeft > 0) {
          fill.style.width = `${(this.timeLeft / this.roundTime) * 100}%`;
          if (this.timeLeft < 3) fill.style.background = '#ff5252';
          else fill.style.background = 'linear-gradient(90deg, #00e5ff, #69f0ae)';
        } else {
          fill.style.width = '0%';
          this.gameOverScreen();
        }
      }
      
      if (this.combo > 0 && timestamp - this.lastPopTime > this.comboTimeout) {
        if (this.combo > 2) this.audio.mismatch();
        this.combo = 0;
      }
      
      if (this.selectedBlob && this.selectedBlob.popping) {
        this.selectedBlob = null;
      }
      
      this.blobs.forEach(b => b.update(dt, mx, my));
      
      if (IS_TOUCH) this.drawDragLine(this.gameCtx);
      else this.drawConnectionLine(this.gameCtx);
      
      const aliveBlobs = [];
      const poppingBlobs = [];
      for (const b of this.blobs) {
        if (b.popping) poppingBlobs.push(b);
        else aliveBlobs.push(b);
      }
      
      aliveBlobs.forEach(b => b.draw(this.gameCtx));
      poppingBlobs.forEach(b => b.draw(this.gameCtx));
      
      this.blobs = this.blobs.filter(b => b.popAlpha > 0);
    }
    
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].update();
      this.shockwaves[i].draw(this.gameCtx);
      if (this.shockwaves[i].life <= 0) this.shockwaves.splice(i, 1);
    }
    
    this.particles.update();
    this.particles.draw(this.gameCtx);
    
    this.trail.draw(this.state === 'playing');
    
    requestAnimationFrame((t) => this.loop(t));
  }
}

const game = new Game();
