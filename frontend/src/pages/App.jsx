import '../stylesheets/App.css'
import '../stylesheets/fonts.css'
import { useState, useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import adminAPI from "../api/AdminAPI.js";
import userAPI from "../api/UserAPI.js";
import projectsAPI from '../api/ProjectsAPI.js';
import racesAPI from '../api/RacesAPI.js';
import UpdatesBox from '../components/UpdatesBox.jsx';
import DailyRaces from '../components/DailyRaces.jsx';
import Factory from '../components/Factory.jsx';
import RaceBox from '../components/RaceBox.jsx';
import Island from '../components/Island.jsx';
import Project from '../components/Project.jsx';
import Player from '../components/Player.jsx';
import GroupList from '../components/GroupList.jsx';
import SideMenu from '../components/SideMenu.jsx';
import MoreGroups from '../components/MoreGroups.jsx';
import RightSideMenu from '../components/RightSideMenu.jsx';
import About from '../components/About.jsx';
import imagesToLoad from '../constants/imagesToLoad.js';
import WillBergLogo from '../assets/WillBergLogo.png';
import Collectibles from '../components/Collectibles.jsx';
import CollectibleInfo from '../components/CollectibleInfo.jsx';
import CardDraw from '../components/CardDraw.jsx';
import Account from '../components/Account.jsx';

function App() {
  const [mobileNoticeDismissed, setMobileNoticeDismissed] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [allUpdatesOpen, setAllUpdatesOpen] = useState(false);
  const [openProject, setOpenProject] = useState(null);
  const [openPlayer, setOpenPlayer] = useState(null);
  const [selectedCollectible, setSelectedCollectible] = useState(null);
  const [factoryMode, setFactoryMode] = useState(false);
  const [openMiscWindow, setOpenMiscWindow] = useState(null);
  const [initialLoad, setInitialLoad] = useState(imagesToLoad.length);
  const [beginLoad, setBeginLoad] = useState(false);
  const [menu, setMenu] = useState("Map");
  const [listMode, setListMode] = useState(true);
  const [returnButtonClicked, setReturnButtonClicked] = useState(false);
  const [mapSelected, setMapSelected] = useState(true);
  const [firstOpen, setFirstOpen] = useState(true);
  const [mainHeadingReady, setMainHeadingReady] = useState(false);
  const [focusRegion, setFocusRegion] = useState(null);
  const [focusDivision, setFocusDivision] = useState(null);
  const [isDivisionExiting, setIsDivisionExiting] = useState(false);
  const [raceProjects, setRaceProjects] = useState(null);
  const [raceCode, setRaceCode] = useState(null);
  const [raceDate, setRaceDate] = useState(null);
  const [raceLevel, setRaceLevel] = useState(-1);
  const [raceTime, setRaceTime] = useState(-1);
  const [raceResults, setRaceResults] = useState(null);
  const [doStrikeThrough, setDoStrikeThrough] = useState(false);
  const [miniplayer, setMiniplayer] = useState(false);
  const [miniplayerEnabled, setMiniplayerEnabled] = useState(false);
  const [miniplayerEligible, setMiniplayerEligible] = useState(false);
  const [playerReturningFromMiniplayer, setPlayerReturningFromMiniplayer] = useState(false);
  const [playerIndex, setPlayerIndex] = useState(1);
  const [cardDraw, setCardDraw] = useState(null);
  const [accountMode, setAccountMode] = useState(null);
  const [signedIn, setSignedIn] = useState(false);
  const signedInRef = useRef(false);
  const checkIntervalRef = useRef(null);
  const client = useQueryClient();
  const navigate = useNavigate();

  // Verify whether the user's access tokens are valid upon page load, from which further setup actions are performed
  useEffect(() => {
    userVerify();
    adminVerify();
  }, []);

  // Determine whether the user's admin access token is valid, and then attempt a refresh with the refresh token
  const { mutate: adminVerify } = useMutation({
    mutationFn: () => adminAPI.verify(),
    onSuccess: (res) => {
      setIsAdmin(res.data);
      adminRefresh();
    },
  });

  // Attempt renewal of admin tokens, and revoke admin privileges if unsuccessful
  const { mutate: adminRefresh } = useMutation({
    mutationFn: () => adminAPI.refresh(),
    onSuccess: (res) => setIsAdmin(res.data),
  });

  // Determine whether the user's standard access token is valid, and then attempt a refresh with the refresh token
  const { mutate: userVerify, isError: userVerifyFailed } = useMutation({
    mutationFn: () => userAPI.verify(),
    onSuccess: (res) => {
      userRefresh();
    },
  });

  // Attempt renewal of user tokens; if renewal fails, acquire a new user
  const { mutate: userRefresh } = useMutation({
    mutationFn: () => userAPI.refresh(),
    onSuccess: (res) => {
      if (!res.data) {
        getUser();
      } else {
        checkIsVerified();
      }
    }
  });

  // Acquire new user access token
  const { mutate: getUser } = useMutation({
    mutationFn: () => userAPI.getUser(),
  });

  // Remove admin access token, remove admin refresh token, and revoke admin privileges
  const { mutate: signOut } = useMutation({
    mutationFn: adminAPI.signOut,
    onSuccess: () => setIsAdmin(false),
  });

  const { mutate: checkIsVerified } = useMutation({
    mutationFn: () => userAPI.isVerified().then(res => {
      if (res?.data) {
        signedInRef.current = true;
        setSignedIn(res.data);
      }
    })
  });

  const { data: groupProjects, isPending: gettingProjects, mutate: getGroupProjects } = useMutation({
    mutationFn: (group) => projectsAPI.getFromGroup(group)
      .then(res => res?.data?.projects?.map(project => ({
        ...project,
        date: new Date(project.date),
      }))),
  });

  const toggleSeeMore = async () => {
    client.invalidateQueries(["updates"]);
    if (allUpdatesOpen) {
      setAllUpdatesOpen(false);
      document.body.style.overflowY = "visible";
      document.body.style.overscrollBehavior = "auto";
    } else {
      setAllUpdatesOpen(true);
      document.body.style.overflowY = "hidden";
      document.body.style.overscrollBehavior = "none";
    }
  }

  const toAdminPanel = () => {
    navigate("/admin");
  };

  const closeWindows = () => {
    setPlayerReturningFromMiniplayer(false);
    setOpenProject(null);
    setFactoryMode(false);
    setOpenMiscWindow(null);
  };

  const returnPlayerFromMiniplayer = () => {
    setPlayerReturningFromMiniplayer(true);
  };

  const exitPlayer = () => {
    if (miniplayerEnabled && miniplayerEligible) {
      if (miniplayer) {
        setMiniplayer(false);
        setOpenPlayer(null);
      } else {
        setMiniplayer(true);
      }
    } else {
      setMiniplayer(false);
      setOpenPlayer(null);
    }
    closeWindows();
  }

  const onElementLoad = () => {
    setInitialLoad(prev => Math.max(prev - 1, 0));
  }

  const returnToList = () => {
    setReturnButtonClicked(true);
    setListMode(true);
    setMenu("Map");
    if (menu == "Map") {
      setTimeout(() => {
        setReturnButtonClicked(false);
        setIsDivisionExiting(true);
        setFocusRegion(null);
        setFocusDivision(null);
      }, 300);
    } else {
      setReturnButtonClicked(false);
    }
  }

  const onMapClick = () => {
    setIsDivisionExiting(true);
    setFocusRegion(null);
    setFocusDivision(null);
    if (!listMode) {
      returnToList();
    }
  }

  const { mutate: getRace } = useMutation({
    mutationFn: (level) => racesAPI.initiateRace(level)
      .then(res => {
        onMapClick();
        setRaceProjects(res?.data?.projects);
        setRaceCode(res?.data?.code);
        setRaceDate(res?.data?.date);
        setRaceResults(null);
        setRaceLevel(level);
        setRaceTime(-1);
        closeWindows();
    })
  });

  const { mutate: submitRace } = useMutation({
    mutationFn: () => {
      const score = Math.floor((performance.now() - raceTime) / 1000);
      setRaceResults(score);
      racesAPI.submitRace(raceLevel, score, raceCode);
    },
    onSuccess: () => {
      setRaceCode(null);
      client.invalidateQueries(["races"]);
    }
  });

  const checkRaceComplete = () => {
    setDoStrikeThrough(!doStrikeThrough);
    if (raceProjects?.every(raceProject => raceProject.found)) {
      submitRace();
    }
  };

  const exitRaceResults = () => {
    if (raceResults) {
      client.invalidateQueries(["races"]);
      onMapClick();
      setRaceLevel(-1);
      setRaceDate(null);
      setRaceResults(null);
      setRaceProjects(null);
      setOpenMiscWindow("races");
    }
  };

  const openFactoryPlayer = (projectId) => {
    setOpenMiscWindow(null);
    setFactoryMode(true);
    setMiniplayer(false);
    setOpenPlayer(projectId);
  }

  useEffect(() => {
    setTimeout(() => {
      setBeginLoad(true);
    }, 500);
  }, [mainHeadingReady]);

  const onTradeSuccess = () => {
    setSelectedCollectible(previous => {
      return {
        ...previous,
        collectible: {
          ...previous.collectible,
          count: previous.collectible.count - 4,
        },
      };
    });
  };

  const accountWindowClick = (e) => {
    if (e.target == e.currentTarget) setAccountMode(null);
  };

  const { mutate: userSignOut } = useMutation({
    mutationFn: userAPI.signOut,
    onSuccess: () => {
      userVerify();
      setSignedIn(false);
      signedInRef.current = false;
      onMapClick();
    },
  });

  return (
    <div id="app">
      {!mobileNoticeDismissed && <div className="windowOnTop mobileNoticeOverlay">
        <div className="mobileNoticeWindow" role="dialog" aria-modal="true" aria-labelledby="mobileNoticeTitle">
          <p className="mobileNoticeTitle"><strong>NOTE:</strong></p>
          <p className="mobileNoticeDescription">The mobile version of this website is not complete yet. For the full experience, please visit this website on a desktop. Thank you!</p>
          <button className="mobileNoticeButton" onClick={() => setMobileNoticeDismissed(true)}>GOT IT!</button>
        </div>
      </div>}
      <div
        className={`mainHeading ${initialLoad <= 0 ? "mainHeadingLoaded" : "mainHeadingLoading"} firstOpen-${firstOpen} listMode-${listMode}`}
        style={{display: mainHeadingReady ? "block" : "none"}}
        onClick={() => !firstOpen ? onMapClick() : null}
      >
        <img className="willBergLogo" src={WillBergLogo} onLoad={() => setMainHeadingReady(true)} />
        <div className="mainLoadingText"><p>Loading website...</p></div>
      </div>
      <AnimatePresence initial={false}>
        {(raceLevel == -1 && initialLoad <= 0) &&
          <motion.div
            exit={{opacity: 0, transition: {duration: 0.2, ease: "easeInOut"}}}
            className="sideMenuContainer"
          >
            <SideMenu getGroupProjects={getGroupProjects} setMenu={setMenu} menu={menu} loaded={initialLoad <= 0} listMode={listMode} setListMode={setListMode} setMapSelected={setMapSelected} firstOpen={firstOpen} onMapClick={onMapClick} />
          </motion.div>
        }
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {(raceLevel == -1 && initialLoad <= 0) &&
          <motion.div
            exit={{opacity: 0, transition: {duration: 0.2, ease: "easeInOut"}}}
            className="rightSideMenuContainer"
          >
            <RightSideMenu setMenu={setMenu} listMode={listMode} setListMode={setListMode} firstOpen={firstOpen} />
          </motion.div>
        }
      </AnimatePresence>
      {isAdmin &&
        <div style={{position: "fixed", right: "10px", top: 0, zIndex: 4, display: "flex", gap: "10px", height: "36px", alignItems: "center"}}>
          <p style={{margin: "0"}}>Logged in as admin</p>
          <button style={{margin: "0"}} onClick={toAdminPanel}>Admin Panel</button>
          <button style={{margin: "0"}} onClick={signOut}>Sign Out</button>
        </div>
      }
      <AnimatePresence>
        {(menu != "Map" && menu != "More Groups" && menu != "About" && menu != "Collectibles") &&
          <GroupList group={menu} groupProjects={groupProjects} setOpenProject={setOpenProject} setOpenPlayer={setOpenPlayer} setMiniplayer={setMiniplayer} getGroupProjects={getGroupProjects} setMenu={setMenu} setPlayerIndex={setPlayerIndex} />
        }
      </AnimatePresence>
      <AnimatePresence>
        {initialLoad <= 0 && menu == "More Groups" &&
          <MoreGroups getGroupProjects={getGroupProjects} setMenu={setMenu} />
        }
      </AnimatePresence>
      <AnimatePresence>
        {(menu == "About") &&
          <About />
        }
      </AnimatePresence>
      <AnimatePresence>
        {(menu == "Collectibles") &&
          <Collectibles userRefresh={userRefresh} setSelectedCollectible={setSelectedCollectible} setAccountMode={setAccountMode} signedIn={signedIn} signOut={userSignOut} />
        }
      </AnimatePresence>
      {openPlayer && <div
        className={`windowOnTop ${miniplayer ? "hidden" : openProject ? "hiddenImmediate" : playerReturningFromMiniplayer && "return"}`}
        onClick={exitPlayer}
        onTransitionEnd={(event) => {
          if (event.target == event.currentTarget && event.propertyName == "background-color") {
            setPlayerReturningFromMiniplayer(false);
          }
        }}
      >
        {openPlayer && <Player key={`${openPlayer}-player-${playerIndex}`} project_id={openPlayer} miniplayer={miniplayer} setMiniplayer={setMiniplayer} onMiniplayerReturn={returnPlayerFromMiniplayer} exitPlayer={exitPlayer} miniplayerEnabled={miniplayerEnabled} setMiniplayerEnabled={setMiniplayerEnabled} miniplayerEligible={miniplayerEligible} setMiniplayerEligible={setMiniplayerEligible} closeWindows={closeWindows} setOpenProject={setOpenProject} setOpenPlayer={setOpenPlayer} userRefresh={userRefresh} factoryMode={factoryMode} setOpenMiscWindow={setOpenMiscWindow} />}
      </div>}
      {openProject && <div className={"windowOnTop"} onClick={closeWindows}>
        {openProject && <Project project_id={openProject} key={openProject} setPlayerIndex={setPlayerIndex} closeWindows={closeWindows} userRefresh={userRefresh} isAdmin={isAdmin} setOpenPlayer={setOpenPlayer} setMiniplayer={setMiniplayer} />}
      </div>}
      {(openMiscWindow == "updates") && <div className="windowOnTop" onClick={closeWindows}>
        <UpdatesBox allUpdatesOpen={true} isAdmin={isAdmin} full={true} toggleSeeMore={toggleSeeMore} userVerifyFailed={userVerifyFailed} userRefresh={userRefresh} closeWindows={closeWindows} />
      </div>}
      {(openMiscWindow == "races" && !cardDraw) && <div className="windowOnTop" onClick={closeWindows}>
        <DailyRaces closeWindows={closeWindows} getRace={getRace} userRefresh={userRefresh} setCardDraw={setCardDraw} />
      </div>}
      {(openMiscWindow == "factory" && !cardDraw) && <div className="windowOnTop" onClick={closeWindows}>
        <Factory closeWindows={closeWindows} isAdmin={isAdmin} openFactoryPlayer={openFactoryPlayer} userRefresh={userRefresh} setCardDraw={setCardDraw} />
      </div>}
      {(initialLoad > 0 && beginLoad) && <>
        <Player project_id="6a5d8bec5882a9c7eed13cba" loader={true} userRefresh={userRefresh} />
        {imagesToLoad.map(image => <img key={image} src={image} className="imageLoader" onLoad={onElementLoad} />)}
      </>}
      <AnimatePresence>
        {(initialLoad <= 0 && menu == "Map") &&
          <Island focusRegion={focusRegion} setFocusRegion={setFocusRegion} focusDivision={focusDivision} setFocusDivision={setFocusDivision} accountMode={accountMode}
            isDivisionExiting={isDivisionExiting} setIsDivisionExiting={setIsDivisionExiting} setOpenProject={setOpenProject} isAdmin={isAdmin} userRefresh={userRefresh}
            setOpenMiscWindow={setOpenMiscWindow} firstOpen={firstOpen} setFirstOpen={setFirstOpen} listMode={listMode} returnButtonClicked={returnButtonClicked}
            mapSelected={mapSelected} raceMode={raceLevel != -1} raceProjects={raceProjects} checkRaceComplete={checkRaceComplete} setCardDraw={setCardDraw}
          />
        }
      </AnimatePresence>
      {(raceLevel != -1) && <div className={`windowOnTop ${raceTime != -1 && (raceResults ? "return" : "hidden")}`} onClick={exitRaceResults}>
        <RaceBox projects={raceProjects} startTime={raceTime} setStartTime={setRaceTime} raceResults={raceResults} exitRaceResults={exitRaceResults} raceLevel={raceLevel} raceDate={raceDate} />
      </div>}
      {(selectedCollectible && !cardDraw) && <div className="windowOnTop" onClick={() => setSelectedCollectible(null)}>
        <CollectibleInfo
          collectible={selectedCollectible.collectible}
          totalInRarity={selectedCollectible.totalInRarity}
          onClose={() => setSelectedCollectible(null)}
          isAdmin={isAdmin}
          setCardDraw={setCardDraw}
        />
      </div>}
      {cardDraw && <div className="windowOnTop" onClick={() => setCardDraw(null)}>
        <CardDraw type={cardDraw} closeWindows={() => setCardDraw(null)} onTradeSuccess={onTradeSuccess} />
      </div>}
      {accountMode && <div className="windowOnTop" onMouseDown={accountWindowClick}>
        <Account mode={accountMode} onClose={() => setAccountMode(null)} signedIn={signedIn} signedInRef={signedInRef} checkIsVerified={checkIsVerified} checkIntervalRef={checkIntervalRef} userRefresh={userRefresh} onMapClick={onMapClick} />
      </div>}
      <AnimatePresence>
        {!listMode && <motion.div
          className="returnButton"
          initial={{opacity: 0}}
          animate={{
            opacity: 1,
            transition: {duration: 0.3, ease: "easeInOut", delay: 0.3}
          }}
          exit={{
            opacity: 0,
            transition: {duration: 0.3, ease: "easeInOut"}
          }}
          onClick={returnToList}
        >
          RETURN
        </motion.div>}
      </AnimatePresence>
    </div>
  )
}

export default App
