import api from "../utils/axios.js";
export const verifyPayment = async (payload) => {
  try {
    const response = await api.post("/api/billing/verify", payload);
    return response.data;
  } catch (error) {
    console.error(
      "CREATE BILLING ERROR:",
      error.response?.data || error.message,
    );
    throw error;
  }
};
