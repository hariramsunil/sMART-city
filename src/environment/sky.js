import * as THREE from 'three';

export class SkyDome {
  constructor(scene) {
    this.scene = scene;
    this.dome = null;
  }

  create() {
    const geometry = new THREE.SphereGeometry(900, 32, 32);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uSunPosition: { value: new THREE.Vector3(200, 300, 100) },
        uDayColor: { value: new THREE.Color(0x87ceeb) },
        uSunsetColor: { value: new THREE.Color(0xff6644) },
        uNightColor: { value: new THREE.Color(0x0a0a2e) },
        uCloudColor: { value: new THREE.Color(0xffffff) },
      },
      vertexShader: `
        varying vec3 vPosition;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunPosition;
        uniform vec3 uDayColor;
        uniform vec3 uSunsetColor;
        uniform vec3 uNightColor;
        uniform vec3 uCloudColor;
        varying vec3 vPosition;
        varying vec2 vUv;

        void main() {
          vec3 norm = normalize(vPosition);
          float sunAngle = dot(norm, normalize(uSunPosition));
          
          // Sky gradient
          float heightFactor = norm.y * 0.5 + 0.5;
          vec3 dayGradient = mix(uDayColor, vec3(0.4, 0.6, 1.0), heightFactor);
          vec3 nightGradient = mix(uNightColor, vec3(0.05, 0.05, 0.15), heightFactor);
          
          // Sun influence
          float sunFactor = max(0.0, sunAngle);
          float dayFactor = smoothstep(0.0, 0.3, sunAngle);
          
          vec3 finalColor = mix(nightGradient, dayGradient, dayFactor);
          
          // Sun glow
          if (sunAngle > 0.3) {
            float glow = pow(sunAngle, 16.0) * 2.0;
            finalColor += vec3(1.0, 0.8, 0.4) * glow;
          }
          
          // Sunset colors
          float sunsetFactor = smoothstep(0.0, 0.15, sunAngle) * smoothstep(0.3, 0.15, sunAngle);
          finalColor = mix(finalColor, uSunsetColor, sunsetFactor * 0.5);
          
          gl_FragColor = vec4(finalColor, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
    });

    this.dome = new THREE.Mesh(geometry, material);
    this.dome.position.y = -50;
    this.scene.add(this.dome);

    return this.dome;
  }

  update(sunPosition) {
    if (this.dome && sunPosition) {
      this.dome.material.uniforms.uSunPosition.value.copy(sunPosition);
    }
  }
}

