/**
    Author: GitHub Copilot
    Project: Museum Imaginarium
    Description: Manages interactive objects and click detection
*/

"use strict";

class InteractionManager {
    constructor(scene, camera, raycaster, pointer) {
        this.scene = scene;
        this.camera = camera;
        this.raycaster = raycaster;
        this.pointer = pointer;
        
        this.interactiveObjects = []; // Array of { mesh, data }
        this.selectedObject = null;
        this.isInfoPanelOpen = false;
        this.zoomedObject = null;
        this.originalCameraPosition = null;
        this.originalCameraRotation = null;
        this.zoomAnimationProgress = 0;
        this.isZooming = false;
        
        console.log('InteractionManager initialized');
        
        // Bind click event to canvas
        const canvas = document.getElementById('mainCanvas');
        if (canvas) {
            canvas.addEventListener('click', (e) => this.onMouseClick(e));
            console.log('Click listener attached to canvas');
        } else {
            console.error('Canvas not found!');
        }
    }
    
    /**
     * Register an interactive object (painting/sculpture)
     */
    registerInteractiveObject(mesh, data) {
        console.log('Registering interactive object:', data.name, 'Mesh:', mesh);
        this.interactiveObjects.push({
            mesh: mesh,
            data: data
        });
        console.log('Total interactive objects now:', this.interactiveObjects.length);
    }
    
    /**
     * Handle mouse clicks for object interaction
     */
    onMouseClick(event) {
        console.log('=== CLICK DETECTED ===');
        console.log('Click coordinates:', event.clientX, event.clientY);
        console.log('Info panel open:', this.isInfoPanelOpen);
        console.log('Interactive objects registered:', this.interactiveObjects.length);
        
        // Only proceed if info panel is not already open
        if (this.isInfoPanelOpen) {
            console.log('Info panel is open, ignoring click');
            return;
        }
        
        // Calculate pointer position from click event
        const canvas = document.getElementById('mainCanvas');
        if (!canvas) {
            console.error('Canvas not found');
            return;
        }
        
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        
        // Convert to normalized device coordinates
        this.pointer.x = (x / canvas.clientWidth) * 2 - 1;
        this.pointer.y = -(y / canvas.clientHeight) * 2 + 1;
        
        console.log('Normalized pointer:', this.pointer.x, this.pointer.y);
        
        // Update raycaster with current pointer position
        this.raycaster.setFromCamera(this.pointer, this.camera);
        
        // Check for intersections with interactive objects
        const meshesToCheck = this.interactiveObjects.map(obj => obj.mesh);
        console.log('Checking intersection with', meshesToCheck.length, 'meshes');
        
        const intersects = this.raycaster.intersectObjects(meshesToCheck, true);
        
        console.log('Raycast intersections found:', intersects.length);
        if (intersects.length > 0) {
            console.log('First intersection distance:', intersects[0].distance);
        }
        
        if (intersects.length > 0) {
            // Find which registered object was clicked
            let clickedObject = null;
            for (let intersection of intersects) {
                console.log('Checking intersection with object:', intersection.object);
                for (let registered of this.interactiveObjects) {
                    if (registered.mesh === intersection.object || 
                        registered.mesh.children.includes(intersection.object)) {
                        clickedObject = registered;
                        console.log('Found matching registered object:', clickedObject.data.name);
                        break;
                    }
                }
                if (clickedObject) break;
            }
            
            if (clickedObject) {
                console.log('Selecting object:', clickedObject.data.name);
                this.selectObject(clickedObject);
            } else {
                console.log('No registered object matched the intersection');
            }
        }
    }
    
    /**
     * Select and display information about an object
     */
    selectObject(objectData) {
        this.selectedObject = objectData;
        this.isInfoPanelOpen = true;
        this.showInfoPanel(objectData.data);
        
        // Optional: Zoom in on the object
        // this.zoomToObject(objectData.mesh);
    }
    
