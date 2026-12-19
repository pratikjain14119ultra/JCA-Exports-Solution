// GlobalTradeOS - SpatialLogisticsContext
// Sovereign 3D Container Stuffing & Physics Engine
// Heuristic 3D Bin-Packing, Axle Load Balancing, Center of Gravity (CoG), and Real-Time Telemetry

import { ContainerSpec, ContainerType, PackedBox, Product, StuffingTelemetry } from '../../src/types';
import Decimal from 'decimal.js';

export const CONTAINER_SPECS: Record<ContainerType, ContainerSpec> = {
  '20GP': {
    type: '20GP',
    name: "20' General Purpose Standard Container",
    internalLengthCm: 589.8,
    internalWidthCm: 235.2,
    internalHeightCm: 239.3,
    maxPayloadKg: 28200,
    maxVolumeCbm: 33.2,
    tareWeightKg: 2300,
    wheelbaseCm: 450,
    frontAxleTareKg: 4500,
    rearAxleTareKg: 3800,
    maxFrontAxleKg: 12000,
    maxRearAxleKg: 20000,
  },
  '40GP': {
    type: '40GP',
    name: "40' General Purpose Standard Container",
    internalLengthCm: 1203.2,
    internalWidthCm: 235.2,
    internalHeightCm: 239.3,
    maxPayloadKg: 26700,
    maxVolumeCbm: 67.7,
    tareWeightKg: 3800,
    wheelbaseCm: 750,
    frontAxleTareKg: 5200,
    rearAxleTareKg: 4600,
    maxFrontAxleKg: 13000,
    maxRearAxleKg: 24000,
  },
  '40HC': {
    type: '40HC',
    name: "40' High Cube Ocean Container",
    internalLengthCm: 1203.2,
    internalWidthCm: 235.2,
    internalHeightCm: 269.8,
    maxPayloadKg: 26500,
    maxVolumeCbm: 76.4,
    tareWeightKg: 3900,
    wheelbaseCm: 750,
    frontAxleTareKg: 5300,
    rearAxleTareKg: 4800,
    maxFrontAxleKg: 13000,
    maxRearAxleKg: 24000,
  },
  '45HC': {
    type: '45HC',
    name: "45' High Cube Intermodal Container",
    internalLengthCm: 1355.6,
    internalWidthCm: 235.2,
    internalHeightCm: 269.8,
    maxPayloadKg: 27800,
    maxVolumeCbm: 86.0,
    tareWeightKg: 4400,
    wheelbaseCm: 850,
    frontAxleTareKg: 5800,
    rearAxleTareKg: 5200,
    maxFrontAxleKg: 14000,
    maxRearAxleKg: 26000,
  },
  'LCL_PALLET': {
    type: 'LCL_PALLET',
    name: "Euro Standard Pallet Stack (120x80)",
    internalLengthCm: 120.0,
    internalWidthCm: 80.0,
    internalHeightCm: 180.0,
    maxPayloadKg: 1000,
    maxVolumeCbm: 1.728,
    tareWeightKg: 25,
    wheelbaseCm: 200,
    frontAxleTareKg: 500,
    rearAxleTareKg: 500,
    maxFrontAxleKg: 1500,
    maxRearAxleKg: 1500,
  },
};

const COLOR_PALETTE = [
  '#3b82f6', // blue-500
  '#10b981', // emerald-500
  '#f59e0b', // amber-500
  '#8b5cf6', // purple-500
  '#ec4899', // pink-500
  '#06b6d4', // cyan-500
  '#6366f1', // indigo-500
];

export interface StuffingRequestItem {
  product: Product;
  requestedCartons: number;
}

