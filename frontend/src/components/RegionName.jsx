import { motion } from 'motion/react';
import CollectibleIcon from '../assets/One Collectible.png';

const RegionName = (props) => {
  const { region, enterRegion, raceMode, dailyCollectible, setCardDraw, returningToRegion, setReturningToRegion } = props;

  const openDailyCollectible = () => {
    setCardDraw("daily");
  }

  return (
    <motion.div
      className="regionName"
      onClick={dailyCollectible ? openDailyCollectible : () => enterRegion(region)}
      initial={{opacity: 0, x: "-50%", y: returningToRegion ? "-50%" : region.exit ? "0%" : "-25%"}}
      animate={{
        opacity: 1,
        x: "-50%",
        y: "-50%",
        transition: {
          duration: region.exit ? 0.2 : 0.4,
          ease: [0.3, 0, 0.3, 1],
          delay: region.exit ? 0.1 + Math.random() * 0.1 * !raceMode : 0.3 + Math.random() * 0.15 * !raceMode,
        }
      }}
      exit={{opacity: 0, transition: {duration: 0.2, ease: [0.8, 0, 0.67, 1]}}}
      onAnimationComplete={setReturningToRegion ? () => setReturningToRegion(false) : null}
      style={{
        position: "absolute",
        left: `${region.position[0]}%`,
        top: `${region.position[1]}%`,
      }}
    >
      <div className={`regionNameContainer ${dailyCollectible && "dailyCollectible"}`}>
        {region.icon && <div className="regionIcon">
          <img src={region.icon} className="regionIconImage" />
        </div>}
        {dailyCollectible && <img className="dailyCollectibleIcon" src={CollectibleIcon} />}
        {region.name && <h2
          className={`regionNameText ${!region.icon && "regionNameTextAlone"}`}
          style={{width: `${region.nameWidth}em`}}
        >
          {region.name.toUpperCase()}
        </h2>}
        <div className={
          `regionTriangle${
          region.arrow[1] == "up" ? " regionTriangleTop" :
          region.arrow[1] == "down" ? " regionTriangleBottom" : ""}`} style={{
            left: !dailyCollectible && `calc(${(region.arrow[0] / 100) * 100}% - 0.5em)`
          }}
        />
      </div>
    </motion.div>
  );
}

export default RegionName;