import api from "../api/clients";

export const getHardestExercises = async () => {
  const response = await api.get("/exercise/hardest");
  return response.data;
};

export const getAllExercises = async () => {
  const response = await api.get("/exercise/all");
  return response.data;
};
