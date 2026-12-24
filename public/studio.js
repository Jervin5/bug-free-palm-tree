import * as T from "./lib/three.module.min.js";
import { RoomEnvironment } from "./lib/room.js";
import { RoundedBoxGeometry } from "./lib/box.js";
export function studio(canvas, exporting = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: exporting,
  });
  renderer.setSize(exporting ? 950 : 820, exporting ? 950 : 820, false);
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-3, 3, 3, -3, 0.01, 70);
  cam.position.set(0, 0.7, 15);
  cam.lookAt(0, 0, 0);
  const room = new RoomEnvironment(),
    gen = new T.PMREMGenerator(renderer),
    env = gen.fromScene(room);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.76;
  room.dispose();
  gen.dispose();
  const light = new T.DirectionalLight(0xfffaf6, 2.2);
  light.position.set(-4, 6, 6);
  scene.add(light);
  const rim = new T.DirectionalLight(0xe6f0ff, 2);
  rim.position.set(5, 3, -4);
  scene.add(rim);
  let pivot,
    art,
    angle = 0,
    tilt = 0,
    pressed = false,
    prev,
    auto = false,
    frame;
  const draw = () => {
    pivot.rotation.y = angle;
    pivot.rotation.x = tilt;
    renderer.render(scene, cam);
  };
  function clear() {
    if (!pivot) return;
    scene.remove(pivot);
    pivot.traverse((x) => {
      if (x.isMesh) {
        x.geometry.dispose();
        x.material.map?.dispose();
        x.material.dispose();
      }
    });
  }
  function load(model, color) {
    clear();
    angle = tilt = 0;
    const put = (p, m, x = 0, y = 0, z = 0) => {
      p.add(m);
      m.position.set(x, y, z);
      return m;
    };
    const group = (p, x, y, z) => put(p, new T.Group(), x, y, z);
    pivot = group(scene);
    art = group(pivot);
    const mat = (color, m = 0.08, r = 0.45) =>
      new T.MeshStandardMaterial({ color, metalness: m, roughness: r });
    const main = mat(color, 0.12, 0.34),
      soft = mat(color, 0, 0.78),
      metal = mat("#bfc5c8", 0.86, 0.21),
      dark = mat("#171922"),
      rubber = mat("#090a12", 0.18, 0.7),
      cream = mat("#f9f4e6"),
      accent = mat("#ff571a"),
      line = mat(new T.Color(color).multiplyScalar(0.57));
    const obj = (p, g, m, x, y, z) => put(p, new T.Mesh(g, m), x, y, z);
    const box = (p, m, x, y, z, w, h, d, r = 0.06) =>
      obj(p, new RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z);
    function cyl(p, m, x, y, z, r, h, along = "y", bottom = r) {
      const o = obj(p, new T.CylinderGeometry(r, bottom, h, 72), m, x, y, z);
      if (along === "x") o.rotation.z = Math.PI / 2;
      if (along === "z") o.rotation.x = Math.PI / 2;
      return o;
    }
    const ring = (p, m, x, y, z, r, b) =>
      obj(p, new T.TorusGeometry(r, b, 28, 96), m, x, y, z);
    function ball(p, m, x, y, z, w, h, d) {
      const q = obj(p, new T.SphereGeometry(1, 72, 48), m, x, y, z);
      q.scale.set(w, h, d);
      return q;
    }
    function text(p, str, x, y, z, w, h, col = "#fff") {
      const cv = document.createElement("canvas");
      cv.width = 512;
      cv.height = 160;
      const c = cv.getContext("2d");
      c.fillStyle = col;
      c.font = "bold 128px Arial";
      c.textAlign = "center";
      c.fillText(str, 256, 123, 498);
      const t = new T.CanvasTexture(cv);
      t.colorSpace = T.SRGBColorSpace;
      return obj(
        p,
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ map: t, transparent: true }),
        x,
        y,
        z,
      );
    }
    if (model === "headphones") {
      art.rotation.set(0.05, -0.63, -0.34, "ZXY");
      art.position.y = -0.14;
      const band = (r, depth, width, start, end, m) => {
        const shape = new T.Shape();
        shape.absarc(0, 0, r, start, end, false);
        shape.absarc(0, 0, r - depth, end, start, true);
        shape.closePath();
        obj(
          art,
          new T.ExtrudeGeometry(shape, {
            depth: width,
            bevelSize: 0.045,
            bevelThickness: 0.045,
            bevelSegments: 6,
            curveSegments: 72,
          }),
          m,
          0,
          0.39,
          -width / 2,
        );
      };
      band(2.1, 0.19, 0.61, -0.16, Math.PI + 0.16, main);
      band(1.89, 0.125, 0.56, 0.25, Math.PI - 0.25, soft);
      for (const sign of [-1, 1]) {
        const a = group(art, sign * 1.89, -0.97, 0);
        a.rotation.z = -sign * 0.17;
        box(a, metal, 0.005 * sign, 1.02, 0, 0.135, 0.98, 0.44);
        box(a, main, 0, 1.32, 0, 0.27, 0.52, 0.685, 0.09);
        box(a, line, 0, 1.14, 0, 0.276, 0.026, 0.69);
        box(a, metal, 0, 0.57, 0, 0.31, 0.48, 0.57, 0.14);
        const e = group(a);
        e.rotation.x = 0.11;
        function disc(m, offset, r, h) {
          const d = cyl(e, m, sign * offset, 0, 0, r, h, "x");
          d.scale.z = 0.875;
          return d;
        }
        disc(rubber, -0.42, 1, 0.25);
        disc(main, -0.21, 1.11, 0.32);
        disc(line, -0.04, 1.075, 0.055);
        disc(main, 0.1, 1.07, 0.27);
        ball(e, main, sign * 0.22, 0, 0, 0.18, 1.06, 0.93);
        const pad = ring(e, soft, -sign * 0.68, 0, 0, 0.825, 0.335);
        pad.rotation.y = Math.PI / 2;
        pad.scale.x = 0.86;
        const seam = ring(e, line, -sign * 0.68, 0, 0, 1.158, 0.009);
        seam.rotation.y = Math.PI / 2;
        seam.scale.x = 0.86;
        for (let i = 0; i < 100; i++) {
          let t = (i * Math.PI) / 50;
          const v = ball(
            e,
            line,
            -sign * 0.69,
            Math.cos(t) * 1.143,
            0.86 * Math.sin(t) * 1.143,
            0.101,
            0.013,
            0.011,
          );
          v.rotation.x = t;
        }
        const medallion = group(e, sign * 0.391, 0, 0);
        medallion.rotation.y = (sign * Math.PI) / 2;
        ring(medallion, line, 0, 0, -0.028, 0.51, 0.014);
        cyl(medallion, main, 0, 0, -0.028, 0.49, 0.064, "z");
        for (let i = 0; i < 3; i++)
          box(
            medallion,
            cream,
            -0.135 + i * 0.135,
            0,
            0.009,
            0.08,
            0.24 + i * 0.085,
            0.018,
            0.01,
          ).rotation.z = -0.34;
        for (let i = 0; i < 5; i++)
          ball(
            e,
            dark,
            0.085 * sign,
            -0.32 + i * 0.072,
            0.89,
            0.022,
            0.023,
            0.032,
          );
        box(e, line, -0.12 * sign, -0.51, 0.84, 0.095, 0.26, 0.107).rotation.x =
          0.44;
      }
    } else if (model === "keyboard") {
      art.rotation.set(0.86, -0.17, -0.29, "ZXY");
      box(art, main, 0, 0, 0, 5.15, 0.47, 2.35, 0.14);
      box(art, dark, 0, 0.235, 0, 4.98, 0.09, 2.16);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 14; j++) {
          if (i === 5 && j >= 4 && j <= 8) continue;
          const space = i === 5 && j === 3,
            x = (j - 6.5 + (space ? 2.5 : 0)) * 0.35,
            z = (i - 2.5) * 0.35;
          box(
            art,
            (i === 0 && j === 0) || (j === 13 && i === 3)
              ? accent
              : j < 2 || i === 0 || j > 11
                ? main
                : cream,
            x,
            0.38,
            z,
            space ? 2.073 : 0.326,
            0.24,
            0.326,
            0.053,
          );
          if (!space)
            text(
              art,
              "1234567890QWERTYUIOPASDFGHJKLZXCVBNM"[(i * 14 + j) % 36],
              x,
              0.503,
              z,
              0.114,
              0.1,
              "#292d39",
            ).rotation.x = -Math.PI / 2;
        }
    } else if (model === "watch") {
      art.rotation.set(0.1, -0.48, -0.34, "ZXY");
      for (let sign of [-1, 1]) {
        box(art, soft, 0, sign * 1.88, -0.2, 1.46, 1.58, 0.36, 0.18);
        for (let i = 0; i < 6; i++)
          box(art, line, 0, sign * (1.52 + i * 0.18), 0.001, 1.21, 0.04, 0.025);
      }
      box(art, metal, 0, 0, 0, 2.64, 3.01, 0.77, 0.38);
      box(art, dark, 0, 0, 0.14, 2.59, 2.97, 0.7, 0.34);
      box(art, rubber, 0, 0, 0.407, 2.45, 2.81, 0.23, 0.115);
      cyl(art, metal, 1.385, 0.47, 0, 0.255, 0.23, "x");
      for (let i = 0; i < 3; i++) {
        const g = obj(
          art,
          new T.TorusGeometry(0.99 - i * 0.18, 0.065, 16, 81, 5.15 - i * 0.63),
          mat(["#ff4e21", "#b4fc37", "#38b4fc"][i]),
          0,
          0.035,
          0.54,
        );
        g.rotation.z = 1.65;
      }
      text(art, "10:08", 0, 0, 0.57, 1.13, 0.46);
    } else if (model === "speaker") {
      art.rotation.set(0.24, -0.43, -0.17, "ZXY");
      box(art, main, 0, 0, 0, 3.95, 3.56, 1.71, 0.56);
      box(art, line, 0, 0, 0.78, 3.63, 3.22, 0.19, 0.09);
      const g = new T.InstancedMesh(
        new T.SphereGeometry(0.036, 8, 5),
        rubber,
        1400,
      );
      let index = 0;
      for (let i = 0; i < 37; i++)
        for (let j = 0; j < 32; j++)
          g.setMatrixAt(
            index++,
            new T.Matrix4().makeTranslation(
              (i - 18) * 0.094,
              (j - 15.5) * 0.096,
              0.871,
            ),
          );
      g.count = index;
      art.add(g);
      box(art, main, 0, -0.03, 0.92, 1.12, 0.5, 0.1);
      text(art, "forma", 0, -0.03, 0.985, 0.87, 0.3);
      for (let i = -1; i <= 1; i++)
        cyl(art, line, i * 0.62, 1.8, 0, 0.182, 0.105);
    } else if (model === "lamp") {
      art.rotation.x = 0.2;
      cyl(art, main, 0, -2, 0, 1.26, 0.23);
      cyl(art, main, 0, -0.74, 0, 0.21, 2.6);
      cyl(art, cream, 0, 0.32, 0, 1.87, 0.16);
      obj(
        art,
        new T.SphereGeometry(2.04, 80, 40, 0, Math.PI * 2, 0, Math.PI / 2),
        main,
        0,
        0.39,
        0,
      );
      cyl(art, main, 0, 0.37, 0, 2.04, 0.12);
    } else if (model === "mouse") {
      art.rotation.set(0.83, -0.4, 0.37, "ZXY");
      ball(art, line, 0, -0.23, 0, 1.44, 0.63, 2.4);
      ball(art, main, 0, 0.02, 0, 1.48, 0.97, 2.4);
      box(art, line, 0, 0.5, -1, 0.023, 1.015, 1.97);
      cyl(art, dark, 0, 0.95, -0.64, 0.33, 0.29, "x");
    } else if (model === "buds") {
      art.rotation.set(0.24, -0.32, -0.16, "ZXY");
      box(art, main, 0, -0.92, 0, 4.1, 2.17, 2.18, 0.83);
      box(art, line, 0, 0.05, 0, 3.85, 0.21, 1.81);
      text(art, "forma", 0, -0.83, 1.11, 1.04, 0.32, "#57534e");
      for (let i of [-1, 1]) {
        const a = group(art, i * 0.93, 1, 0);
        a.rotation.z = i * 0.23;
        box(a, cream, 0, -0.12, 0, 0.58, 1.9, 0.67, 0.27);
        ball(a, cream, 0, 0.29, 0, 0.84, 0.8, 0.76);
        ball(a, dark, i * 0.21, 0.38, 0.71, 0.28, 0.105, 0.05);
      }
    } else {
      art.rotation.set(0.17, -0.38, 0.04, "ZXY");
      box(art, main, 0, 0, 0, 4.64, 2.58, 1.59, 0.41);
      box(art, dark, 0, 0, 0.76, 4.24, 2.14, 0.18);
      text(art, "07:30", 0, 0, 0.87, 3.69, 1.64, "#ffbf8c");
      box(art, line, 0, 1.32, 0, 1.4, 0.14, 0.52);
    }
    draw();
  }
  function spin() {
    if (auto && !pressed) {
      angle += 0.012;
      draw();
    }
    if (auto) frame = requestAnimationFrame(spin);
  }
  canvas.onpointerdown = (e) => {
    pressed = true;
    prev = e;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (pressed) {
      angle += (e.clientX - prev.clientX) * 0.013;
      tilt = Math.max(
        -1,
        Math.min(1, tilt + (e.clientY - prev.clientY) * 0.01),
      );
      prev = e;
      draw();
    }
  };
  canvas.onpointerup = canvas.onpointercancel = () => (pressed = false);
  return {
    load,
    turn: (n) => {
      angle += n;
      draw();
    },
    auto: () => {
      auto = !auto;
      if (auto) spin();
      else cancelAnimationFrame(frame);
      return auto;
    },
    destroy: () => {
      auto = false;
      cancelAnimationFrame(frame);
      clear();
      env.dispose();
      renderer.dispose();
    },
  };
}
