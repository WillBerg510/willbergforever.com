import '../stylesheets/Island.css';
import RegionName from './RegionName.jsx';
import ProjectIcon from './ProjectIcon.jsx';
import Mission from './Mission.jsx';
import { useState, useEffect, useRef } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import projectsAPI from '../api/ProjectsAPI.js';
import collectiblesAPI from '../api/CollectiblesAPI.js';
import regions from '../constants/regions.js';
import SmileIsle from '../assets/Smile Isle.jpg';
import MainBlur from '../assets/Main Blur.png';
import { dailyCollectibleLocations } from '../constants/collectibles.js';

const Island = (props) => {
  const { isDivisionExiting, setIsDivisionExiting, focusRegion, setFocusRegion, focusDivision, setFocusDivision, setOpenProject, userRefresh, accountMode,
    setOpenMiscWindow, isAdmin, firstOpen, setFirstOpen, listMode, returnButtonClicked, raceMode, raceProjects, checkRaceComplete, setCardDraw } = props;
  const [loadedDivision, setLoadedDivision] = useState(null)
  const [islandVisible, setIslandVisible] = useState(false);
  const [returningToRegion, setReturningToRegion] = useState(false);
  const [visibleRegionCodes, setVisibleRegionCodes] = useState(() => new Set(regions.map(region => region.code)));
  const [cinematicRegion, setCinematicRegion] = useState(null);
  const islandRef = useRef(null);
  const regionHeaderExiting = useRef(false);
  const regionPopupTimeout = useRef(null);
  const commuteCityShortcutActive = useRef(false);

  const clearCinematicZoom = () => {
    clearTimeout(regionPopupTimeout.current);
    regionPopupTimeout.current = null;
    commuteCityShortcutActive.current = false;
    setCinematicRegion(null);
  }

  const enterRegion = (region) => {
    clearCinematicZoom();
    if (!region.direction) {
      if (region.holdsProjects) {
        setFocusRegion(region);
      } else {
        setOpenMiscWindow(region.code);
      }
    } else {
      setFocusDivision(region);
    }
  }

  useEffect(() => {
    const handleIslandKeyDown = (event) => {
      if (!islandVisible || focusRegion || focusDivision || accountMode || raceMode) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable='true']")) return;

      const digit = event.code.startsWith("Digit")
        ? event.code.slice(5)
        : event.code.startsWith("Numpad")
          ? event.code.slice(6)
          : null;

      if (digit === "1") {
        clearTimeout(regionPopupTimeout.current);
        regionPopupTimeout.current = null;
        commuteCityShortcutActive.current = false;
        setVisibleRegionCodes(new Set());
      } else if (digit === "8") {
        clearCinematicZoom();
      } else if (digit && Number(digit) >= 2 && Number(digit) <= 7) {
        const region = regions[Number(digit) - 2];
        if (region.code === "city") {
          if (commuteCityShortcutActive.current) {
            clearTimeout(regionPopupTimeout.current);
            regionPopupTimeout.current = null;
            commuteCityShortcutActive.current = false;
            setVisibleRegionCodes(previous => {
              const next = new Set(previous);
              next.delete(region.code);
              return next;
            });
            return;
          }

          commuteCityShortcutActive.current = true;
          setVisibleRegionCodes(previous => {
            const next = new Set(previous);
            next.delete(region.code);
            return next;
          });
          setCinematicRegion(region);
          regionPopupTimeout.current = setTimeout(() => {
            regionPopupTimeout.current = null;
            setVisibleRegionCodes(previous => new Set(previous).add(region.code));
          }, 1000);
        } else {
          setVisibleRegionCodes(previous => {
            const next = new Set(previous);
            if (next.has(region.code)) next.delete(region.code);
            else next.add(region.code);
            return next;
          });
        }
      }
    };

    document.addEventListener("keydown", handleIslandKeyDown);
    return () => document.removeEventListener("keydown", handleIslandKeyDown);
  }, [accountMode, focusDivision, focusRegion, islandVisible, raceMode]);

  useEffect(() => () => clearTimeout(regionPopupTimeout.current), []);

  const { data: regionProjects, mutate: getRegionProjects } = useMutation({
    mutationFn: () => focusDivision ? projectsAPI.getFromRegion(`${focusRegion.code}-${focusDivision.code}`)
    .then(res => res?.data?.projects.filter(project => project.visible != false || isAdmin)) : null,
  });

  const { data: dailyCollectible } = useQuery({
    queryKey: ["dailyCollectibleAvailable"],
    queryFn: () => collectiblesAPI.getDailyCollectibleStatus().then(res => res?.data),
  });

  useEffect(() => {
    if (!focusDivision?.projects) getRegionProjects();
    if (focusDivision && !focusDivision.image) setLoadedDivision(focusDivision);
    if (focusDivision) setIsDivisionExiting(false);
  }, [focusDivision]);

  useEffect(() => {
    if (regionProjects) setFocusDivision(prev => {return {...prev, projects: regionProjects}});
  }, [regionProjects]);

  const leaveRegion = () => {
    regionHeaderExiting.current = true;
    if (loadedDivision) setIsDivisionExiting(true);
    setFocusRegion(null);
    setFocusDivision(null);
  };

  const { mutate: getAccountCollectibleStatus } = useMutation({
    mutationFn: () => collectiblesAPI.getAccountCollectibleStatus().then(res => {
      if (res.data) setCardDraw("account");
    }),
  });

  useEffect(() => {
    if (islandVisible && !accountMode) {
      getAccountCollectibleStatus();
    }
  }, [islandVisible]);

  const backToRegion = () => {
    setReturningToRegion(true);
    if (loadedDivision) setIsDivisionExiting(true);
    setFocusDivision(null);
  }

  const cameraRegion = focusRegion || cinematicRegion;

  return (
    <motion.div
      ref={islandRef}
      className={`island ${islandVisible ? 'islandVisible' : ''} listMode-${listMode} returnButtonClicked-${returnButtonClicked}`}
      initial={{opacity: 0}}
      animate={{
        opacity: 1,
        transition: {ease: "easeInOut", duration: firstOpen ? 0.5 : 0.3, delay: firstOpen ? 2.75 : 0.2},
      }}
      exit={{
        opacity: 0,
        transition: {ease: "easeInOut", duration: 0.2},
      }}
      onAnimationComplete={() => {
        setFirstOpen(false);
        setIslandVisible(true);
      }}
      onClickCapture={event => {
        if (regionHeaderExiting.current) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <motion.div
        className="islandBlurDiv"
        initial={{opacity: 0}}
        animate={{
          opacity: cameraRegion && !focusDivision ? 1 : 0,
          transition: cameraRegion
            ? {
                ease: "easeInOut",
                duration: focusDivision ? 0.2 : 0.1,
                delay: focusDivision ? 0.2 : 0,
              }
            : {
                ease: "easeInOut",
                duration: 0.1,
                delay: 0.4,
              },
        }}
      >
        <img src={MainBlur} className="islandBlur" />
      </motion.div>
      <AnimatePresence>
        {!focusDivision && <motion.div
          key="smileIsle"
          className="smileIsle"
          initial={returningToRegion && focusRegion ? {
            opacity: 0,
            scale: focusRegion.zoom[0],
            x: `${focusRegion.zoom[1] * focusRegion.zoom[0]}%`,
            y: `${focusRegion.zoom[2] * focusRegion.zoom[0]}%`,
          } : { opacity: 0 }}
          animate={{
            opacity: 1,
            scale: cameraRegion ? cameraRegion.zoom[0] : 1,
            x: `${cameraRegion ? cameraRegion.zoom[1] * cameraRegion.zoom[0] : 0}%`,
            y: `${cameraRegion ? cameraRegion.zoom[2] * cameraRegion.zoom[0] : 0}%`,
            transition: {
              default: {
                ease: cameraRegion ? [.67, 0, .33, 1] : [.5, 0, .15, 1],
                duration: cameraRegion ? 0.5 : 0.6,
              },
            },
          }}
          exit={{
            opacity: 0,
            transition: {ease: "easeInOut", duration: 0.3},
          }}
        >
          <AnimatePresence>
            {!focusRegion && regions.map(region => (region.holdsProjects || !raceMode) && visibleRegionCodes.has(region.code) && <RegionName key={region.name} region={region} enterRegion={enterRegion} visible={!focusRegion} raceMode={raceMode} />)}
            {!focusRegion && dailyCollectible?.available && !raceMode &&
              <RegionName
                key="dailyCollectible"
                region={{
                  position: dailyCollectibleLocations[dailyCollectible.location].position,
                  arrow: [, dailyCollectibleLocations[dailyCollectible.location].arrow]
                }}
                visible={!focusRegion}
                raceMode={raceMode}
                dailyCollectible={true}
                setCardDraw={setCardDraw}
              />}
          </AnimatePresence>
          <div className="regionDivisions" style={{
            scale: 1 / focusRegion?.zoom[0]
          }}>
            <AnimatePresence>
              {!focusDivision && focusRegion && focusRegion.divisions?.map(division => <RegionName key={`${focusRegion.code}${division.code}`} region={division} enterRegion={enterRegion} raceMode={raceMode} returningToRegion={returningToRegion} setReturningToRegion={setReturningToRegion} />)}
            </AnimatePresence>
          </div>
          <img key={`${focusRegion?.name}-image` || "isle-image"} className="islandImage" draggable="false" src={SmileIsle} />
        </motion.div>}
      </AnimatePresence>
      <AnimatePresence onExitComplete={() => {
        regionHeaderExiting.current = false;
      }}>
        {focusRegion &&
          <motion.div className="regionHeader"
            initial={{opacity: 0}}
            animate={{opacity: 1, pointerEvents: "auto"}}
            exit={{opacity: 0, pointerEvents: "none"}}
            transition={{ease: "easeInOut", duration: 0.2}}
          >
            {isAdmin && <button className="returnFromRegion refreshButton" onClick={() => getRegionProjects()}>
              REFRESH
            </button>}
            <AnimatePresence>
              {focusDivision && <motion.div
                initial={{opacity: 0}}
                animate={{opacity: 1, pointerEvents: "auto"}}
                exit={{opacity: 0, pointerEvents: "none"}}
                transition={{ease: "easeInOut", duration: 0.2}}
              >
                <ProjectIcon key="backIcon" backToRegion={backToRegion} />
              </motion.div>}
            </AnimatePresence>
            <h2 className="regionHeaderName">{focusRegion.name.toUpperCase()}</h2>
            <h3 className="divisionHeaderPlaceholder">A</h3>
            <AnimatePresence>
              {focusDivision && <motion.h3
                className="divisionHeaderName"
                initial={{opacity: 0}}
                animate={{opacity: 1}}
                exit={{opacity: 0}}
                transition={{duration: 0.15, ease: "easeInOut"}}
              >
                {focusDivision.name.toUpperCase()}
              </motion.h3>}
            </AnimatePresence>
            {focusRegion && <ProjectIcon key="returnIcon" leaveRegion={leaveRegion} />}
          </motion.div>
        }
      </AnimatePresence>
      <AnimatePresence>
        {(focusRegion && !focusDivision && !raceMode) && <Mission key="mission" region={focusRegion} userRefresh={userRefresh} setCardDraw={setCardDraw} />}
      </AnimatePresence>
      {focusDivision && (focusDivision != loadedDivision) && focusDivision.image &&
        <img src={focusDivision.image} style={{display: "none"}} onLoad={() => {
          setLoadedDivision(focusDivision);
        }}/>
      }
      {loadedDivision && <motion.div
        className="regionPresence"
        initial={{opacity: 0}}
        animate={{opacity: isDivisionExiting ? 0 : 1, transition: {duration: isDivisionExiting ? 0.2 : 0.3, ease: "easeInOut"}}}
        onAnimationComplete={() => {
          if (isDivisionExiting) {
            setLoadedDivision(null);
            setIsDivisionExiting(false);
          }
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            className="regionDivision"
            key={loadedDivision.name}
            initial={{
              opacity: 0,
              x: loadedDivision.direction ? loadedDivision.direction[0] : 0,
              y: loadedDivision.direction ? loadedDivision.direction[1] : 0,
            }}
            animate={{
              opacity: 1,
              x: 0,
              y: 0,
              transition: {ease: [.1, .5, .67, 1], duration: 0.3},
            }}
            exit={{
              opacity: 0,
              x: loadedDivision.direction ? loadedDivision.direction[0] : 0,
              y: loadedDivision.direction ? loadedDivision.direction[1] : 0,
              transition: {ease: [.5, 0, 1, .67], duration: 0.2},
            }}
          >
            {loadedDivision?.projects && loadedDivision.projects.map(project =>
              <ProjectIcon key={project.name} project={project} setOpenProject={setOpenProject} raceMode={raceMode} raceProjects={raceProjects} checkRaceComplete={checkRaceComplete} />
            )}
            {loadedDivision?.image &&
              <img key={`${loadedDivision.name}-image`} className="islandImage" src={loadedDivision.image} draggable="false" alt="" />
            }
            {loadedDivision?.exit &&
              <ProjectIcon key={`${loadedDivision.name}-exit`} division={loadedDivision} setFocusDivision={setFocusDivision} otherDivision={focusRegion?.divisions.filter(division => division.name != loadedDivision.name)[0]} />
            }
          </motion.div>
        </AnimatePresence>
      </motion.div>}
    </motion.div>
  );
}

export default Island;