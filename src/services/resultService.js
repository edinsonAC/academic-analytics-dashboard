import api from "../api/clients";

export const getResults = async () => {
  const response = await api.get("/results");
  return response.data;
};

export const getResultsDetails = async () => {
  const response = await api.get("/results/details");
  return response.data;
};

export const getDashboardSummary = async () => {
  const response = await api.get("/dashboard/summary");
  return response.data;
};

export const getGradeDistribution = async () => {
  const response = await api.get("/grade-distribution");
  return response.data;
};