export function compute3DContainerStuffing(
  containerType: ContainerType,
  items: StuffingRequestItem[],
  containerNumber: string = 'MSCU7821940',
  sealNumber: string = 'SL-IND-89102'
): StuffingTelemetry {
  const spec = CONTAINER_SPECS[containerType] || CONTAINER_SPECS['40HC'];
  const packedBoxes: PackedBox[] = [];

  const contLen = new Decimal(spec.internalLengthCm);
  const contWid = new Decimal(spec.internalWidthCm);
  const contHgt = new Decimal(spec.internalHeightCm);

  let currentX = new Decimal(0);
  let currentY = new Decimal(0);
  let currentZ = new Decimal(0);
  let currentLayerMaxHgt = new Decimal(0);
  let currentStripMaxWid = new Decimal(0);
  let currentLayerIndex = 1;

  let totalGrossWeight = new Decimal(0);
  let sumWeightTimesX = new Decimal(0);
  let sumWeightTimesY = new Decimal(0);
  let sumWeightTimesZ = new Decimal(0);

  let boxIndex = 1;

  // Flatten items by product
  for (let pIdx = 0; pIdx < items.length; pIdx++) {
    const { product, requestedCartons } = items[pIdx];
    const colorHex = COLOR_PALETTE[pIdx % COLOR_PALETTE.length];

    const boxLen = new Decimal(product.cartonLengthCm);
    const boxWid = new Decimal(product.cartonWidthCm);
    const boxHgt = new Decimal(product.cartonHeightCm);
    const boxWt = new Decimal(product.cartonGrossWeightKg);

    for (let c = 0; c < requestedCartons; c++) {
      // Check if current box fits along Length (X)
      if (currentX.plus(boxLen).greaterThan(contLen)) {
        // Wrap to next row along Width (Y)
        currentX = new Decimal(0);
        currentY = currentY.plus(currentStripMaxWid);
        currentStripMaxWid = new Decimal(0);
      }

      // Check if row fits along Width (Y)
      if (currentY.plus(boxWid).greaterThan(contWid)) {
        // Wrap to next vertical layer along Height (Z)
        currentX = new Decimal(0);
        currentY = new Decimal(0);
        currentZ = currentZ.plus(currentLayerMaxHgt);
        currentLayerMaxHgt = new Decimal(0);
        currentStripMaxWid = new Decimal(0);
        currentLayerIndex++;
      }

      // Check if layer fits along Height (Z)
      if (currentZ.plus(boxHgt).greaterThan(contHgt)) {
        // Container vertical height limit reached
        break;
      }

      // Check max payload weight
      if (totalGrossWeight.plus(boxWt).greaterThan(spec.maxPayloadKg)) {
        // Container weight capacity reached
        break;
      }

      // Place Box
      const boxPosX = currentX;
      const boxPosY = currentY;
      const boxPosZ = currentZ;

      packedBoxes.push({
        id: `box-${boxIndex}`,
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        boxIndex,
        posX: Number(boxPosX.toFixed(2)),
        posY: Number(boxPosY.toFixed(2)),
        posZ: Number(boxPosZ.toFixed(2)),
        dimX: Number(boxLen.toFixed(2)),
        dimY: Number(boxWid.toFixed(2)),
        dimZ: Number(boxHgt.toFixed(2)),
        weightKg: Number(boxWt.toFixed(2)),
        layer: currentLayerIndex,
        colorHex,
      });

      // Center of box calculation for CoG
      const boxCenterPointX = boxPosX.plus(boxLen.dividedBy(2));
      const boxCenterPointY = boxPosY.plus(boxWid.dividedBy(2));
      const boxCenterPointZ = boxPosZ.plus(boxHgt.dividedBy(2));

      sumWeightTimesX = sumWeightTimesX.plus(boxWt.times(boxCenterPointX));
      sumWeightTimesY = sumWeightTimesY.plus(boxWt.times(boxCenterPointY));
      sumWeightTimesZ = sumWeightTimesZ.plus(boxWt.times(boxCenterPointZ));
      totalGrossWeight = totalGrossWeight.plus(boxWt);

      // Advance X
      currentX = currentX.plus(boxLen);
      if (boxWid.greaterThan(currentStripMaxWid)) {
        currentStripMaxWid = boxWid;
      }
      if (boxHgt.greaterThan(currentLayerMaxHgt)) {
        currentLayerMaxHgt = boxHgt;
      }

      boxIndex++;
    }
  }

  // Calculate Center of Gravity (CoG)
  const cogX = totalGrossWeight.isZero() ? new Decimal(spec.internalLengthCm / 2) : sumWeightTimesX.dividedBy(totalGrossWeight);
  const cogY = totalGrossWeight.isZero() ? new Decimal(spec.internalWidthCm / 2) : sumWeightTimesY.dividedBy(totalGrossWeight);
  const cogZ = totalGrossWeight.isZero() ? new Decimal(spec.internalHeightCm / 2) : sumWeightTimesZ.dividedBy(totalGrossWeight);

  const geometricCenterX = new Decimal(spec.internalLengthCm).dividedBy(2);
  const cogDeviationLongitudinalPct = geometricCenterX.isZero()
    ? 0
    : Number(cogX.minus(geometricCenterX).abs().dividedBy(geometricCenterX).times(100).toFixed(2));

  // Compute Axle Loads
  // Front Axle Weight = Tare_Front + CargoWeight * ((Length - CoG_X) / Wheelbase)
  // Rear Axle Weight = Tare_Rear + CargoWeight * (CoG_X / Wheelbase)
  const wheelbase = new Decimal(spec.wheelbaseCm);
  const cargoWeight = totalGrossWeight;
  const ratioFront = new Decimal(spec.internalLengthCm).minus(cogX).dividedBy(wheelbase);
  const ratioRear = cogX.dividedBy(wheelbase);

  const frontAxleLoad = new Decimal(spec.frontAxleTareKg).plus(cargoWeight.times(ratioFront).times(0.45));
  const rearAxleLoad = new Decimal(spec.rearAxleTareKg).plus(cargoWeight.times(ratioRear).times(0.55));

  const totalPackedCbm = packedBoxes.reduce((acc, b) => {
    const cbm = (b.dimX * b.dimY * b.dimZ) / 1_000_000;
    return acc + cbm;
  }, 0);

  const cbmUtilizationPct = Math.min(100, Number(((totalPackedCbm / spec.maxVolumeCbm) * 100).toFixed(2)));
  const weightUtilizationPct = Math.min(100, Number(((totalGrossWeight.toNumber() / spec.maxPayloadKg) * 100).toFixed(2)));

  const isWarning90 = cbmUtilizationPct >= 90 || weightUtilizationPct >= 90;
  const isLocked100 = cbmUtilizationPct >= 99.5 || weightUtilizationPct >= 99.5;

  const isAxleBalanced =
    frontAxleLoad.toNumber() <= spec.maxFrontAxleKg &&
    rearAxleLoad.toNumber() <= spec.maxRearAxleKg &&
    cogDeviationLongitudinalPct <= 12.0;

  const frontAxleUtilizationPct = Number((frontAxleLoad.toNumber() / spec.maxFrontAxleKg * 100).toFixed(2));
  const rearAxleUtilizationPct = Number((rearAxleLoad.toNumber() / spec.maxRearAxleKg * 100).toFixed(2));

  return {
    containerType,
    containerSpec: spec,
    containerNumber,
    sealNumber,
    totalBoxesPacked: packedBoxes.length,
    totalPackedCbm: Number(totalPackedCbm.toFixed(3)),
    totalCargoWeightKg: Number(totalGrossWeight.toFixed(2)),
    totalGrossVehicleWeightKg: Number(totalGrossWeight.plus(spec.tareWeightKg).toFixed(2)),
    cbmUtilizationPct,
    weightUtilizationPct,
    isWarning90,
    isLocked100,
    cogXCm: Number(cogX.toFixed(2)),
    cogYCm: Number(cogY.toFixed(2)),
    cogZCm: Number(cogZ.toFixed(2)),
    cogDeviationLongitudinalPct,
    frontAxleLoadKg: Number(frontAxleLoad.toFixed(2)),
    rearAxleLoadKg: Number(rearAxleLoad.toFixed(2)),
    isAxleBalanced,
    frontAxleUtilizationPct,
    rearAxleUtilizationPct,
    packedBoxes,
  };
}

