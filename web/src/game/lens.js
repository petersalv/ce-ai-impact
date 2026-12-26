/**
 * The last step of each picture: a little bloom, a shallow depth of field at the edges and one film-like tone.
 * The blur comes from the smaller copies of the picture that the graphics chip makes itself, so it costs one pass.
 */
export function makeLens(T, R) {
  const uniforms = {
      tA: { value: null },
      uBlur: { value: 1 },
      uBloom: { value: 0.5 },
      uPx: { value: new T.Vector2() },
      uNight: { value: 0 },
      uLift: { value: 0 },
    },
    quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `varying vec2 vU;uniform sampler2D tA;uniform float uBlur,uBloom,uNight,uLift;uniform vec2 uPx;
        vec3 soft(vec2 u,float l){vec2 o=uPx*exp2(l)*.75;return (textureLod(tA,u+o,l).rgb+textureLod(tA,u-o,l).rgb+textureLod(tA,u+vec2(o.x,-o.y),l).rgb+textureLod(tA,u+vec2(-o.x,o.y),l).rgb)*.25;}
        float dice(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        void main(){
          float edge=smoothstep(.70,1.,vU.y)*1.05+smoothstep(.2,0.,vU.y)*.75;float l=edge*uBlur*2.1;
          vec3 c=l>.04?soft(vU,l):texture2D(tA,vU).rgb;
          vec3 b=max(soft(vU,3.)-.75,0.)*.45+max(soft(vU,4.5)-.6,0.)*.35+max(soft(vU,6.)-.5,0.)*.3;
          c+=b*uBloom;
          vec2 q=vU-.5;c*=1.-dot(q,q)*(.42+.3*uNight);
          float g=dot(c,vec3(.2126,.7152,.0722));
          c=mix(vec3(g),c,1.08);
          c*=mix(vec3(.93,.99,1.07),vec3(1.035,1.,.95),smoothstep(.02,.5,g));
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb+=(dice(gl_FragCoord.xy)-.5)*.012;
        }`,
      }),
    ),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    sc = new T.Scene();
  quad.frustumCulled = false;
  sc.add(quad);
  let rt = null;
  const size = new T.Vector2();
  return {
    uniforms,
    off() {
      rt?.dispose();
      rt = null;
    },
    render(scene, eye) {
      R.getDrawingBufferSize(size);
      if (!rt || rt.width !== size.x || rt.height !== size.y) {
        rt?.dispose();
        rt = new T.WebGLRenderTarget(size.x, size.y, {
          type: T.HalfFloatType,
          samples: 4,
          generateMipmaps: true,
          minFilter: T.LinearMipmapLinearFilter,
          magFilter: T.LinearFilter,
        });
      }
      uniforms.tA.value = rt.texture;
      uniforms.uPx.value.set(1 / size.x, 1 / size.y);
      R.setRenderTarget(rt);
      R.render(scene, eye);
      R.setRenderTarget(null);
      R.render(sc, cam);
    },
  };
}
