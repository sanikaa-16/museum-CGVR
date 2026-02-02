/**
    Author: GitHub Copilot
    Project: Museum Imaginarium
    Description: Audio Manager for handling game sounds (walking, ambient, etc.)
*/

"use strict";

class AudioManager {
    constructor() {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.walkingSounds = [];
        this.isWalking = false;
        this.walkingSoundIndex = 0;
        this.footstepInterval = null;
        this.walkingVolume = 0.2;
        
        // Ambient music properties
        this.ambientGainNode = null;
        this.ambientOscillators = [];
        this.ambientVolume = 0.15;
        
        // Initialize sounds
        this.initWalkingSounds();
        this.initAmbientMusic();
    }
    
    /**
     * Generate multiple variations of realistic footstep sounds
     */
    initWalkingSounds() {
        // Create footsteps with different heel/toe emphasis
        for (let i = 0; i < 4; i++) {
            this.walkingSounds.push(this.createFootstepSound(i));
        }
    }
    
    /**
     * Create a realistic footstep sound using Web Audio API
     * Variation parameter creates different heel/toe emphasis
     */
    createFootstepSound(variation = 0) {
        const duration = 0.4; // 400ms for a more complete footstep
        const sampleRate = this.audioContext.sampleRate;
        const audioBuffer = this.audioContext.createBuffer(1, sampleRate * duration, sampleRate);
        const data = audioBuffer.getChannelData(0);
        
        for (let i = 0; i < audioBuffer.length; i++) {
            const t = i / sampleRate;
            const normalizedPosition = i / audioBuffer.length;
            
            // Complex envelope: sharp attack, decay, then fade
            let envelope;
            if (normalizedPosition < 0.1) {
                // Sharp attack (heel strike)
                envelope = normalizedPosition / 0.1;
            } else if (normalizedPosition < 0.3) {
                // Quick decay
                envelope = 1 - (normalizedPosition - 0.1) / 0.2 * 0.5;
            } else {
                // Long tail fade
                envelope = 0.5 * Math.exp(-(normalizedPosition - 0.3) * 5);
            }
            
            // Layered sound components
            const baseFreq = 60 + variation * 20; // Low frequency foundation (60-140 Hz)
            const midFreq = 150 + variation * 50; // Mid frequency (150-350 Hz)
            const highFreq = 400 + variation * 100; // High frequency for texture (400-800 Hz)
            
            // Base rumble (heel/ball of foot)
            const base = Math.sin(2 * Math.PI * baseFreq * t);
            
            // Mid-range tone (foot impact)
            const mid = Math.sin(2 * Math.PI * midFreq * t) * 0.4;
            
            // High frequency noise (texture/scrape)
            const noise = (Math.random() * 2 - 1) * 0.3;
            
            // Impact click at the beginning
            const impactClick = Math.exp(-t * 80) * Math.sin(2 * Math.PI * 200 * t) * 0.4;
            
            data[i] = (base * 0.5 + mid + noise + impactClick) * envelope * 0.3;
        }
        
        return audioBuffer;
    }
    
    /**
     * Initialize ambient background music
     */
    initAmbientMusic() {
        // Create master gain node for ambient music
        this.ambientGainNode = this.audioContext.createGain();
        this.ambientGainNode.gain.value = this.ambientVolume;
        this.ambientGainNode.connect(this.audioContext.destination);
        
        // Start ambient music loop
        this.startAmbientLoop();
    }
    
    /**
     * Create and play ambient music using synthesized tones
     */
    startAmbientLoop() {
        // Define a soothing ambient chord progression
        // Using frequencies that create a relaxing atmosphere
        const ambientFrequencies = [
            65.41,   // C2 - low bass
            130.81,  // C3 - bass
            164.81,  // E3
            196.00,  // G3
            246.94,  // B3
        ];
        
        const playNote = (frequency, duration, offset) => {
            setTimeout(() => {
                if (this.ambientOscillators.length === 0) {
                    // Ambient loop was stopped
                    return;
                }
                
                const osc = this.audioContext.createOscillator();
                const gain = this.audioContext.createGain();
                
                osc.type = 'sine';
                osc.frequency.value = frequency;
                
                // Soft attack and release
                gain.gain.setValueAtTime(0, this.audioContext.currentTime);
                gain.gain.linearRampToValueAtTime(0.5, this.audioContext.currentTime + 0.5);
                gain.gain.linearRampToValueAtTime(0, this.audioContext.currentTime + duration - 0.5);
                
                osc.connect(gain);
                gain.connect(this.ambientGainNode);
                
                osc.start(this.audioContext.currentTime);
                osc.stop(this.audioContext.currentTime + duration);
                
                this.ambientOscillators.push(osc);
                
                // Remove from array when stopped
                setTimeout(() => {
                    this.ambientOscillators = this.ambientOscillators.filter(o => o !== osc);
                }, duration * 1000 + 100);
            }, offset);
        };
        
        // Create a looping ambient pattern
        const patternDuration = 12000; // 12 second loop
        
        const playPattern = () => {
            const pattern = [
                { freq: ambientFrequencies[0], dur: 3, offset: 0 },
                { freq: ambientFrequencies[1], dur: 2, offset: 2.5 },
                { freq: ambientFrequencies[2], dur: 3, offset: 5 },
                { freq: ambientFrequencies[3], dur: 2, offset: 8 },
                { freq: ambientFrequencies[4], dur: 3, offset: 10 },
            ];
            
            pattern.forEach(note => {
                playNote(note.freq, note.dur, note.offset * 1000);
            });
            
            // Schedule next pattern
            setTimeout(playPattern, patternDuration);
        };
        
        playPattern();
    }
    
    /**
     * Play a walking sound effect
     */
    playWalkingSound() {
        if (this.walkingSounds.length === 0) return;
        
        const source = this.audioContext.createBufferSource();
        const gainNode = this.audioContext.createGain();
        
        // Select different sounds to add variety
        const soundIndex = this.walkingSoundIndex % this.walkingSounds.length;
        source.buffer = this.walkingSounds[soundIndex];
        this.walkingSoundIndex++;
        
        // Add some variation to volume and pitch
        const volumeVariation = 0.7 + Math.random() * 0.5;
        gainNode.gain.value = this.walkingVolume * volumeVariation;
        
        // Slight pitch variation for naturalness
        source.playbackRate.value = 0.95 + Math.random() * 0.1;
        
        source.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        source.start(0);
    }
    
    /**
     * Start continuous walking with periodic footsteps
     */
    startWalking() {
        if (this.isWalking) return; // Already walking
        
        this.isWalking = true;
        this.playWalkingSound(); // Play first footstep immediately
        
        // Play subsequent footsteps at intervals (realistic walking pace)
        this.footstepInterval = setInterval(() => {
            if (this.isWalking) {
                this.playWalkingSound();
            }
        }, 500); // Footstep every 500ms for realistic walking rhythm
    }
    
    /**
     * Stop walking sounds
     */
    stopWalking() {
        this.isWalking = false;
        if (this.footstepInterval) {
            clearInterval(this.footstepInterval);
            this.footstepInterval = null;
        }
    }
    
    /**
     * Set walking sound volume (0-1)
     */
    setWalkingVolume(volume) {
        this.walkingVolume = Math.max(0, Math.min(1, volume));
    }
    
    /**
     * Set ambient music volume (0-1)
     */
    setAmbientVolume(volume) {
        this.ambientVolume = Math.max(0, Math.min(1, volume));
        if (this.ambientGainNode) {
            this.ambientGainNode.gain.value = this.ambientVolume;
        }
    }
}