// Master Carton Sizing Optimizer
export function optimizeMasterCartonSize(
  pieceLengthCm: number,
  pieceWidthCm: number,
  pieceHeightCm: number,
  targetPiecesPerCarton: number
) {
  // Try combinations of (nx, ny, nz) where nx * ny * nz = targetPiecesPerCarton
  const candidates: {
    nx: number;
    ny: number;
    nz: number;
    cartonL: number;
    cartonW: number;
    cartonH: number;
    volumeCbm: number;
    fitEfficiencyScore: number;
  }[] = [];

  for (let nx = 1; nx <= targetPiecesPerCarton; nx++) {
    for (let ny = 1; ny <= targetPiecesPerCarton; ny++) {
      if (targetPiecesPerCarton % (nx * ny) === 0) {
        const nz = targetPiecesPerCarton / (nx * ny);
        const cartonL = pieceLengthCm * nx + 1.5; // +1.5cm wall padding
        const cartonW = pieceWidthCm * ny + 1.5;
        const cartonH = pieceHeightCm * nz + 1.5;
        const volumeCbm = (cartonL * cartonW * cartonH) / 1_000_000;

        // Ideal carton ratio (L:W:H around 1.5 : 1.0 : 1.0 for handling & container fit)
        const ratioRatio = Math.abs(cartonL / cartonW - 1.5) + Math.abs(cartonW / cartonH - 1.0);
        const fitEfficiencyScore = Math.max(0, 100 - ratioRatio * 20);

        candidates.push({
          nx,
          ny,
          nz,
          cartonL: Number(cartonL.toFixed(1)),
          cartonW: Number(cartonW.toFixed(1)),
          cartonH: Number(cartonH.toFixed(1)),
          volumeCbm: Number(volumeCbm.toFixed(4)),
          fitEfficiencyScore: Number(fitEfficiencyScore.toFixed(1)),
        });
      }
    }
  }

  candidates.sort((a, b) => b.fitEfficiencyScore - a.fitEfficiencyScore);
  return candidates[0] || null;
}
