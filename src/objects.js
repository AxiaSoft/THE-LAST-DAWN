import * as T from "three";
export function schoolObjects(g) {
  const materials = {};
  const box = (p, w, h, d, c, x = 0, y = 0, z = 0) => {
    const m = (materials[c] ??= new T.MeshStandardMaterial({
      color: c,
      roughness: 0.85,
    }));
    const v = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    v.position.set(x, y, z);
    v.castShadow = true;
    v.receiveShadow = true;
    p.add(v);
    return v;
  };
  const ledger = new T.Group();
  box(ledger, 0.315, 0.039, 0.2, 0x433d36);
  box(ledger, 0.303, 0.005, 0.15, 0xbab09a, 0, 0.023, -0.009);
  for (const x of [-0.072, 0.072]) {
    const hub = new T.Mesh(
      new T.TorusGeometry(0.023, 0.006, 6, 18),
      new T.MeshStandardMaterial({ color: 0x5c5448 }),
    );
    hub.rotation.x = -Math.PI / 2;
    hub.position.set(x, 0.03, 0.013);
    ledger.add(hub);
  }
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 164;
  const x = c.getContext("2d");
  x.fillStyle = "#c7b68f";
  x.fillRect(0, 0, 384, 164);
  x.strokeStyle = "#6c6957";
  x.lineWidth = 4;
  x.strokeRect(8, 8, 368, 148);
  x.textAlign = "center";
  x.fillStyle = "#46493e";
  x.font = "42px Tahoma";
  x.fillText("روی دیگر نوار", 192, 77);
  x.font = "23px serif";
  x.fillText("SIDE B   /   60 MIN", 192, 122);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const lab = new T.Mesh(
    new T.PlaneGeometry(0.242, 0.068),
    new T.MeshStandardMaterial({ map: tex }),
  );
  lab.rotation.x = -Math.PI / 2;
  lab.position.set(0, 0.029, -0.058);
  ledger.add(lab);
  ledger.position.copy(g.city.letter.position);
  g.city.letter.visible = false;
  g.city.letter = ledger;
  g.scene.add(ledger);
  const key = new T.Group();
  const ring = new T.Mesh(
    new T.TorusGeometry(0.012, 0.0025, 8, 16),
    new T.MeshStandardMaterial({
      color: 0xba9b6e,
      metalness: 0.52,
      roughness: 0.55,
    }),
  );
  key.add(ring);
  box(key, 0.005, 0.035, 0.004, 0xb79864, 0, -0.023, 0);
  box(key, 0.014, 0.005, 0.004, 0xb79864, 0.005, -0.038, 0);
  key.position.set(0.015, 0.031, 0.109);
  g.cast.people.Nika.model.getObjectByName("Chest").add(key);
  const paper = new T.Group();
  const pts = [
    [-0.09, 0, 0],
    [0.09, 0, 0],
    [0, -0.029, 0.032],
    [0, -0.029, -0.032],
    [-0.033, 0.039, 0],
    [0.03, 0.039, 0],
  ];
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts.flat(), 3));
  geo.setIndex([
    0, 1, 2, 1, 0, 3, 2, 4, 0, 2, 1, 5, 3, 0, 4, 3, 5, 1, 4, 2, 5, 4, 5, 3,
  ]);
  geo.computeVertexNormals();
  paper.add(
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color: 0xc9ac77, side: T.DoubleSide }),
    ),
  );
  paper.position.set(0, -0.067, 0.039);
  g.cast.people.Sami.model.getObjectByName("RightHand").add(paper);
  g.props = { ledger, key, paper };
}