    /**
     * Show information panel with object details
     */
    showInfoPanel(data) {
        const panel = document.getElementById('infoPanelContainer');
        if (!panel) {
            console.error('Info panel container not found in DOM');
            return;
        }
        
        // Populate the info panel
        const content = `
            <div class="info-panel-content">
                <div class="info-panel-header">
                    <h2>${data.name || 'Artwork'}</h2>
                    <button id="closeInfoPanel" class="close-btn">&times;</button>
                </div>
                <div class="info-panel-body">
                    <img src="${data.url}" alt="${data.name}" class="info-panel-image">
                    <div class="info-details">
                        <p><strong>Title:</strong> ${data.name || 'Unknown'}</p>
                        ${data.artist ? `<p><strong>Artist:</strong> ${data.artist}</p>` : ''}
                        ${data.year ? `<p><strong>Year:</strong> ${data.year}</p>` : ''}
                        ${data.description ? `<p><strong>Description:</strong> ${data.description}</p>` : ''}
                        <button id="zoomButton" class="zoom-btn">🔍 Zoom In</button>
                    </div>
                </div>
            </div>
        `;
        
        panel.innerHTML = content;
        panel.style.display = 'flex';
        
        // Attach event listeners
        document.getElementById('closeInfoPanel').addEventListener('click', () => {
            this.closeInfoPanel();
        });
        
        document.getElementById('zoomButton').addEventListener('click', () => {
            this.zoomToObject(this.selectedObject.mesh);
        });
    }
    
    /**
     * Close the info panel
     */
    closeInfoPanel() {
        this.isInfoPanelOpen = false;
        const panel = document.getElementById('infoPanelContainer');
        if (panel) {
            panel.style.display = 'none';
        }
        this.selectedObject = null;
    }
    
    /**
     * Zoom in on a selected object
     */
    zoomToObject(mesh) {
        if (this.isZooming) return;
        
        this.isZooming = true;
        this.zoomedObject = mesh;
        
        // Store original camera state
        this.originalCameraPosition = this.camera.position.clone();
        this.originalCameraRotation = {
            x: this.camera.rotation.x,
            y: this.camera.rotation.y,
            z: this.camera.rotation.z
        };
        
        // Get the target position (in front of the object)
        const targetPosition = this.calculateZoomPosition(mesh);
        
        // Animate zoom over 30 frames
        this.animateZoom(targetPosition, 30);
    }
    
    /**
     * Calculate the zoom position relative to object
     */
    calculateZoomPosition(mesh) {
        const meshPosition = new THREE.Vector3();
        mesh.getWorldPosition(meshPosition);
        
        // Get the direction from camera to object
        const direction = new THREE.Vector3();
        direction.subVectors(meshPosition, this.camera.position).normalize();
        
        // Position camera in front of the object
        const zoomDistance = 15;
        const targetPosition = new THREE.Vector3();
        targetPosition.copy(meshPosition);
        targetPosition.addScaledVector(direction, -zoomDistance);
        
        return targetPosition;
    }
    
    /**
     * Animate zoom to object
     */
    animateZoom(targetPosition, steps) {
        const startPosition = this.camera.position.clone();
        let currentStep = 0;
        
        const zoomInterval = setInterval(() => {
            currentStep++;
            const progress = currentStep / steps;
            
            // Ease out animation (smooth deceleration)
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            
            // Interpolate camera position
            this.camera.position.lerpVectors(startPosition, targetPosition, easeProgress);
            
            // Look at the object
            const meshPosition = new THREE.Vector3();
            this.zoomedObject.getWorldPosition(meshPosition);
            this.camera.lookAt(meshPosition);
            
            if (currentStep >= steps) {
                clearInterval(zoomInterval);
                this.isZooming = false;
            }
        }, 16); // ~60fps
    }
    
    /**
     * Reset zoom and return to original camera position
     */
    resetZoom() {
        if (!this.originalCameraPosition) return;
        
        this.isZooming = true;
        const startPosition = this.camera.position.clone();
        const targetPosition = this.originalCameraPosition;
        let currentStep = 0;
        const steps = 30;
        
        const resetInterval = setInterval(() => {
            currentStep++;
            const progress = currentStep / steps;
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            
            this.camera.position.lerpVectors(startPosition, targetPosition, easeProgress);
            this.camera.rotation.order = 'YXZ';
            this.camera.rotation.x = this.originalCameraRotation.x;
            this.camera.rotation.y = this.originalCameraRotation.y;
            this.camera.rotation.z = this.originalCameraRotation.z;
            
            if (currentStep >= steps) {
                clearInterval(resetInterval);
                this.isZooming = false;
                this.zoomedObject = null;
            }
        }, 16);
    }
}
