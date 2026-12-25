import { motion, AnimatePresence } from 'motion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import CollectibleIcon from '../assets/One Collectible.png';
import missionsAPI from '../api/MissionsAPI';

const formatRemainingTime = (milliseconds) => {
  const totalSeconds = Math.ceil(Math.max(milliseconds, 0) / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0 && hours > 0) return `${days}D ${hours}H`;
  if (days > 0) return `${days}D`;
  if (hours > 0 && minutes > 0) return `${hours}H ${minutes}M`;
  if (hours > 0) return `${hours}H`;
  if (minutes > 0 && seconds > 0) return `${minutes}M ${seconds}S`;
  if (minutes > 0) return `${minutes}M`;
  return `${seconds}S`;
};

const Mission = (props) => {
  const { region, userRefresh, setCardDraw } = props;
  const [completed, setCompleted] = useState(false);
  const [missionPulseActive, setMissionPulseActive] = useState(false);
  const [remainingTime, setRemainingTime] = useState(null);
  const client = useQueryClient();
  const previousMissionClaimed = useRef(null);

  const { data: mission } = useQuery({
    queryKey: [`mission-${region.code}`],
    queryFn: () => missionsAPI.getMission(region.code).then(res => {
      const mission = res?.data?.mission;
      if (mission.userTime >= 300) {
        mission.userTime = 300;
        setCompleted(true);
      }
      return mission;
    }),
    retry: (count, error) => {
      if (error.response?.status == 500) {
        userRefresh();
        return true;
      }
      return false;
    },
    retryDelay: (count) => count * 250,
  });

  const missionClaimed = mission?.claimed;

  useEffect(() => {
    if (missionClaimed === undefined) return;

    const wasUnclaimed = previousMissionClaimed.current === false;
    previousMissionClaimed.current = missionClaimed;
    if (completed && !missionClaimed) {
      setMissionPulseActive(true);
    } else if (!(missionClaimed && wasUnclaimed)) {
      setMissionPulseActive(false);
    }
  }, [missionClaimed, completed]);

  useEffect(() => {
    if (!mission) return;

    const updateRemainingTime = () => {
      const remaining = new Date(mission.deadline).getTime() - new Date((new Date()).getTime() - (7 * 60 * 60 * 1000));
      setRemainingTime(remaining);
      if (remaining <= 0) {
        client.invalidateQueries([`mission-${region.code}`]);
      }
    };

    updateRemainingTime();
    const interval = setInterval(updateRemainingTime, 1000);
    return () => clearInterval(interval);
  }, [mission]);

  const onClick = () => {
    if (completed) setCardDraw(`mission-${region.code}`);
  }

  return (
    <motion.div
      className={`mission ${missionPulseActive && "completed"}`}
      initial={{opacity: 0, y: "0.75em"}}
      animate={{opacity: 1, y: 0, transition: {ease: "easeOut", duration: 0.4, delay: 0.15}}}
      exit={{opacity: 0, transition: {ease: "easeInOut", duration: 0.3}}}
      onClick={(mission && !mission.claimed) && onClick}
      onAnimationIteration={() => {
        if (missionClaimed) setMissionPulseActive(false);
      }}
    >
      <img src={CollectibleIcon} className="missionIcon" />
      <AnimatePresence>
        {mission && <motion.div
          className={`missionInfo ${mission.claimed && "unavailable"}`}
          animate={{opacity: mission.claimed ? 0 : 1}}
          transition={{duration: 0.25, ease: "easeInOut"}}
          key="missionInfo"
        >
          <p className="missionHeader">COLLECTIBLE MISSION</p>
          <p className="missionText">
            PLAY CONTENT FOR 5
          </p>
          <p className="missionText">
            MINUTES IN {region.name.toUpperCase()}
          </p>
          {remainingTime && <p className="missionDeadline">EXPIRES IN {formatRemainingTime(remainingTime)}</p>}
          <div className="missionProgressBar">
            <div className="missionProgress" style={{width: `calc(${mission.userTime/3}% + 0.2em)`}} />
          </div>
          <p className="missionProgressText">{completed ? "DONE! CLICK TO CLAIM" : `${Math.floor(mission.userTime / 60)}:${String(Math.floor(mission.userTime % 60)).padStart(2, "0")}/5:00`}</p>
        </motion.div>}
        {mission && <p className={`nextMissionText ${!mission.claimed && "unavailable"}`}>NEXT MISSION IN {formatRemainingTime(remainingTime)}</p>}
      </AnimatePresence>
    </motion.div>
  )
}

export default Mission;