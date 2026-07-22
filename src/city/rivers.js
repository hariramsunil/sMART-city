import * as THREE from 'three';

export class River {
  constructor(scene) {
    this.scene = scene;
    this.mesh = null;
    this.path = [];
  }

  create(points, width = 8) {
    const curve = new THREE.CatmullRomCurve3(points);
    const curvePoints = curve.getPoints(100);
    this.path = curvePoints;

    // Create river geometry along the curve
    const segments = 100;
    const vertices = [];
    const indices = [];
    const uvs = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = curve.getPoint(t);
      const tangent = curve.getTangent(t);
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      const w = width * (0.5 + Math.sin(t * Math.PI * 4) * 0.2);
      
      vertices.push(p.x + normal.x * w, 0.1, p.z + normal.z * w);
      vertices.push(p.x - normal.x * w, 0.1, p.z - normal.z * w);
      
      uvs.push(1, t);
      uvs.push(0, t);

      if (i < segments) {
        const a = i * 2;
        const b = i * 2 + 1;
        const c = (i + 1) * 2;
        const d = (i + 1) * 2 + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor1: { value: new THREE.Color(0x1a6ba0) },
        uColor2: { value: new THREE.Color(0x4a9bc7) },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          pos.y += sin(pos.x * 0.3 + uTime * 0.5) * 0.1;
          pos.y += sin(pos.z * 0.3 + uTime * 0.4) * 0.1;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor1;
        uniform vec3 uColor2;
        varying vec2 vUv;
        void main() {
          vec3 color = mix(uColor1, uColor2, sin(vUv.y * 10.0 + vUv.x * 5.0) * 0.5 + 0.5);
          float alpha = 0.7 + sin(vUv.y * 20.0) * 0.15;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geometry, material);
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

