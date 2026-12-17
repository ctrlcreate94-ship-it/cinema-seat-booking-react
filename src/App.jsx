import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Armchair, ShoppingBag, Ticket, Accessibility, Sparkles, X, RotateCcw, RotateCw, Box } from 'lucide-react';
import * as THREE from 'three';

const ROWS = ['L','K','J','H','G','F','E','D','C','B','A'];
const SOLD = new Set(['L-4','L-5','K-12','K-13','J-17','J-18','H-9','H-10','G-7','G-8','F-19','F-20','E-11','E-12','D-3','D-4','C-17','C-18','B-8','B-9','A-14','A-15']);
const LOVE = new Set(['L-7','L-8','K-12','K-13','J-17','J-18','H-9','H-10','G-7','G-8','E-11','E-12','D-3','D-4','C-17','C-18','B-8','B-9','A-14','A-15']);
const PRICE = { standard: 145, love: 290, accessible: 145 };
const seatCoordinates = id => {
  if (!id) return null;
  const [row, rawNum] = id.split('-');
  const rowIndex = ROWS.indexOf(row);
  const num = Number(rawNum);
  const count = row === 'A' ? 24 : 22;
  let x = (num - (count + 1) / 2) * 1.05;
  const aisleSeats = row === 'A' ? [7, 17] : [6, 16];
  if (num >= aisleSeats[0]) x += .6;
  if (num >= aisleSeats[1]) x += .6;
  return { x, y: (ROWS.length - 1 - rowIndex) * .38, z: 9.2 - rowIndex * 1.82 };
};

function Seat({ row, num, selected, onToggle }) {
  const id = `${row}-${num}`;
  const sold = SOLD.has(id);
  const love = LOVE.has(id) && !sold;
  const accessible = row === 'G' && [20,21].includes(num);
  const type = accessible ? 'accessible' : love ? 'love' : 'standard';
  if (sold) return <span className="seat sold" aria-label={`${row}${num}, unavailable`}><span className="seat-back"/><span className="seat-cushion"/></span>;
  return <button className={`seat ${type} ${selected ? 'selected' : ''}`} onClick={() => onToggle(id, type)} aria-label={`${row}${num}, ${type}, ${selected ? 'selected' : 'available'}`} title={`${row}${num} · ${type}`}>
    <span className="seat-back"/><span className="seat-cushion"/>
    {accessible && <Accessibility size={12} strokeWidth={2.3} />}
    {love && <span className="love-mark"><i /><i /></span>}
  </button>;
}

