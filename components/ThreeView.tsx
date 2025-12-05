import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

const ThreeView: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    // 1. Scene Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0F172A); // Matching Luxury-900
    // Add some fog for depth
    scene.fog = new THREE.FogExp2(0x0F172A, 0.035);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(75, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 1000);
    camera.position.z = 5;
    camera.position.y = 2;
    camera.lookAt(0, 0, 0);

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    mountRef.current.appendChild(renderer.domElement);

    // 4. Object (Abstract House Representation)
    const geometry = new THREE.BoxGeometry(2, 2, 2);
    const material = new THREE.MeshStandardMaterial({ 
      color: 0xD4AF37, // Gold
      metalness: 0.7,
      roughness: 0.2,
      wireframe: true
    });
    const cube = new THREE.Mesh(geometry, material);
    
    // Roof
    const roofGeo = new THREE.ConeGeometry(2, 1, 4);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, wireframe: true, transparent: true, opacity: 0.5 });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 1.5;
    roof.rotation.y = Math.PI / 4;
    
    const group = new THREE.Group();
    group.add(cube);
    group.add(roof);
    scene.add(group);

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    
    const pointLight = new THREE.PointLight(0xD4AF37, 1);
    pointLight.position.set(5, 5, 5);
    scene.add(pointLight);

    // 6. Animation Loop
    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      
      group.rotation.y += 0.005;
      group.rotation.x = Math.sin(Date.now() * 0.001) * 0.1;

      renderer.render(scene, camera);
    };
    animate();

    // 7. Cleanup
    return () => {
      cancelAnimationFrame(animationId);
      if (mountRef.current) {
        mountRef.current.innerHTML = '';
      }
      geometry.dispose();
      material.dispose();
    };
  }, []);

  return (
    <div ref={mountRef} className="w-full h-full rounded-2xl overflow-hidden cursor-move" />
  );
};

export default ThreeView;