import api from "../api/clients";

export const getStudents = async () => {
  const response = await api.get("/students");
  return response.data;
};

export const getStudentAverages = async () => {
  const response = await api.get("/students/averages");
  return response.data;
};

export const getStudentRisk = async () => {
  const response = await api.get("/students/at-risk-students");
  return response.data;
};

export const getAllStudent = async () => {
  const response = await api.get("/students/table");
  return response.data;
};