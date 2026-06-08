import api from "../api/axios";

export const downloadSafetyViolationsCsv = async () => {
  const response = await api.get("/reports/safety-violations/csv", {
    responseType: "blob",
  });

  downloadFile(response.data, "safety_violations_report.csv");
};

export const downloadSafetyViolationsPdf = async () => {
  const response = await api.get("/reports/safety-violations/pdf", {
    responseType: "blob",
  });

  downloadFile(response.data, "safety_violations_report.pdf");
};

export const downloadRollCallCsv = async (rollCallId) => {
  const response = await api.get(`/reports/rollcalls/${rollCallId}/csv`, {
    responseType: "blob",
  });

  downloadFile(response.data, `roll_call_${rollCallId}.csv`);
};

export const downloadRollCallPdf = async (rollCallId) => {
  const response = await api.get(`/reports/rollcalls/${rollCallId}/pdf`, {
    responseType: "blob",
  });

  downloadFile(response.data, `roll_call_${rollCallId}.pdf`);
};

export const downloadTrackingHistoryCsv = async (tagId) => {
  const response = await api.get(`/reports/tracking-history/${tagId}/csv`, {
    responseType: "blob",
  });

  downloadFile(response.data, `tracking_history_${tagId}.csv`);
};

const downloadFile = (blobData, filename) => {
  const url = window.URL.createObjectURL(new Blob([blobData]));

  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};