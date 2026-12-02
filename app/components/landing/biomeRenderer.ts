export const biomeSize = { width: 776, height: 488 };
export const biomeImageUrl = "/images/landing/biome-original-alpha.webp";
const motionMapUrl = "/images/landing/biome-motion-map.png";

export const movement = {
  glass: { durationMs: 6500, width: 0.006, height: 0.010, reflection: 0.06 },
  grass: { durationMs: 4300, angle: 4 },
  vines: { durationMs: 7100, curl: 6.5, drift: 4.5 },
};

const vertexSource = `
  attribute vec2 position;
  varying vec2 uv;

  void main() {
    uv = vec2(position.x + 1.0, 1.0 - position.y) * 0.5;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragmentSource = `
  precision highp float;
  varying vec2 uv;
  uniform sampler2D bioma;
  uniform sampler2D motionMap;
  uniform vec2 size;
  uniform float seconds;
  uniform vec3 periods;
  uniform vec3 glassAmounts;
  uniform float grassAngle;
  uniform vec2 vineAmounts;

  const float tau = 6.28318530718;

  void main() {
    vec2 point = uv * size;
    // Los canales RGB contienen las máscaras graduales de vidrio, pasto y lianas.
    vec3 material = texture2D(motionMap, uv).rgb;
    float ease = smoothstep(0.0, 0.5, seconds);

    // Base de la cápsula en las coordenadas de la imagen recortada.
    vec2 glassAnchor = vec2(362.0, 410.0);
    float breath = sin(tau * seconds / periods.x) * ease;
    vec2 glass = (point - glassAnchor) * glassAmounts.xy * breath;

    float breeze = sin(tau * seconds / periods.y + 0.021 * point.x);
    float bend = tan(radians(grassAngle) * breeze * ease);
    vec2 grass = vec2(55.0 * bend, 0.0);

    float vinePhase = tau * seconds / periods.z + 0.014 * point.x;
    float turn = (point.y - 0.47 * point.x) * 0.065 + vinePhase;
    vec2 vines = ease * vec2(
      vineAmounts.y * sin(vinePhase) + vineAmounts.x * 0.35 * sin(turn),
      vineAmounts.x * 0.55 * cos(turn)
    );

    float vineWeight = material.b * 0.9;
    float grassWeight = material.g * (1.0 - vineWeight);
    float glassWeight = material.r * (1.0 - max(vineWeight, grassWeight));
    vec2 displacement = glass * glassWeight + grass * grassWeight + vines * vineWeight;
    vec2 local = (uv - vec2(0.29, 0.59)) / vec2(0.20, 0.28);
    float zone = 1.0 - smoothstep(0.35, 1.0, length(local));
    vec2 source = uv - (displacement * (1.0 - 0.85 * zone)) / size;
    vec4 color = texture2D(bioma, source);

    // La luz modula el reflejo y conserva el alfa original del recorte.
    color.rgb = clamp(
      color.rgb * (1.0 + breath * glassAmounts.z * glassWeight * 0.52),
      vec3(0.0), vec3(color.a)
    );
    gl_FragColor = color;
  }
`;

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`No se pudo cargar ${url}`));
    image.src = url;
  });
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("No se pudo crear el shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message ?? "No se pudo compilar el shader");
  }
  return shader;
}

export function createBiomeRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;

  const program = gl.createProgram();
  const geometry = gl.createBuffer();
  const textures: WebGLTexture[] = [];
  const shaders: WebGLShader[] = [];

  const dispose = () => {
    textures.forEach(texture => gl.deleteTexture(texture));
    shaders.forEach(shader => gl.deleteShader(shader));
    gl.deleteBuffer(geometry);
    gl.deleteProgram(program);
  };

  const upload = (image: HTMLImageElement, unit: number, alpha: boolean) => {
    const texture = gl.createTexture();
    if (!texture) throw new Error("No se pudo crear la textura");
    textures.push(texture);
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, alpha);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  };

  try {
    if (!program || !geometry) throw new Error("No se pudo inicializar WebGL");
    shaders.push(compile(gl, gl.VERTEX_SHADER, vertexSource));
    shaders.push(compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
    shaders.forEach(shader => gl.attachShader(program, shader));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? "No se pudo enlazar el shader");
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, geometry);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const time = uniform("seconds");
    gl.uniform1i(uniform("bioma"), 0);
    gl.uniform1i(uniform("motionMap"), 1);
    gl.uniform2f(uniform("size"), biomeSize.width, biomeSize.height);
    gl.uniform3f(uniform("periods"), movement.glass.durationMs / 1000, movement.grass.durationMs / 1000, movement.vines.durationMs / 1000);
    gl.uniform3f(uniform("glassAmounts"), movement.glass.width, movement.glass.height, movement.glass.reflection);
    gl.uniform1f(uniform("grassAngle"), movement.grass.angle);
    gl.uniform2f(uniform("vineAmounts"), movement.vines.curl, movement.vines.drift);
    gl.viewport(0, 0, canvas.width, canvas.height);

    return {
      load: async (signal: AbortSignal) => {
        const [image, mask] = await Promise.all([loadImage(biomeImageUrl), loadImage(motionMapUrl)]);
        if (signal.aborted) return;
        upload(image, 0, true);
        upload(mask, 1, false);
        if (gl.getError() !== gl.NO_ERROR) throw new Error("No se pudieron cargar las texturas");
      },
      draw: (seconds: number) => {
        gl.uniform1f(time, seconds);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
