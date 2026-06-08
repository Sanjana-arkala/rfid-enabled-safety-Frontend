import api from "../api/axios";

export const getSafetySummary = async () => {
  const response = await api.get("/analytics/safety-summary");
  return response.data;
};

export const getZoneOccupancy = async () => {
  const response = await api.get("/analytics/zone-occupancy");
  return response.data;
};

export const getSafetyViolationLog = async () => {
  const response = await api.get("/analytics/safety-violation-log");
  return response.data;
};

export const getMusterCompletion = async () => {
  const response = await api.get("/analytics/muster-completion");
  return response.data;
};

export const getTagHealth = async () => {
  const response = await api.get("/analytics/tag-health");
  return response.data;
};

export const getRegulatoryCompliance = async () => {
  const response = await api.get("/analytics/regulatory-compliance");
  return response.data;
};

export const getAllAnalytics = async () => {
  const [
    summary,
    zoneOccupancy,
    safetyViolations,
    musterCompletion,
    tagHealth,
    regulatoryCompliance,
  ] = await Promise.all([
    getSafetySummary(),
    getZoneOccupancy(),
    getSafetyViolationLog(),
    getMusterCompletion(),
    getTagHealth(),
    getRegulatoryCompliance(),
  ]);

  return {
    summary,
    zoneOccupancy,
    safetyViolations,
    musterCompletion,
    tagHealth,
    regulatoryCompliance,
  };
};