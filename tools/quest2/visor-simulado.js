// Visor WebXR simulado, usado apenas pelo teste de navegador.
(() => {
  const mat = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const pose = (x, y, z) => ({
    matrix: mat(x, y, z),
    inverse: { matrix: mat(-x, -y, -z) },
    position: { x, y, z, w: 1 },
    orientation: { x: 0, y: 0, z: 0, w: 1 },
  });
  const botao = () => ({ pressed: false, value: 0, touched: false });
  const controle = (handedness) => ({
    handedness,
    targetRayMode: 'tracked-pointer',
    profiles: ['oculus-touch-v2'],
    targetRaySpace: {},
    gripSpace: {},
    gamepad: {
      mapping: 'xr-standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 7 }, botao),
      hapticActuators: [
        {
          pulse: () => {
            window.xrTeste.pulsos++;
            return Promise.resolve(true);
          },
        },
      ],
    },
  });
  window.xrTeste = {
    pulsos: 0,
    modo: null,
    sessao: null,
    esq: controle('left'),
    dir: controle('right'),
    olhar: [0, 0, 0],
  };
  class Camada {
    constructor(s, gl) {
      this.framebuffer = null;
      this.gl = gl;
    }
    get framebufferWidth() {
      return this.gl.drawingBufferWidth;
    }
    get framebufferHeight() {
      return this.gl.drawingBufferHeight;
    }
    getViewport(v) {
      const w = this.framebufferWidth / 2;
      return { x: v.eye === 'left' ? 0 : w, y: 0, width: w, height: this.framebufferHeight };
    }
    static getNativeFramebufferScaleFactor() {
      return 1;
    }
  }
  window.XRWebGLLayer = Camada;
  delete window.XRWebGLBinding;
  class Sessao extends EventTarget {
    constructor(m) {
      super();
      this.mode = m;
      this.inputSources = [window.xrTeste.esq, window.xrTeste.dir];
      this.visibilityState = 'visible';
      this.enabledFeatures = ['local'];
      this.environmentBlendMode = m === 'immersive-ar' ? 'alpha-blend' : 'opaque';
      this.renderState = { depthNear: 0.1, depthFar: 1000, baseLayer: null };
    }
    supportedFrameRates = new Float32Array([72, 90]);
    frameRate = 90;
    async updateTargetFrameRate(hz) {
      if (!this.supportedFrameRates.includes(hz)) throw new RangeError('Taxa indisponível');
      this.frameRate = hz;
    }
    updateRenderState(o) {
      Object.assign(this.renderState, o);
    }
    async requestReferenceSpace() {
      return new EventTarget();
    }
    requestAnimationFrame(f) {
      return window.requestAnimationFrame((t) => {
        const { depthNear: n, depthFar: d } = this.renderState,
          l = this.renderState.baseLayer,
          a = l.framebufferWidth / 2 / l.framebufferHeight,
          k = 1 / Math.tan(0.8);
        const proj = new Float32Array([
            k / a,
            0,
            0,
            0,
            0,
            k,
            0,
            0,
            0,
            0,
            -(d + n) / (d - n),
            -1,
            0,
            0,
            (-2 * d * n) / (d - n),
            0,
          ]),
          [x, y, z] = window.xrTeste.olhar;
        const views = ['left', 'right'].map((eye, i) => ({
          eye,
          projectionMatrix: proj,
          transform: pose(x + (i ? 0.032 : -0.032), y, z),
        }));
        f(t, {
          session: this,
          getViewerPose: () => ({ ...{ transform: pose(x, y, z) }, views }),
          getPose: () => null,
        });
      });
    }
    cancelAnimationFrame(i) {
      window.cancelAnimationFrame(i);
    }
    async end() {
      this.dispatchEvent(Object.assign(new Event('end'), { session: this }));
    }
  }
  Object.defineProperty(navigator, 'xr', {
    configurable: true,
    value: Object.assign(new EventTarget(), {
      isSessionSupported: async () => true,
      requestSession: async (m) => (window.xrTeste.sessao = new Sessao(m)),
    }),
  });
  const gl0 = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) {
    const g = gl0.apply(this, a);
    if (g && a[0] === 'webgl2') g.makeXRCompatible = async () => {};
    return g;
  };
})();
