/**
    Author: GitHub Copilot
    Project: Museum Imaginarium
    Description: Advanced Lighting Manager - handles dynamic lighting, torches, day/night cycles
*/

"use strict";

class LightingManager {
    constructor(scene) {
        this.scene = scene;
        this.torches = [];
        this.glowingObjects = [];
        
        // Day/Night cycle properties
        this.dayNightCycle = {
            currentTime: 0, // 0-24 hours
            cycleSpeed: 0.0005, // How fast time progresses
            isRunning: true
        };
        
        // Lighting properties
        this.ambientLight = null;
        this.directionalLight = null;
        this.hemisphereLights = [];
        
        // Initialize lighting system
        this.initializeLights();
    }
    
    /**
     * Initialize all lighting
     */
    initializeLights() {
        // Remove any existing ambient light
        const existingAmbient = this.scene.children.find(child => child instanceof THREE.AmbientLight);
        if (existingAmbient) {
            this.scene.remove(existingAmbient);
        }
        
        // Create main ambient light (will change with day/night)
        this.ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(this.ambientLight);
        
        // Create directional light (sun/moon)
        this.directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        this.directionalLight.position.set(50, 40, 50);
        this.directionalLight.castShadow = true;
        this.directionalLight.shadow.mapSize.width = 2048;
        this.directionalLight.shadow.mapSize.height = 2048;
        this.directionalLight.shadow.camera.far = 200;
        this.scene.add(this.directionalLight);
        
        console.log('Lighting system initialized');
    }
    
    /**
     * Add a torch light at a specific position
     */
    addTorch(position, radius = 20) {
        const torch = {
            position: position,
            baseIntensity: 1.5,
            flickerSpeed: 0.05,
            flickerAmount: 0.3,
            light: null,
            time: Math.random() * Math.PI * 2 // Random start phase
        };
        
        // Create point light
        torch.light = new THREE.PointLight(0xffaa66, torch.baseIntensity, radius * 3);
        torch.light.position.set(position[0], position[1], position[2]);
        torch.light.castShadow = true;
        this.scene.add(torch.light);
        
        // Create visual representation (optional glow sphere)
        const torchGeometry = new THREE.SphereGeometry(0.5, 16, 16);
        const torchMaterial = new THREE.MeshBasicMaterial({
            color: 0xffaa66,
            emissive: 0xffaa66,
            emissiveIntensity: 0.8
        });
        const torchMesh = new THREE.Mesh(torchGeometry, torchMaterial);
        torchMesh.position.set(position[0], position[1], position[2]);
        this.scene.add(torchMesh);
        
        torch.mesh = torchMesh;
        this.torches.push(torch);
        
        console.log('Torch added at position:', position);
        return torch;
    }
    
    /**
     * Add glow effect to an object (artwork)
     */
    addGlowToObject(object, glowColor = 0x00ff00, intensity = 0.8) {
        const glowData = {
            object: object,
            color: glowColor,
            baseIntensity: intensity,
            pulseAmount: 0.3,
            pulseSpeed: 0.01,
            time: Math.random() * Math.PI * 2
        };
        
        // Set emissive properties
        object.traverse((child) => {
            if (child instanceof THREE.Mesh && child.material) {
                child.material.emissive = new THREE.Color(glowColor);
                child.material.emissiveIntensity = 0;
                child.material.needsUpdate = true;
            }
        });
        
        this.glowingObjects.push(glowData);
        console.log('Glow effect added to object');
        return glowData;
    }
    
