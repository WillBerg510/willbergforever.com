import API from "./BaseAPI.js";
import createHash from "./createHash.js";

const missionsAPI = {
  getMission: async (region) => {
    return await API.get(`/missions/region/${region}`);
  },

  submitMissionProgress: async (region, time, missionCode) => {
    const hash = await createHash(`${region}/${time}/${missionCode}`);
    return await API.patch(`/missions/submit/${region}`, {time}, {
      headers: {hash: hash},
    });
  },
};

export default missionsAPI;
