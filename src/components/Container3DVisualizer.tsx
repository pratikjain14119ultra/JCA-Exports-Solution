// GlobalTradeOS - SpatialLogisticsContext
// Sovereign 3D Container Stuffing & Physics Visualizer with Three.js
// Interactive 3D Orbit, Layer Slicing, CoG 3D Vectors, Axle Balancer, and Master Carton Optimizer

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Box,
  Layers,
  Scale,
  Compass,
  AlertTriangle,
  Lock,
  Maximize2,
  Minimize2,
  RefreshCw,
  Zap,
  Sliders,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { ContainerType, PackedBox, Product, StuffingTelemetry } from '../types';

interface Container3DVisualizerProps {
  products: Product[];
  onOpenQuotation?: (items: { product: Product; quantityCartons: number }[]) => void;
}

export const Container3DVisualizer: React.FC<Container3DVisualizerProps> = ({ products, onOpenQuotation }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const boxesGroupRef = useRef<THREE.Group | null>(null);
  const containerWireframeRef = useRef<THREE.LineSegments | null>(null);
  const cogSphereRef = useRef<THREE.Mesh | null>(null);

  const [containerType, setContainerType] = useState<ContainerType>('40HC');
  const [quantities, setQuantities] = useState<Record<string, number>>({
    'prod-01': 1400,
    'prod-02': 400,
    'prod-03': 150,
  });
  const [telemetry, setTelemetry] = useState<StuffingTelemetry | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [layerFilter, setLayerFilter] = useState<number>(0); // 0 = all layers
  const [maxLayers, setMaxLayers] = useState<number>(1);
  const [showWireframeOnly, setShowWireframeOnly] = useState(false);
  const [showCoGMarker, setShowCoGMarker] = useState(true);

  // Master Carton Optimizer State
  const [showOptimizerModal, setShowOptimizerModal] = useState(false);
  const [optLength, setOptLength] = useState(60);
  const [optWidth, setOptWidth] = useState(60);
  const [optHeight, setOptHeight] = useState(1);
  const [optTargetPcs, setOptTargetPcs] = useState(4);
  const [optResult, setOptResult] = useState<any>(null);

  // Fetch 3D Stuffing computation from sovereign server
  const fetchStuffingPlan = async () => {
    setIsLoading(true);
    try {
      const itemsPayload = Object.entries(quantities).map(([productId, quantityCartons]) => ({
        productId,
        quantityCartons,
      }));

      const res = await fetch('/api/spatial/stuffing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          containerType,
          items: itemsPayload,
          containerNumber: 'MSCU7821940',
          sealNumber: 'SL-IND-89102',
        }),
      });
      const data: StuffingTelemetry = await res.json();
      setTelemetry(data);

      const maxL = data.packedBoxes.reduce((max, b) => Math.max(max, b.layer), 1);
      setMaxLayers(maxL);
    } catch (err) {
      console.error('Failed to compute 3D stuffing:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStuffingPlan();
  }, [containerType, quantities]);

  // Master carton optimizer runner
  const runCartonOptimizer = async () => {
    try {
      const res = await fetch('/api/spatial/optimize-carton', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pieceLengthCm: optLength,
          pieceWidthCm: optWidth,
          pieceHeightCm: optHeight,
          targetPiecesPerCarton: optTargetPcs,
        }),
      });
      const data = await res.json();
      setOptResult(data);
    } catch (err) {
      console.error('Optimizer error:', err);
    }
  };

  // Initialize Three.js 3D Canvas
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight || 520;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712); // slate-950
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 10000);
    camera.position.set(1600, 1200, 1800);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight1.position.set(1500, 2500, 1500);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x60a5fa, 0.5); // subtle blue fill
    dirLight2.position.set(-1500, -1000, -1500);
    scene.add(dirLight2);

    // Grid Floor
    const grid = new THREE.GridHelper(3000, 60, 0x1e293b, 0x0f172a);
    grid.position.y = -5;
    scene.add(grid);

    // Boxes Group
    const boxesGroup = new THREE.Group();
    scene.add(boxesGroup);
    boxesGroupRef.current = boxesGroup;

    // Orbit Controls Simulation via Mouse Drag
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let spherical = { radius: 2400, theta: 0.8, phi: 1.1 };

    const updateCameraPosition = () => {
      camera.position.x = spherical.radius * Math.sin(spherical.phi) * Math.sin(spherical.theta);
      camera.position.y = spherical.radius * Math.cos(spherical.phi);
      camera.position.z = spherical.radius * Math.sin(spherical.phi) * Math.cos(spherical.theta);
      camera.lookAt(600, 120, 120); // Center around container middle
    };
    updateCameraPosition();

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;

      spherical.theta += deltaX * 0.005;
      spherical.phi = Math.max(0.1, Math.min(Math.PI / 2 - 0.05, spherical.phi - deltaY * 0.005));

      updateCameraPosition();
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      spherical.radius = Math.max(600, Math.min(4500, spherical.radius + e.deltaY * 1.5));
      updateCameraPosition();
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('wheel', onWheel, { passive: false });

    // Render loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight || 520;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Update 3D Scene when Telemetry or Layer Filter changes
  useEffect(() => {
    if (!sceneRef.current || !boxesGroupRef.current || !telemetry) return;
    const scene = sceneRef.current;
    const boxesGroup = boxesGroupRef.current;

    // Clear previous boxes
    while (boxesGroup.children.length > 0) {
      const obj = boxesGroup.children[0];
      boxesGroup.remove(obj);
    }

    // Remove old wireframe
    if (containerWireframeRef.current) {
      scene.remove(containerWireframeRef.current);
      containerWireframeRef.current = null;
    }

    // Remove old CoG
    if (cogSphereRef.current) {
      scene.remove(cogSphereRef.current);
      cogSphereRef.current = null;
    }

    const spec = telemetry.containerSpec;
    const contLen = spec.internalLengthCm;
    const contWid = spec.internalWidthCm;
    const contHgt = spec.internalHeightCm;

    // 1. Build Container Translucent Walls & Outer Wireframe
    const contGeom = new THREE.BoxGeometry(contLen, contHgt, contWid);
    const wireframeGeom = new THREE.WireframeGeometry(contGeom);
    const wireframeMat = new THREE.LineBasicMaterial({ color: 0x3b82f6, linewidth: 2, transparent: true, opacity: 0.7 });
    const wireframeLine = new THREE.LineSegments(wireframeGeom, wireframeMat);
    wireframeLine.position.set(contLen / 2, contHgt / 2, contWid / 2);
    scene.add(wireframeLine);
    containerWireframeRef.current = wireframeLine;

    // 2. Render Packed Boxes
    const filteredBoxes =
      layerFilter === 0 ? telemetry.packedBoxes : telemetry.packedBoxes.filter((b) => b.layer === layerFilter);

    filteredBoxes.forEach((box) => {
      const geom = new THREE.BoxGeometry(box.dimX - 0.4, box.dimZ - 0.4, box.dimY - 0.4);
      const color = new THREE.Color(box.colorHex);
      
      const mat = showWireframeOnly
        ? new THREE.MeshBasicMaterial({ color, wireframe: true })
        : new THREE.MeshStandardMaterial({
            color,
            roughness: 0.4,
            metalness: 0.1,
            transparent: true,
            opacity: 0.9,
          });

      const mesh = new THREE.Mesh(geom, mat);
      // ThreeJS coordinate mapping: Box X -> Three X, Box Z (Height) -> Three Y, Box Y (Width) -> Three Z
      mesh.position.set(
        box.posX + box.dimX / 2,
        box.posZ + box.dimZ / 2,
        box.posY + box.dimY / 2
      );
      boxesGroup.add(mesh);

      // Edge highlighting for individual boxes
      const edgeGeom = new THREE.EdgesGeometry(geom);
      const edgeMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 });
      const edgeLine = new THREE.LineSegments(edgeGeom, edgeMat);
      mesh.add(edgeLine);
    });

    // 3. Center of Gravity (CoG) 3D Crosshair Marker
    if (showCoGMarker && telemetry.totalBoxesPacked > 0) {
      const cogGeom = new THREE.SphereGeometry(12, 16, 16);
      const cogMat = new THREE.MeshBasicMaterial({ color: 0xef4444 }); // red-500
      const cogMesh = new THREE.Mesh(cogGeom, cogMat);
      cogMesh.position.set(telemetry.cogXCm, telemetry.cogZCm, telemetry.cogYCm);
      scene.add(cogMesh);
      cogSphereRef.current = cogMesh;

      // Add vertical drop line to container floor
      const dropGeom = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(telemetry.cogXCm, 0, telemetry.cogYCm),
        new THREE.Vector3(telemetry.cogXCm, telemetry.cogZCm, telemetry.cogYCm),
      ]);
      const dropMat = new THREE.LineDashedMaterial({ color: 0xef4444, dashSize: 5, gapSize: 3 });
      const dropLine = new THREE.Line(dropGeom, dropMat);
      dropLine.computeLineDistances();
      cogMesh.add(dropLine);
    }
  }, [telemetry, layerFilter, showWireframeOnly, showCoGMarker]);

  return (
    <div className="space-y-6">
      {/* Module Title & Quick Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-wide">
                Sovereign 3D Container Stuffing & Physics Engine
              </h2>
              <p className="text-xs text-slate-400">
                Server-side heuristic bin packing, real-time CoG 3D vectors, front/rear axle balancing & 90/100% alerts
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Container Type Select */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
            {(['20GP', '40GP', '40HC', '45HC'] as ContainerType[]).map((type) => (
              <button
                key={type}
                id={`container-type-${type.toLowerCase()}`}
                onClick={() => setContainerType(type)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                  containerType === type
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowOptimizerModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs font-semibold cursor-pointer transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Master Carton Optimizer</span>
          </button>

          {onOpenQuotation && telemetry && (
            <button
              onClick={() => {
                const itemsForQuotation = Object.entries(quantities).map(([productId, quantityCartons]) => ({
                  product: products.find((p) => p.id === productId) || products[0],
                  quantityCartons,
                }));
                onOpenQuotation(itemsForQuotation);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-blue-600/20 cursor-pointer transition-all"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Convert to Quotation & PI</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 3D Canvas + Telemetry Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 3D Viewport (8 Cols) */}
        <div className="xl:col-span-8 space-y-4">
          <div className="relative w-full h-[520px] rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-2xl">
            {/* 3D Canvas Mount */}
            <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

            {/* Overlaid 3D View Controls */}
            <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2 bg-slate-900/80 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-800 text-xs text-slate-300">
              <span className="font-mono font-bold text-blue-400">
                {telemetry?.containerSpec.name} ({containerType})
              </span>
              <span className="text-slate-600">|</span>
              <span>Drag to Rotate • Scroll to Zoom</span>
            </div>

            {/* Top Right Warning / Full Badges */}
            <div className="absolute top-4 right-4 flex flex-col gap-2 items-end">
              {telemetry?.isLocked100 ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/90 text-white text-xs font-bold shadow-lg shadow-rose-500/30 animate-pulse">
                  <Lock className="w-4 h-4" />
                  <span>CONTAINER FULL (100% LOCK)</span>
                </div>
              ) : telemetry?.isWarning90 ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/90 text-slate-950 text-xs font-bold shadow-lg shadow-amber-500/30">
                  <AlertTriangle className="w-4 h-4" />
                  <span>90% CAPACITY WARNING TRIGGERED</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Optimum Stuffing Window</span>
                </div>
              )}

              {/* CoG Status Badge */}
              {telemetry && (
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono border backdrop-blur-md ${
                    telemetry.isAxleBalanced
                      ? 'bg-slate-900/80 text-emerald-400 border-emerald-500/30'
                      : 'bg-rose-950/80 text-rose-300 border-rose-500/40'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>
                    CoG Offset: {telemetry.cogDeviationLongitudinalPct}%{' '}
                    {telemetry.isAxleBalanced ? '(Balanced)' : '(Imbalanced)'}
                  </span>
                </div>
              )}
            </div>

            {/* Bottom Layer Slicing Toolbar */}
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 backdrop-blur-md p-3 rounded-xl border border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-400" />
                <span className="text-slate-300 font-semibold">Layer Slicer:</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setLayerFilter(0)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono cursor-pointer ${
                      layerFilter === 0 ? 'bg-blue-600 text-white font-bold' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    All ({telemetry?.totalBoxesPacked || 0})
                  </button>
                  {Array.from({ length: maxLayers }).map((_, i) => (
                    <button
                      key={i + 1}
                      onClick={() => setLayerFilter(i + 1)}
                      className={`px-2 py-1 rounded-lg text-xs font-mono cursor-pointer ${
                        layerFilter === i + 1 ? 'bg-blue-600 text-white font-bold' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      L{i + 1}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 text-slate-400 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showWireframeOnly}
                    onChange={(e) => setShowWireframeOnly(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-blue-600 focus:ring-0"
                  />
                  <span>Wireframe</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showCoGMarker}
                    onChange={(e) => setShowCoGMarker(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-blue-600 focus:ring-0"
                  />
                  <span>CoG 3D Marker</span>
                </label>
              </div>
            </div>
          </div>

          {/* Axle Load Balancer Physics Bar */}
          {telemetry && (
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Longitudinal Axle Load Distribution Telemetry
                  </h4>
                </div>
                <span className="font-mono text-xs text-slate-400">
                  Wheelbase: {telemetry.containerSpec.wheelbaseCm} cm
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Front Axle */}
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Front Steer Axle Load:</span>
                    <span className="font-mono font-bold text-slate-100">
                      {telemetry.frontAxleLoadKg.toLocaleString()} kg / {telemetry.containerSpec.maxFrontAxleKg.toLocaleString()} kg
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        telemetry.frontAxleUtilizationPct > 95
                          ? 'bg-rose-500'
                          : telemetry.frontAxleUtilizationPct > 85
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, telemetry.frontAxleUtilizationPct)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>Utilization: {telemetry.frontAxleUtilizationPct}%</span>
                    <span>Safety Margin: {(100 - telemetry.frontAxleUtilizationPct).toFixed(1)}%</span>
                  </div>
                </div>

                {/* Rear Axle */}
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Rear Tandem Drive Axle Load:</span>
                    <span className="font-mono font-bold text-slate-100">
                      {telemetry.rearAxleLoadKg.toLocaleString()} kg / {telemetry.containerSpec.maxRearAxleKg.toLocaleString()} kg
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        telemetry.rearAxleUtilizationPct > 95
                          ? 'bg-rose-500'
                          : telemetry.rearAxleUtilizationPct > 85
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, telemetry.rearAxleUtilizationPct)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>Utilization: {telemetry.rearAxleUtilizationPct}%</span>
                    <span>Safety Margin: {(100 - telemetry.rearAxleUtilizationPct).toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Cargo Config & Capacity Meters (4 Cols) */}
        <div className="xl:col-span-4 space-y-4">
          {/* Capacity Utilization Gauges */}
          {telemetry && (
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-between">
                <span>Real-Time Utilization Meters</span>
                <span className="text-slate-400 font-mono text-[11px]">
                  {telemetry.totalBoxesPacked} Master Cartons
                </span>
              </h4>

              {/* Volume CBM Gauge */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Volume Stuffed (CBM):</span>
                  <span className="font-mono font-bold text-blue-400">
                    {telemetry.totalPackedCbm} / {telemetry.containerSpec.maxVolumeCbm} CBM ({telemetry.cbmUtilizationPct}%)
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden p-0.5 border border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      telemetry.cbmUtilizationPct >= 99
                        ? 'bg-rose-500'
                        : telemetry.cbmUtilizationPct >= 90
                        ? 'bg-amber-500'
                        : 'bg-blue-500'
                    }`}
                    style={{ width: `${telemetry.cbmUtilizationPct}%` }}
                  />
                </div>
              </div>

              {/* Payload Weight Gauge */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Payload Weight:</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {telemetry.totalCargoWeightKg.toLocaleString()} / {telemetry.containerSpec.maxPayloadKg.toLocaleString()} kg ({telemetry.weightUtilizationPct}%)
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden p-0.5 border border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      telemetry.weightUtilizationPct >= 99
                        ? 'bg-rose-500'
                        : telemetry.weightUtilizationPct >= 90
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${telemetry.weightUtilizationPct}%` }}
                  />
                </div>
              </div>

              {/* CoG Vector Coordinates */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono space-y-1">
                <div className="text-slate-400 font-semibold mb-1">Center of Gravity (CoG) 3D Vector:</div>
                <div className="flex justify-between text-slate-300">
                  <span>X (Longitudinal):</span>
                  <span className="text-blue-400">{telemetry.cogXCm} cm</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Y (Lateral):</span>
                  <span className="text-blue-400">{telemetry.cogYCm} cm</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Z (Vertical):</span>
                  <span className="text-blue-400">{telemetry.cogZCm} cm</span>
                </div>
              </div>
            </div>
          )}

          {/* Cargo Loading Quantity Adjusters */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Cargo Item Quantities
              </h4>
              <button
                onClick={fetchStuffingPlan}
                className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
                title="Recalculate 3D Stuffing"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {products.map((prod) => {
                const currentQty = quantities[prod.id] || 0;
                return (
                  <div
                    key={prod.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2 text-xs"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-semibold text-slate-200 line-clamp-1">{prod.name}</span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        {prod.sku}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Carton: {prod.cartonLengthCm}×{prod.cartonWidthCm}×{prod.cartonHeightCm} cm</span>
                      <span className="font-mono">{prod.cartonGrossWeightKg} kg/ctn</span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="range"
                        min="0"
                        max="2500"
                        step="50"
                        value={currentQty}
                        onChange={(e) =>
                          setQuantities({
                            ...quantities,
                            [prod.id]: Number(e.target.value),
                          })
                        }
                        className="flex-1 accent-blue-600 cursor-pointer"
                      />
                      <input
                        type="number"
                        min="0"
                        max="5000"
                        value={currentQty}
                        onChange={(e) =>
                          setQuantities({
                            ...quantities,
                            [prod.id]: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-20 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs text-right"
                      />
                      <span className="text-[11px] text-slate-500 font-mono">ctns</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Master Carton Sizing Optimizer Modal */}
      {showOptimizerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-emerald-400">
                <Sparkles className="w-5 h-5" />
                <h3 className="text-base font-bold text-white">Master Carton Packaging Optimizer</h3>
              </div>
              <button
                onClick={() => setShowOptimizerModal(false)}
                className="text-slate-400 hover:text-white text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Input single piece tile / ware dimensions to compute mathematically optimal master carton length, width, height, and piece orientation for container density.
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-300 block mb-1">Piece Length (cm):</label>
                <input
                  type="number"
                  value={optLength}
                  onChange={(e) => setOptLength(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1">Piece Width (cm):</label>
                <input
                  type="number"
                  value={optWidth}
                  onChange={(e) => setOptWidth(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1">Piece Height/Thickness (cm):</label>
                <input
                  type="number"
                  step="0.1"
                  value={optHeight}
                  onChange={(e) => setOptHeight(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1">Target Pcs / Carton:</label>
                <input
                  type="number"
                  value={optTargetPcs}
                  onChange={(e) => setOptTargetPcs(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono"
                />
              </div>
            </div>

            <button
              onClick={runCartonOptimizer}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer shadow-lg shadow-emerald-600/30 transition-all"
            >
              Compute Optimal Master Carton Specs
            </button>

            {optResult && (
              <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-2 text-xs">
                <div className="font-bold text-emerald-400 flex items-center justify-between">
                  <span>Recommended Master Carton Specification:</span>
                  <span className="font-mono text-[11px] bg-emerald-500/10 px-2 py-0.5 rounded">
                    Score: {optResult.fitEfficiencyScore}/100
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-300 font-mono pt-1">
                  <div>Outer Length: <span className="text-white font-bold">{optResult.cartonL} cm</span></div>
                  <div>Outer Width: <span className="text-white font-bold">{optResult.cartonW} cm</span></div>
                  <div>Outer Height: <span className="text-white font-bold">{optResult.cartonH} cm</span></div>
                  <div>Volume per Carton: <span className="text-white font-bold">{optResult.volumeCbm} CBM</span></div>
                </div>
                <p className="text-[11px] text-slate-400 pt-1">
                  Optimal Stacking Matrix: {optResult.nx} (L) × {optResult.ny} (W) × {optResult.nz} (H) pieces per carton.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
