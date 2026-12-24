// Borde de papel con la forma de la costa real del lago. El avance va de 0 (nada) a 1 (toda la pantalla) y se puede recorrer en los dos sentidos.
const VS = 'attribute vec2 a; varying vec2 v; void main(){ v=a*.5+.5; gl_Position=vec4(a,0.,1.); }';
const FS = `precision highp float; varying vec2 v; uniform sampler2D t; uniform vec2 res,tam,foco; uniform float p,sale,zoom; uniform vec3 color;
float costa(vec2 q){ vec2 e=vec2(1.,-1.)/tam*.8; return (texture2D(t,q).r*2.+texture2D(t,q+e).r+texture2D(t,q-e).r+texture2D(t,q+e.yx).r+texture2D(t,q-e.xx).r)/6.*2.-1.; }
float azar(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
float ruido(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(azar(i),azar(i+vec2(1.,0.)),f.x),mix(azar(i+vec2(0.,1.)),azar(i+vec2(1.,1.)),f.x),f.y); }
float quebrada(vec2 q){ float s=0.,a=.42; mat2 m=mat2(.80,.60,-.60,.80); for(int i=0;i<7;i++){ s+=a*ruido(q); q=m*q*2.07+7.3; a*=.62; } return s; }        // entrantes, penínsulas e islitas
void main(){
  float A=res.x/res.y, B=tam.x/tam.y; vec2 k=A>B?vec2(1.,B/A):vec2(A/B,1.); k*=zoom; vec2 c=clamp(foco,k*.5,1.-k*.5);      // la textura cubre la pantalla
  vec2 q=c+(vec2(v.x,1.-v.y)-.5)*k; float s=costa(q);                                                                      // tierra +, agua -
  vec2 z=vec2(v.x*max(A,.9),v.y)*mix(5.6,4.6,step(1.,A))+foco*31.; float n=quebrada(z+vec2(ruido(z*.7),ruido(z*.7+9.))*.9)*.93-.5;
  float T=v.y*.72+.17-s*.13-n*.50; float d=(mix(-.10,1.20,p)-T)*(1.-2.*sale);                                              // lo que falta para que llegue la costa
  float w=fwidth(d)*.75+1e-5, a=smoothstep(-w,w,d); gl_FragColor=vec4(color*a,a); }`;                                      // recorte nítido, sin sombra
export function crearOrilla(lienzo, { src, color = [244, 237, 213], foco = [.5, .5], zoom = .62 } = {}) {
  const gl = lienzo.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true }); if (!gl) return { poner(p) { lienzo.style.background = `rgb(${color})`; lienzo.style.clipPath = `inset(${(1 - p) * 100}% 0 0 0)` }, listo: Promise.resolve(), color() { } };
  gl.getExtension('OES_standard_derivatives'); const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#extension GL_OES_standard_derivatives : enable\n' + FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), u = Object.fromEntries(['p', 'sale', 'res', 'tam', 'foco', 'zoom', 'color'].map(n => [n, U(n)])); let ult = [0, 0], listo = false, tam = [1, 1];
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  const carga = new Promise(r => { const i = new Image(); i.onload = () => { gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); tam = [i.width, i.height]; listo = true; o.poner(...ult); r() }; i.onerror = r; i.src = src });
  const o = {
    listo: carga, color(c) { color = c },
    poner(p, sale = 0) {
      ult = [p, sale]; lienzo.style.visibility = (sale ? p >= 1 : p <= 0) ? 'hidden' : 'visible'; if (!listo) return;
      const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(lienzo.clientWidth * d), h = Math.round(lienzo.clientHeight * d); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h } gl.viewport(0, 0, w, h);
      gl.uniform1f(u.p, p); gl.uniform1f(u.sale, sale); gl.uniform2f(u.res, w, h); gl.uniform2f(u.tam, ...tam); gl.uniform2f(u.foco, ...foco); gl.uniform1f(u.zoom, zoom); gl.uniform3f(u.color, color[0] / 255, color[1] / 255, color[2] / 255); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }; return o;
}
