/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

let audioCtx: AudioContext | null = null;
let beepIntervalId: any = null;
let sirenOscillator: OscillatorNode | null = null;
let sirenGain: GainNode | null = null;
let sirenIntervalId: any = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// 1. Play Simple Short Test Beep
export function playTestBeep() {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
    
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch (error) {
    console.error('Failed to play test beep:', error);
  }
}

// 2. Start Repeating Pre-Warning Beeps (Fatigue Alert)
export function startPreWarningBeeps() {
  stopAllTones();
  try {
    const ctx = getAudioContext();
    
    const playBeepInstance = () => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1000, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    };

    // Immediate beep
    playBeepInstance();
    // Intermittent beep every 600ms
    beepIntervalId = setInterval(playBeepInstance, 600);
  } catch (error) {
    console.error('Error starting pre-warning beeps:', error);
  }
}

// 3. Start Repeating Intense Siren (Emergency Alert)
export function startEmergencySiren() {
  stopAllTones();
  try {
    const ctx = getAudioContext();
    
    sirenOscillator = ctx.createOscillator();
    sirenGain = ctx.createGain();
    
    sirenOscillator.type = 'sawtooth';
    sirenOscillator.frequency.setValueAtTime(440, ctx.currentTime);
    
    sirenGain.gain.setValueAtTime(0, ctx.currentTime);
    sirenGain.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 0.1);
    
    sirenOscillator.connect(sirenGain);
    sirenGain.connect(ctx.destination);
    
    sirenOscillator.start();
    
    // Sweep frequency up & down
    let up = true;
    sirenIntervalId = setInterval(() => {
      if (!sirenOscillator || !ctx) return;
      const targetFreq = up ? 1200 : 400;
      sirenOscillator.frequency.exponentialRampToValueAtTime(targetFreq, ctx.currentTime + 0.25);
      up = !up;
    }, 250);
  } catch (error) {
    console.error('Error starting emergency siren:', error);
  }
}

// 4. Stop All Playing Sounds
export function stopAllTones() {
  if (beepIntervalId) {
    clearInterval(beepIntervalId);
    beepIntervalId = null;
  }
  if (sirenIntervalId) {
    clearInterval(sirenIntervalId);
    sirenIntervalId = null;
  }
  if (sirenOscillator) {
    try {
      sirenOscillator.stop();
    } catch (e) {}
    sirenOscillator = null;
  }
  sirenGain = null;
}

// 5. Speak Thai text warning
export function speakThaiAlert(text: string) {
  if ('speechSynthesis' in window) {
    // Cancel prior speech first so they don't pile up
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Find Thai voice if available
    const voices = window.speechSynthesis.getVoices();
    const thaiVoice = voices.find(voice => voice.lang.includes('TH') || voice.lang.includes('th'));
    if (thaiVoice) {
      utterance.voice = thaiVoice;
    }
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    
    window.speechSynthesis.speak(utterance);
  } else {
    console.warn('Speech synthesis not supported');
  }
}
