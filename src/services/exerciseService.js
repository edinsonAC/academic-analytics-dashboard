import api from "../api/clients";

export const getHardestExercises = async () => {
  const response = await api.get("/exercise/hardest");
  return response.data;
};
