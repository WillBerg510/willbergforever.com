import API from "./BaseAPI.js";

const userAPI = {
  verify: async () => {
    return await API.get("/user/verify");
  },

  getUser: async () => {
    return await API.post("/user");
  },

  refresh: async () => {
    return await API.post("/user/refresh");
  },

  sendVerificationEmail: async (email, mode) => {
    return await API.post("/user/email", {email, mode});
  },

  verifyEmail: async (token) => {
    return await API.post("/user/verifyemail", {token});
  },
  
  isVerified: async () => {
    return await API.get("/user/isverified");
  },

  signIn: async () => {
    return await API.get("/user/signin");
  },

  signOut: async () => {
    return await API.post("/user/signout");
  },
};

export default userAPI;