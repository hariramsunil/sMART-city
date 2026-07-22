import * as THREE from 'three';

export class Ocean {
  constructor(scene) {
    this.scene = scene;
    this.mesh = null;
  }

  create(x, z, width, depth) {
    const geometry = new THREE.PlaneGeometry(width, depth, 64, 64);
    geometry.rotateX(-Math.PI / 2);

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0x1a6ba0) },
        uShallowColor: { value: new THREE.Color(0x4a9bc7) },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying float vHeight;

        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave1 = sin(pos.x * 0.05 + uTime * 0.8) * 0.3;
          float wave2 = sin(pos.z * 0.07 + uTime * 0.6) * 0.2;
          float wave3 = sin((pos.x + pos.z) * 0.03 + uTime * 0.5) * 0.15;
          pos.y += wave1 + wave2 + wave3;
          vHeight = pos.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform vec3 uShallowColor;
        varying vec2 vUv;
        varying float vHeight;

        void main() {
          vec3 color = mix(uShallowColor, uColor, smoothstep(-0.3, 0.3, vHeight));
          float foam = smoothstep(0.2, 0.4, vHeight);
          color += foam * 0.1;
          float spec = pow(max(0.0, vHeight), 8.0) * 0.3;
          color += spec;
          gl_FragColor = vec4(color, 0.85);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.set(x, 0.2, z);
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);

    return this.mesh;
  }

  update(time) {
    if (this.mesh) {
      this.mesh.material.uniforms.uTime.value = time;
    }
  }
}