    /**
     * Create neon sign effect
     */
    createNeonSign(geometry, position, color = 0xff00ff, intensity = 2) {
        const neonMaterial = new THREE.MeshBasicMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: intensity,
            toneMapped: false
        });
        
        const neonMesh = new THREE.Mesh(geometry, neonMaterial);
        neonMesh.position.set(position[0], position[1], position[2]);
        this.scene.add(neonMesh);
        
        // Add point light for glow
        const neonLight = new THREE.PointLight(color, 2, 40);
        neonLight.position.copy(neonMesh.position);
        this.scene.add(neonLight);
        
        console.log('Neon sign created at position:', position);
        return { mesh: neonMesh, light: neonLight };
    }
    
    /**
     * Update all dynamic lighting effects
     */
    update(deltaTime = 0.016) {
        if (!this.dayNightCycle.isRunning) return;
        
        // Update day/night cycle
        this.updateDayNightCycle(deltaTime);
        
        // Update flickering torches
        this.updateTorches(deltaTime);
        
        // Update glowing objects
        this.updateGlowingObjects(deltaTime);
    }
    
    /**
     * Update day/night cycle
     */
    updateDayNightCycle(deltaTime) {
        this.dayNightCycle.currentTime += deltaTime * 60 * this.dayNightCycle.cycleSpeed;
        
        // Keep time in 0-24 range
        if (this.dayNightCycle.currentTime > 24) {
            this.dayNightCycle.currentTime -= 24;
        }
        
        // Calculate lighting based on time of day
        const timeOfDay = this.dayNightCycle.currentTime;
        
        // Sun position follows time of day
        const sunAngle = (timeOfDay / 24) * Math.PI * 2 - Math.PI / 2;
        const sunHeight = Math.max(0, Math.sin(sunAngle));
        const sunRotation = (timeOfDay / 24) * Math.PI * 2;
        
        this.directionalLight.position.set(
            Math.cos(sunRotation) * 80,
            sunHeight * 80 + 10,
            Math.sin(sunRotation) * 80
        );
        
        // Color and intensity changes
        let ambientColor, directionalColor, ambientIntensity, directionalIntensity;
        
        if (timeOfDay < 6) {
            // Night (0-6)
            const nightProgress = timeOfDay / 6;
            ambientIntensity = 0.3 + nightProgress * 0.1;
            directionalIntensity = 0.2;
            ambientColor = new THREE.Color().lerpColors(
                new THREE.Color(0x000033), // Deep night
                new THREE.Color(0x4488ff), // Pre-dawn blue
                nightProgress
            );
            directionalColor = new THREE.Color(0x4488ff);
        } else if (timeOfDay < 12) {
            // Morning to Noon (6-12)
            const dayProgress = (timeOfDay - 6) / 6;
            ambientIntensity = 0.4 + dayProgress * 0.3;
            directionalIntensity = 0.5 + dayProgress * 0.5;
            ambientColor = new THREE.Color().lerpColors(
                new THREE.Color(0x4488ff),
                new THREE.Color(0xffffff),
                dayProgress
            );
            directionalColor = new THREE.Color().lerpColors(
                new THREE.Color(0xffdd99),
                new THREE.Color(0xffffff),
                dayProgress
            );
        } else if (timeOfDay < 18) {
            // Noon to Evening (12-18)
            const eveningProgress = (timeOfDay - 12) / 6;
            ambientIntensity = 0.7 - eveningProgress * 0.2;
            directionalIntensity = 1.0 - eveningProgress * 0.4;
            ambientColor = new THREE.Color().lerpColors(
                new THREE.Color(0xffffff),
                new THREE.Color(0xff8844),
                eveningProgress
            );
            directionalColor = new THREE.Color().lerpColors(
                new THREE.Color(0xffffff),
                new THREE.Color(0xff6633),
                eveningProgress
            );
        } else {
            // Evening to Night (18-24)
            const nightProgress = (timeOfDay - 18) / 6;
            ambientIntensity = 0.5 - nightProgress * 0.2;
            directionalIntensity = 0.6 - nightProgress * 0.4;
            ambientColor = new THREE.Color().lerpColors(
                new THREE.Color(0xff8844),
                new THREE.Color(0x000033),
                nightProgress
            );
            directionalColor = new THREE.Color().lerpColors(
                new THREE.Color(0xff6633),
                new THREE.Color(0x4488ff),
                nightProgress
            );
        }
        
        this.ambientLight.color = ambientColor;
        this.ambientLight.intensity = Math.max(0.2, ambientIntensity);
        this.directionalLight.color = directionalColor;
        this.directionalLight.intensity = Math.max(0.1, directionalIntensity);
    }
    
    /**
     * Update flickering torch lights
     */
    updateTorches(deltaTime) {
        for (let torch of this.torches) {
            torch.time += deltaTime;
            
            // Flickering effect using sine wave
            const flicker = Math.sin(torch.time * torch.flickerSpeed * 10) * torch.flickerAmount;
            const noise = (Math.random() - 0.5) * torch.flickerAmount * 0.5;
            
            torch.light.intensity = torch.baseIntensity + flicker + noise;
            torch.light.intensity = Math.max(0.3, torch.light.intensity);
            
            // Slightly vary the color intensity
            const colorIntensity = 0.8 + Math.sin(torch.time * 0.02) * 0.2;
            torch.mesh.material.emissiveIntensity = colorIntensity;
        }
    }
    
    /**
     * Update glowing objects with pulsing effect
     */
    updateGlowingObjects(deltaTime) {
        for (let glowData of this.glowingObjects) {
            glowData.time += deltaTime;
            
            // Pulsing glow effect
            const pulse = Math.sin(glowData.time * glowData.pulseSpeed * 10) * glowData.pulseAmount;
            const intensity = glowData.baseIntensity + pulse;
            
            glowData.object.traverse((child) => {
                if (child instanceof THREE.Mesh && child.material) {
                    child.material.emissiveIntensity = Math.max(0, intensity);
                    child.material.needsUpdate = true;
                }
            });
        }
    }
    
    /**
     * Get current time of day (0-24)
     */
    getCurrentTime() {
        return this.dayNightCycle.currentTime;
    }
    
    /**
     * Set time of day
     */
    setTimeOfDay(time) {
        this.dayNightCycle.currentTime = time % 24;
    }
    
    /**
     * Toggle day/night cycle
     */
    toggleDayNightCycle() {
        this.dayNightCycle.isRunning = !this.dayNightCycle.isRunning;
        console.log('Day/night cycle:', this.dayNightCycle.isRunning ? 'ON' : 'OFF');
    }
    
    /**
     * Set cycle speed (multiply factor)
     */
    setCycleSpeed(speed) {
        this.dayNightCycle.cycleSpeed = speed;
        console.log('Cycle speed set to:', speed);
    }
}