function CinemaScene({ selected, onToggle, viewAngle, seatPOV, povSeat }) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const hoveredRef = useRef(null);
  const toggleRef = useRef(onToggle);
  const selectedRef = useRef(selected);
  const angleRef = useRef(viewAngle);
  const povRef = useRef(seatPOV);
  toggleRef.current = onToggle;
  selectedRef.current = selected;
  angleRef.current = viewAngle;
  povRef.current = seatPOV;

  useEffect(() => {
    const root = mountRef.current;
    if (!root) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#09090d');
    scene.fog = new THREE.Fog('#09090d', 27, 65);
    const camera = new THREE.PerspectiveCamera(52, 1, .1, 110);
    camera.position.set(0, 27, 16);
    const currentLookAt = new THREE.Vector3(0, 6, -4);
    camera.lookAt(currentLookAt);
    const cameraTarget = { position: new THREE.Vector3(0, 27, 16), lookAt: new THREE.Vector3(0, 6, -4), fov: 52 };
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); }
    catch { root.dataset.webgl = 'unsupported'; return undefined; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    root.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x9daac4, 0x160c12, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffd5c2, 3.2);
    keyLight.position.set(-8, 17, 9); keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024); scene.add(keyLight);
    const screenLight = new THREE.PointLight(0x8ebcff, 90, 32, 2);
    screenLight.position.set(0, 8, -10); scene.add(screenLight);
    const animatedLights = [];
    for (const side of [-1, 1]) {
      const glow = new THREE.PointLight(side < 0 ? 0x315dff : 0x9b204c, 42, 28, 2);
      glow.position.set(side * 12, 5, 2); scene.add(glow); animatedLights.push({ light: glow, base: 42, phase: side * .8 });
    }
    const aisleGlow = new THREE.PointLight(0xff3b19, 58, 36, 2);
    aisleGlow.position.set(0, 1.1, -12.6); scene.add(aisleGlow); animatedLights.push({ light: aisleGlow, base: 58, phase: 0 });

    const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .72, metalness: .08, ...extra });
    const floorMat = mat('#151216', { roughness: .94 });
    const wallMat = mat('#21191d', { roughness: .9 });
    const railMat = mat('#5b4545', { metalness: .38, roughness: .4 });
    const riserMat = mat('#292329', { roughness: .88 });
    const baseFloor = new THREE.Mesh(new THREE.PlaneGeometry(48, 54), floorMat);
    baseFloor.rotation.x = -Math.PI / 2; baseFloor.position.set(0, -.12, 3); baseFloor.receiveShadow = true; scene.add(baseFloor);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(46, 13, .5), wallMat);
    backWall.position.set(0, 6, -19); scene.add(backWall);
    const aisleMat = mat('#272025');
    const aisleStrips = [];
    for (const x of [-13.4, 13.4]) {
      const aisle = new THREE.Mesh(new THREE.BoxGeometry(1.15, .06, 25), aisleMat);
      aisle.position.set(x, .02, 2); scene.add(aisle);
      const stripMaterial = mat('#ff623f', { emissive: '#dc2818', emissiveIntensity: .62 });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(.04, .025, 24), stripMaterial);
      strip.position.set(x + (x < 0 ? .43 : -.43), .07, 2); scene.add(strip);
      aisleStrips.push(stripMaterial);
    }

    const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(25, 11.3, .65), mat('#09090c', { metalness: .45, roughness: .35 }));
    screenFrame.position.set(0, 8, -16.2); scene.add(screenFrame);
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 420;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 1024, 420);
    gradient.addColorStop(0, '#250608'); gradient.addColorStop(.5, '#791017'); gradient.addColorStop(1, '#b93021');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1024, 420);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.arc(770, 170, 170, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f0e8e4'; ctx.font = '500 30px Arial'; ctx.letterSpacing = '14px'; ctx.fillText('EXCLUSIVE IMAX PRESENTATION', 62, 118);
    ctx.fillStyle = '#fff'; ctx.font = '900 78px Arial'; ctx.letterSpacing = '4px'; ctx.fillText('AVENGERS', 62, 244);
    ctx.fillStyle = '#f1b5a5'; ctx.font = '700 45px Arial'; ctx.fillText('DOOMSDAY', 66, 310);
    ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = '20px Arial'; ctx.fillText('THU 17 DECEMBER  ·  1:00 PM', 68, 365);
    const screenTexture = new THREE.CanvasTexture(canvas); screenTexture.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(24.35, 10.65), new THREE.MeshBasicMaterial({ map: screenTexture }));
    screen.position.set(0, 8, -15.82); scene.add(screen);
    const stage = new THREE.Mesh(new THREE.BoxGeometry(26, .35, 1.2), mat('#343039'));
    stage.position.set(0, .15, -15.4); scene.add(stage);
    const screenTrim = new THREE.Mesh(new THREE.BoxGeometry(25, .08, .08), mat('#bf5366', { emissive: '#8d1838', emissiveIntensity: .4 }));
    screenTrim.position.set(0, 2.25, -15.72); scene.add(screenTrim);

    const seatMaterials = {
      standard: mat('#403e44', { roughness: .5 }),
      love: mat('#59404a', { roughness: .5 }),
      accessible: mat('#776744', { roughness: .55 }),
      sold: mat('#38343a', { roughness: .65 }),
      selected: mat('#e3b454', { emissive: '#9a6416', emissiveIntensity: .65, roughness: .4 }),
      hover: mat('#b98c3f', { emissive: '#80520e', emissiveIntensity: .42, roughness: .42 }),
    };
    const chairParts = [];
    const clickable = [];
    const box = new THREE.BoxGeometry(1, 1, 1);
    const seatHitTargetGeometry = new THREE.BoxGeometry(1, 1, 1);
    const seatHitTargetMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });
    const addPart = (group, id, material, size, pos, clickablePart = false) => {
      const mesh = new THREE.Mesh(box, material); mesh.scale.set(...size); mesh.position.set(...pos);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.seatId = id; mesh.userData.seatType = group.userData.type;
      group.add(mesh); chairParts.push({ mesh, id, material }); if (clickablePart) clickable.push(mesh);
    };
    const rows = ['L','K','J','H','G','F','E','D','C','B','A'];
    rows.forEach((row, rowIndex) => {
      const count = row === 'A' ? 24 : 22;
      const z = 9.2 - rowIndex * 1.82;
      const rowElevation = (rows.length - 1 - rowIndex) * .38;
      const platform = new THREE.Mesh(new THREE.BoxGeometry(27, .18, 1.7), riserMat);
      platform.position.set(0, rowElevation - .1, z); platform.receiveShadow = true; scene.add(platform);
      if (rowIndex < rows.length - 1) {
        const riser = new THREE.Mesh(new THREE.BoxGeometry(27, .38, .12), railMat);
        riser.position.set(0, rowElevation - .19, z - .85); riser.receiveShadow = true; scene.add(riser);
      }
      for (let num = 1; num <= count; num++) {
        const id = `${row}-${num}`;
        const sold = SOLD.has(id);
        const love = LOVE.has(id) && !sold;
        const accessible = row === 'G' && [20, 21].includes(num);
        const type = accessible ? 'accessible' : love ? 'love' : 'standard';
        const normalMaterial = seatMaterials[sold ? 'sold' : type];
        const group = new THREE.Group();
        let x = (num - (count + 1) / 2) * 1.05;
        const aisleSeats = row === 'A' ? [7, 17] : [6, 16];
        if (num >= aisleSeats[0]) x += .6;
        if (num >= aisleSeats[1]) x += .6;
        group.position.set(x, rowElevation, z);
        group.userData = { seatId: id, type, sold };
        const width = love ? .96 : .84;
        addPart(group, id, normalMaterial, [width, .2, .98], [0, .64, 0], true);
        addPart(group, id, normalMaterial, [width, 1.2, .18], [0, 1.23, .34], true);
        addPart(group, id, normalMaterial, [.16, .32, .82], [-width * .57, .77, -.03], true);
        addPart(group, id, normalMaterial, [.16, .32, .82], [width * .57, .77, -.03], true);
        addPart(group, id, mat('#51434a', { metalness: .45, roughness: .38 }), [.09, .54, .1], [-.22, .3, .08]);
        addPart(group, id, mat('#51434a', { metalness: .45, roughness: .38 }), [.09, .54, .1], [.22, .3, .08]);
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(.075, .07, .075, 12), mat('#19191d', { metalness: .45 }));
        cup.rotation.x = Math.PI / 2; cup.position.set(width * .57, .91, -.15); group.add(cup);
        const hitTarget = new THREE.Mesh(seatHitTargetGeometry, seatHitTargetMaterial);
        hitTarget.scale.set(.98, 1.65, 1.4);
        hitTarget.position.set(0, .82, .05);
        hitTarget.userData.seatId = id;
        hitTarget.userData.seatType = type;
        group.add(hitTarget);
        clickable.push(hitTarget);
        scene.add(group);
      }
    });
    sceneRef.current = { scene, camera, renderer, clickable, chairParts, seatMaterials, screenTexture, mount: root, cameraTarget, currentLookAt, animatedLights, aisleStrips };
    const raycaster = new THREE.Raycaster(); const pointer = new THREE.Vector2();
    const setHoveredSeat = id => {
      const previous = hoveredRef.current;
      if (previous === id) return;
      for (const part of chairParts) {
        if (part.id === previous) part.mesh.material = selectedRef.current[previous] ? seatMaterials.selected : part.material;
        if (part.id === id) part.mesh.material = selectedRef.current[id] ? seatMaterials.selected : seatMaterials.hover;
      }
      hoveredRef.current = id;
    };
    const onPointerMove = event => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(clickable, false)[0];
      const id = hit && !SOLD.has(hit.object.userData.seatId) ? hit.object.userData.seatId : null;
      renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
      setHoveredSeat(id);
    };
    const onPointerLeave = () => {
      renderer.domElement.style.cursor = 'grab';
      setHoveredSeat(null);
    };
    const onClick = event => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(clickable, false)[0];
      const id = hit?.object.userData.seatId;
      if (id && !SOLD.has(id)) toggleRef.current(id, hit.object.userData.seatType);
    };
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('click', onClick);
    const resize = new ResizeObserver(() => {
      const { width, height } = root.getBoundingClientRect(); if (!width || !height) return;
      camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false);
    });
    resize.observe(root);
    let frame;
    let previousTime = 0;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = time => {
      const delta = previousTime ? Math.min((time - previousTime) / 1000, .05) : .016;
      previousTime = time;
      const easing = 1 - Math.exp(-delta * (reduceMotion ? 14 : 3.4));
      camera.position.lerp(cameraTarget.position, easing);
      currentLookAt.lerp(cameraTarget.lookAt, easing);
      camera.fov = THREE.MathUtils.lerp(camera.fov, cameraTarget.fov, easing);
      camera.lookAt(currentLookAt);
      camera.updateProjectionMatrix();
      const idleOrbit = reduceMotion || povRef.current ? 0 : Math.sin(time * .0002) * .8;
      scene.rotation.y = THREE.MathUtils.degToRad((povRef.current ? 0 : angleRef.current) + idleOrbit);
      const breathing = reduceMotion ? 0 : Math.sin(time * .0014);
      screenLight.intensity = 88 + breathing * 5;
      animatedLights.forEach(({ light, base, phase }) => { light.intensity = base + (reduceMotion ? 0 : Math.sin(time * .0018 + phase) * 8); });
      aisleStrips.forEach((material, index) => { material.emissiveIntensity = .56 + (reduceMotion ? 0 : .2 * Math.sin(time * .0022 + index)); });
      seatMaterials.selected.emissiveIntensity = .5 + (reduceMotion ? 0 : .24 * (Math.sin(time * .004) * .5 + .5));
      renderer.render(scene, camera); frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame); resize.disconnect(); renderer.domElement.removeEventListener('pointermove', onPointerMove); renderer.domElement.removeEventListener('pointerleave', onPointerLeave); renderer.domElement.removeEventListener('click', onClick);
      renderer.dispose(); screenTexture.dispose(); root.replaceChildren(); sceneRef.current = null; hoveredRef.current = null;
    };
  }, []);

  useEffect(() => {
    const data = sceneRef.current; if (!data) return;
    for (const { mesh, id, material } of data.chairParts) mesh.material = selected[id] ? data.seatMaterials.selected : hoveredRef.current === id ? data.seatMaterials.hover : material;
  }, [selected]);
  useEffect(() => {
    const data = sceneRef.current;
    if (!data) return;
    const { camera, cameraTarget } = data;
    if (!seatPOV || !povSeat) {
      cameraTarget.fov = 52;
      cameraTarget.position.set(0, 27, 16);
      cameraTarget.lookAt.set(0, 6, -4);
    } else {
      const point = seatCoordinates(povSeat);
      const target = new THREE.Vector3(0, 7.5, -15.55);
      cameraTarget.position.set(point.x, point.y + 1.66, point.z - .08);
      const distance = cameraTarget.position.distanceTo(target);
      const horizontalFov = 2 * Math.atan(24.35 / (2 * distance));
      cameraTarget.fov = THREE.MathUtils.clamp(2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(horizontalFov / 2) / camera.aspect)), 48, 84);
      cameraTarget.lookAt.copy(target);
    }
  }, [seatPOV, povSeat]);
  return <div className="cinema-scene" ref={mountRef} role="img" aria-label="Interactive 3D cinema auditorium. Select a lit seat to book it."/>;
}

