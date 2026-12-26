import api from "../api/clients";

export const getCoursesList = async () => {
  const response = await api.get("/courses");
  return response.data;
};

export const getCourseMiningConfig = async (courseId = 1) => {
  const response = await api.get(`/mining/courses/${courseId}/config`);
  return response.data;
};

export const updateCourseMiningConfig = async (courseId, configPayload) => {
  const response = await api.put(`/mining/courses/${courseId}/config`, configPayload);
  return response.data;
};

export const getMiningDataAvailability = async ({
  courseId = 1,
  scope = "course",
  courseIds = null,
} = {}) => {
  const params = { course_id: courseId, scope };
  if (scope === "subject" && courseIds && courseIds.length > 0) {
    params.course_ids = courseIds.join(",");
  }
  const response = await api.get("/mining/data-availability", { params });
  return response.data;
};

export const getMiningTrainingStatus = async ({
  courseId = 1,
  trainingScope = "course",
} = {}) => {
  const response = await api.get("/mining/training-status", {
    params: { course_id: courseId, training_scope: trainingScope },
  });
  return response.data;
};

export const runMiningTraining = async (trainingPayload) => {
  const response = await api.post("/mining/train", trainingPayload);
  return response.data;
};

export const getMiningCandidateModels = async ({
  courseId = 1,
  trainingScope = "course",
} = {}) => {
  const response = await api.get("/mining/models", {
    params: { course_id: courseId, training_scope: trainingScope },
  });
  return response.data;
};

export const selectMiningModel = async (modelId, courseId = 1) => {
  const response = await api.patch(`/mining/models/${modelId}/select`, null, {
    params: { course_id: courseId },
  });
  return response.data;
};

export const generateMiningPredictions = async ({
  courseId = 1,
  classificationModelId = null,
  useAllExercisesAsInput = false,
} = {}) => {
  const response = await api.post("/mining/predictions/generate", {
    course_id: courseId,
    classification_model_id: classificationModelId,
    use_all_exercises_as_input: useAllExercisesAsInput,
  });
  return response.data;
};

export const getMiningPredictions = async (courseId = 1) => {
  const response = await api.get("/mining/predictions", {
    params: { course_id: courseId },
  });
  return response.data;
};
