import api from "../utils/axios.js";
export const createOrder = async (payload) => {
  try {
    const response = await api.post("/api/billing/create", payload);
    return response.data;
  } catch (error) {
    console.error(
      "CREATE BILLING ERROR:",
      error.response?.data || error.message,
    );
    throw error;
  }
};