function App() {
  const [selected, setSelected] = useState({});
  const [details, setDetails] = useState(false);
  const [notice, setNotice] = useState(false);
  const [viewMode, setViewMode] = useState(() => window.matchMedia('(max-width: 700px)').matches ? '2d' : '3d');
  const [viewAngle, setViewAngle] = useState(0);
  const [seatPOV, setSeatPOV] = useState(false);
  const selectedIds = Object.keys(selected);
  const povSeat = selectedIds[selectedIds.length - 1];
  const total = useMemo(() => Object.values(selected).reduce((sum, type) => sum + PRICE[type], 0), [selected]);
  const toggleSeat = (id, type) => {
    if (selected[id] && selectedIds.length === 1) setSeatPOV(false);
    setSelected(current => {
      const next = { ...current };
      if (next[id]) delete next[id]; else next[id] = type;
      return next;
    });
  };
  const book = () => { if (selectedIds.length) setNotice(true); else document.querySelector(viewMode === '3d' ? '.cinema-scene' : '.seat-map')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };

  return <main className="page-shell">
    <header className="topbar">
      <button className="back-button" onClick={() => setNotice(true)} aria-label="Go back"><ArrowLeft size={17} /> <span>Back</span></button>
      <a className="brand" href="#top" aria-label="myCinima home"><span className="brand-mark">myCinima</span><span className="brand-copy"><b>SCREEN YOUR NIGHT</b><small>GREAT MOMENTS, BIGGER</small></span></a>
      <button className="icon-button" aria-label="Booking bag" onClick={book}><ShoppingBag size={19}/><span className="bag-count">{selectedIds.length}</span></button>
    </header>

    <section className="film-bar" id="top">
      <div className="film-info"><div className="eyebrow"><span className="live-dot"/> YOUR CINEMA NIGHT</div><h1>Avengers: Doomsday</h1><p>Thu 17 Dec <span className="meta-dot">·</span> 1:00 PM <span className="meta-dot">·</span> IMAX with Laser</p></div>
      <button className="total-card" onClick={book}><span className="total-icon"><ShoppingBag size={19}/></span><span><small>YOUR TOTAL</small><strong>R {total.toFixed(2)}</strong></span><span className="total-arrow">↗</span></button>
      <button className={`details-button ${details ? 'expanded' : ''}`} onClick={() => setDetails(!details)}>{details ? 'Hide details' : 'Show details'} <ChevronDown size={16}/></button>
      {details && <div className="details-panel"><span><Ticket size={15}/> 2h 36m</span><span>English · 16 V</span><span><Sparkles size={15}/> Premium large format</span></div>}
    </section>

    <section className="booking-section">
      <div className="section-heading"><div><div className="eyebrow">THE PERFECT VIEW</div><h2>Choose your seats<span>.</span></h2></div><div className="step-indicator"><span className="step-active">01</span><i/>02 <small>SEATS</small></div></div>
      <div className={`theatre-wrap ${viewMode === '3d' ? 'is-3d' : 'is-2d'}`}>
        <div className="view-controls"><span className="view-label"><Box size={14}/><span>SEATING VIEW<small>{viewMode === '3d' ? 'Hover to preview · Click to select' : 'Tap seats · Swipe for more'}</small></span></span><div className="view-actions"><button className={`view-toggle ${viewMode === '3d' ? 'active' : ''}`} onClick={() => { setViewMode('3d'); setSeatPOV(false); }} aria-pressed={viewMode === '3d'}>3D</button><button className={`view-toggle ${viewMode === '2d' ? 'active' : ''}`} onClick={() => { setViewMode('2d'); setSeatPOV(false); }} aria-pressed={viewMode === '2d'}>2D</button>{viewMode === '3d' && <><i className="view-divider"/><button className={`view-toggle pov-toggle ${seatPOV ? 'active' : ''}`} onClick={() => setSeatPOV(!seatPOV)} disabled={!seatPOV && !selectedIds.length} aria-pressed={seatPOV}>{seatPOV ? 'OVERVIEW' : 'SITTING POV'}</button><i className="view-divider"/><button className="orbit-button" onClick={() => setViewAngle(angle => Math.max(-24, angle - 8))} aria-label="Rotate seating view left" disabled={seatPOV || viewAngle <= -24}><RotateCcw size={14}/></button><button className="orbit-button" onClick={() => setViewAngle(angle => Math.min(24, angle + 8))} aria-label="Rotate seating view right" disabled={seatPOV || viewAngle >= 24}><RotateCw size={14}/></button></>}</div></div>
        <div className="seat-stage">
        {viewMode === '3d' ? <CinemaScene selected={selected} onToggle={toggleSeat} viewAngle={viewAngle} seatPOV={seatPOV} povSeat={povSeat}/> : <>
        <div className="screen-area"><div className="screen-label">SCREEN</div><div className="screen"><span/></div><div className="screen-glow"/></div>
        <div className="seat-map" aria-label="Interactive cinema seat map">
          {ROWS.map((row, rowIndex) => <div className={`seat-row ${row === 'G' ? 'aisle-before' : ''} ${row === 'A' ? 'front-row' : ''}`} key={row} style={{ '--row-depth': `${rowIndex * 5}px`, '--row-scale': 0.8 + rowIndex * 0.02 }}>
            <span className="row-label">{row}</span>
            <div className="seat-group">
              {Array.from({ length: row === 'A' ? 24 : 22 }, (_, i) => {
                const num = row === 'A' ? i + 1 : i + 1;
                const leftAisle = row === 'A' && num === 1;
                const midAisle = (row === 'A' ? [7, 17] : [6, 16]).includes(num);
                const rightAisle = row === 'A' && num === 22;
                return <span className={`seat-slot ${leftAisle ? 'wide-left' : ''} ${midAisle ? 'aisle' : ''} ${rightAisle ? 'aisle' : ''}`} key={num}><Seat row={row} num={num} selected={!!selected[`${row}-${num}`]} onToggle={toggleSeat}/></span>;
              })}
            </div><span className="row-label">{row}</span>
          </div>)}
          <div className="map-caption"><span>BACK OF THEATRE</span><span>FRONT ROW</span></div>
        </div>
        <div className="legend"><span><i className="legend-seat available"/> Available</span><span><i className="legend-seat sold-legend"/> Unavailable</span><span><i className="legend-seat love-legend">♥</i> Love nest</span><span><i className="legend-seat selected-legend"/> Selected</span></div>
        </>}
        </div>
      </div>
      <div className="seat-types"><div className="type-card"><i className="type-icon standard-icon"><Armchair size={17}/></i><div><b>Standard</b><small>R 145 <span>/ seat</span></small></div></div><div className="type-card"><i className="type-icon love-icon"><span>♥</span></i><div><b>Love nest</b><small>R 290 <span>/ pair</span></small></div></div><div className="type-card"><i className="type-icon access-icon"><Accessibility size={19}/></i><div><b>Accessible</b><small>R 145 <span>/ seat</span></small></div></div></div>
      <div className="bottom-bar"><div className="selection-summary"><span className="summary-count">{String(selectedIds.length).padStart(2,'0')}</span><span>{selectedIds.length ? `Seat${selectedIds.length === 1 ? '' : 's'} selected` : 'Select your seats'}<small>{selectedIds.length ? selectedIds.sort().join(' · ') : 'Tap a seat to get started'}</small></span></div><button className="continue-button" onClick={book}>Continue <span>→</span></button></div>
    </section>
    {notice && <div className="modal-backdrop" onClick={() => setNotice(false)}><div className="notice-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setNotice(false)}><X size={18}/></button><div className="modal-symbol"><Ticket size={22}/></div><h3>{selectedIds.length ? 'Seats saved for checkout' : 'Your cinema night'}</h3><p>{selectedIds.length ? `You selected ${selectedIds.length} seat${selectedIds.length === 1 ? '' : 's'} for R ${total.toFixed(2)}. Connect your checkout to complete the booking.` : 'Choose one or more available seats to see your total and continue.'}</p><button className="modal-action" onClick={() => setNotice(false)}>{selectedIds.length ? 'Got it' : 'Choose seats'}</button></div></div>}
  </main>;
}

export default App;
