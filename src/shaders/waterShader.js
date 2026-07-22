export const waterVertexShader = `
  uniform float uTime;
  uniform float uWaveHeight;
  uniform float uWaveFrequency;
  
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    vUv = uv;
    vec3 pos = position;
    
    float wave1 = sin(pos.x * uWaveFrequency + uTime * 0.8) * uWaveHeight;
    float wave2 = sin(pos.z * uWaveFrequency * 1.3 + uTime * 0.6) * uWaveHeight * 0.7;
    float wave3 = sin((pos.x + pos.z) * uWaveFrequency * 0.7 + uTime * 0.5) * uWaveHeight * 0.5;
    
    pos.y += wave1 + wave2 + wave3;
    vElevation = pos.y;
    
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const waterFragmentShader = `
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uSunDirection;
  uniform float uTime;
  
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    vec3 color = mix(uDeepColor, uShallowColor, smoothstep(-0.5, 0.5, vElevation));
    
    // Specular highlight
    vec3 normal = normalize(cross(dFdx(vec3(vUv, vElevation)), dFdy(vec3(vUv, vElevation))));
    float spec = pow(max(0.0, dot(normal, normalize(uSunDirection))), 32.0);
    color += spec * 0.5;
    
    // Foam
    float foam = smoothstep(0.3, 0.5, vElevation);
    color += foam * 0.15;
    
    // Transparency
    float alpha = 0.7 + sin(vUv.x * 20.0 + uTime) * 0.1;
    
    gl_FragColor = vec4(color, alpha);
  }
`;

