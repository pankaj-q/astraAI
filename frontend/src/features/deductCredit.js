import api from "../utils/axios.js";

export const deductCredit = async (payload) => {
  try {
    const response = await api.post("/api/auth/deduct-credit", payload);
    return response.data;
  } catch (error) {
    console.error(
      "DEDUCT CREDIT ERROR:",
      error.response?.data || error.message,
    );
    throw error;
  }
};
