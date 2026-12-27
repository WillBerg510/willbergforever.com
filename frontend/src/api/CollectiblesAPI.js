import API from "./BaseAPI.js";

const collectiblesAPI = {
  getCollectibleInfo: async (collectibleId) => {
    return await API.get(`/collectibles/one/${collectibleId}`);
  },

  postCollectible: async (collectibleInput) => {
    return await collectiblesAPI.saveCollectible("/collectibles", collectibleInput);
  },

  editCollectible: async (collectibleId, collectibleInput) => {
    return await collectiblesAPI.saveCollectible(`/collectibles/one/${collectibleId}`, collectibleInput, "patch");
  },

  deleteCollectible: async (collectibleId) => {
    return await API.delete(`/collectibles/one/${collectibleId}`);
  },

  drawDailyCollectible: async () => {
    return await API.patch(`/collectibles/daily`);
  },

  getDailyCollectibleStatus: async () => {
    return await API.get(`/collectibles/daily`);
  },

  getOwnedCollectibles: async () => {
    return await API.get(`/collectibles/owned`);
  },

  drawRacesCollectible: async () => {
    return await API.patch(`/collectibles/races`);
  },

  getRacesCollectibleStatus: async () => {
    return await API.get(`/collectibles/races`);
  },

  drawFactoryCollectibles: async () => {
    return await API.patch(`/collectibles/factory`);
  },

  drawAccountCollectible: async () => {
    return await API.patch(`/collectibles/account`);
  },

  getAccountCollectibleStatus: async () => {
    return await API.get(`/collectibles/account`);
  },

  drawMissionCollectible: async (region) => {
    return await API.patch(`/collectibles/mission/${region}`);
  },

  getFactoryCollectibleStatus: async () => {
    return await API.get(`/collectibles/factory`);
  },

  tradeCollectible: async (collectibleId) => {
    return await API.patch(`/collectibles/trade`, {collectibleId});
  },

  saveCollectible: async (url, collectibleInput, method = "post") => {
    const form = new FormData();
    Object.entries(collectibleInput).forEach(([key, value]) => {
      if (key === "artwork") {
        if (value instanceof File) form.append(key, value);
      } else {
        form.append(key, value ?? "");
      }
    });
    return await API.request({
      method,
      url,
      data: form,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },
};

export default collectiblesAPI;
