import api from "../api/axios";

export const getTrackingHistory = async (
  tagId,
  startDatetime,
  endDatetime
) => {
  const params = {};

  if (startDatetime) {
    params.start_datetime = startDatetime;
  }

  if (endDatetime) {
    params.end_datetime = endDatetime;
  }

  const response = await api.get(`/tracking/history/${tagId}`, {
    params,
  });

  return response.data;
};