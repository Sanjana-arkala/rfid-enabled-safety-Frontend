import facilityMapImage from "../assets/facility-map-bg.png";

export const imageBounds = [
  [0, 0],
  [100, 100],
];

export const facilityMapImageUrl = facilityMapImage;

export const zoneBounds = {
  ZONE_A: [
    [8, 6],
    [42, 32],
  ],
  ZONE_B: [
    [8, 34],
    [42, 58],
  ],
  ZONE_C: [
    [8, 60],
    [42, 92],
  ],
  ZONE_D: [
    [44, 6],
    [82, 32],
  ],
  ZONE_E: [
    [44, 34],
    [82, 58],
  ],
  ZONE_F: [
    [44, 60],
    [82, 92],
  ],
};

export const facilityZones = [
  { code: "ZONE_A", name: "CONTROL ROOM", type: "safe" },
  { code: "ZONE_B", name: "EXCAVATION AREA", type: "safe" },
  { code: "ZONE_C", name: "BLASTING ZONE", type: "danger" },
  { code: "ZONE_D", name: "TUNNEL RISK AREA", type: "danger" },
  { code: "ZONE_E", name: "ELECTRICAL CONTROL", type: "restricted" },
  { code: "ZONE_F", name: "EMERGENCY MUSTER", type: "muster" },
];

export const zoneColors = {
  safe: "#22c55e",
  danger: "#ef4444",
  restricted: "#f97316",
  muster: "#3b82f6",
};

export const zoneNameByCode = {
  ZONE_A: "CONTROL ROOM",
  ZONE_B: "EXCAVATION AREA",
  ZONE_C: "BLASTING ZONE",
  ZONE_D: "TUNNEL RISK AREA",
  ZONE_E: "ELECTRICAL CONTROL",
  ZONE_F: "EMERGENCY MUSTER",
};

export const zoneCodeByName = {
  "Control Room": "ZONE_A",
  "Excavation Area": "ZONE_B",
  "Blasting Zone": "ZONE_C",
  "Tunnel Risk Area": "ZONE_D",
  "Electrical Control Room": "ZONE_E",
  "Emergency Muster Point": "ZONE_F",

  "CONTROL ROOM": "ZONE_A",
  "EXCAVATION AREA": "ZONE_B",
  "BLASTING ZONE": "ZONE_C",
  "TUNNEL RISK AREA": "ZONE_D",
  "ELECTRICAL CONTROL": "ZONE_E",
  "EMERGENCY MUSTER": "ZONE_F",
};