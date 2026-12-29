import { useQueryClient, useQuery, useMutation } from '@tanstack/react-query';
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import projectsAPI from "../api/ProjectsAPI.js";
import factoryAPI from "../api/FactoryAPI.js";
import missionsAPI from "../api/MissionsAPI.js";
import regions from "../constants/regions.js";
import "../stylesheets/Player.css";
import PlayIcon from "../assets/Play.svg";
import PauseIcon from "../assets/Pause.svg";
import RewindIcon from "../assets/Rewind.svg";
import LoopIcon from "../assets/Loop.svg";
import FullscreenIcon from "../assets/Fullscreen.svg";
import ExitFullscreenIcon from "../assets/Exit Fullscreen.svg";
import BackIcon from "../assets/Back.svg";
import CloseIcon from "../assets/Close.svg";
import LoadingIndicator from './LoadingIndicator.jsx';

const Player = (props) => {
  const { project_id, miniplayer, setMiniplayer, onMiniplayerReturn, miniplayerEnabled, setMiniplayerEnabled, miniplayerEligible, setMiniplayerEligible, exitPlayer, setOpenProject, setOpenPlayer, setOpenMiscWindow, loader, factoryMode, closeWindows } = props;
  const [contentReady, setContentReady] = useState(0);
  const [contentError, setContentError] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sliding, setSliding] = useState(false);
  const [looping, setLooping] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [buttonsShown, setButtonsShown] = useState(false);
  const [contentType, setContentType] = useState(null);
  const [projectLoaded, setProjectLoaded] = useState(false);
  const [miniplayerReturning, setMiniplayerReturning] = useState(false);
  const [playerContentOpenComplete, setPlayerContentOpenComplete] = useState(false);
  const [miniplayerTitleScrolling, setMiniplayerTitleScrolling] = useState(false);
  const client = useQueryClient();

  const mediaRef = useRef(null);
  const durationRef = useRef(0);
  const slidingRef = useRef(false);
  const playingRef = useRef(false);
  const positionRef = useRef(0);
  const lastPositionUpdateRef = useRef(0);
  const loopingRef = useRef(false);
  const isFullscreenRef = useRef(false);
  const fullscreenRef = useRef(null);
  const buttonsRef = useRef(0);
  const buttonsHoverRef = useRef(false);
  const miniplayerRef = useRef(miniplayer);
  const destructorRef = useRef(() => {});
  const missionProgressRef = useRef(0);

  const retryContentLoad = (media) => {
    const source = media.currentSrc || media.src;
    if (media.dataset.cacheRetrySrc == source) {
      console.error("Player content failed to load after a cache-bypass retry.");
      setContentError(true);
      return;
    }

    const retryURL = new URL(source);
    retryURL.searchParams.set("x-cache-retry", Date.now().toString());
    media.dataset.cacheRetrySrc = retryURL.href;
    media.src = retryURL.href;
    if (media instanceof HTMLMediaElement) media.load();
  };

  const { data: project } = useQuery({
    queryKey: [`project-${project_id}`],
    queryFn: () => {
      if (factoryMode) {
        return factoryAPI.getContent(project_id).then(res => res?.data?.factoryEvent);
      } else {
        return projectsAPI.getProject(project_id).then(res => {
          res.data.project.date = new Date(res.data.project.date);
          return res.data.project;
        });
      }
    },
  });

  const { mutate: submitMissionProgress } = useMutation({
    mutationFn: (time) => missionsAPI.submitMissionProgress(project.region.split("-")[0], time, project.missionCode),
    onSuccess: () => {
      client.invalidateQueries([`mission-${project.region.split("-")[0]}`]);
    }
  });

  useEffect(() => {
    if (!projectLoaded) return;

    const handleFullscreenChange = () => {
      setFullscreen(document.fullscreenElement);
      isFullscreenRef.current = document.fullscreenElement;
    }

    const handleKeyDown = (e) => {
      if (e.code == "Space") {
        e.preventDefault();
        galleryNext();
        playPause();
        showButtons();
      } else if (e.code == "ArrowRight" || e.code == "KeyD") {
        galleryNext();
      } else if (e.code == "ArrowLeft" || e.code == "KeyA") {
        galleryPrev();
      } else if (e.code == "KeyF") {
        if (!miniplayerRef.current) toggleFullscreen();
      } else if (e.code == "KeyR") {
        rewind();
        showButtons();
      } else if (e.code == "KeyL") {
        loop();
        showButtons();
      } else if (e.code == "KeyP") {
        playPause();
        showButtons();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      if (playingRef.current) {
        submitMissionProgress((performance.now() - missionProgressRef.current) / 1000);
      }
      if (mediaRef.current) {
        mediaRef.current.pause();
        setPosition(0);
        setPlaying(false);
      }
    }
  }, [projectLoaded]);

  useEffect(() => {
    if (project) {
      setProjectLoaded(true);
    }
  }, [project]);

  useEffect(() => {
    slidingRef.current = sliding;
  }, [sliding]);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    if (!miniplayer || !playing) return;

    const checkInterval = setInterval(() => {
      submitMissionProgress((performance.now() - missionProgressRef.current) / 1000);
      missionProgressRef.current = performance.now();
    }, 1000);

    return () => clearInterval(checkInterval);
  }, [miniplayer, playing]);

  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  useEffect(() => {
    loopingRef.current = looping;
  }, [looping]);

  useEffect(() => {
    miniplayerRef.current = miniplayer;
  }, [miniplayer]);

  useEffect(() => {
    if (project && setMiniplayerEligible) setMiniplayerEligible(!factoryMode && (project.contentType == "audio" || (project.contentType == "musicVideo" && contentType == "audio")));
  }, [project, contentType]);

  const processMedia = (media) => {
    const handleTimeUpdate = () => {
      if (!slidingRef.current) {
        const currentTime = Math.min(durationRef.current, media.currentTime);
        positionRef.current = currentTime;

        const now = performance.now();
        if (now - lastPositionUpdateRef.current >= 50) {
          lastPositionUpdateRef.current = now;
          setPosition(currentTime);
        }
      }
    };

    const handleEnd = () => {
      setPlaying(false);
      submitMissionProgress((performance.now() - missionProgressRef.current) / 1000);
    };

    const handleLoad = () => {
      setDuration(Math.floor(media.duration));
      durationRef.current = Math.floor(media.duration);
      onContentReady();
    }

    media.addEventListener('timeupdate', handleTimeUpdate);
    media.addEventListener('ended', handleEnd);
    if (contentType == "audio") media.addEventListener('loadedmetadata', handleLoad);

    return () => {
      media.removeEventListener('timeupdate', handleTimeUpdate);
      media.removeEventListener('ended', handleEnd);
      media.removeEventListener('loadedmetadata', handleLoad);
    };
  }

  useEffect(() => {
    if (project?.contentType == "musicVideo") setContentType("video");
    else setContentType(project?.contentType);
  }, [project?.content]);

  useEffect(() => {
    if (contentType == "audio") {
      const audio = new Audio(project.content[0 + (project.contentType == "musicVideo")]);
      mediaRef.current = audio;
      const onError = () => retryContentLoad(audio);
      audio.addEventListener("error", onError);
      const removeMediaListeners = processMedia(audio);
      destructorRef.current = () => {
        audio.removeEventListener("error", onError);
        removeMediaListeners();
      };
    }
    return () => {
      if (destructorRef.current) destructorRef.current();
    }
  }, [contentType]);

  useEffect(() => {
    setContentError(false);
  }, [project_id, contentType]);

  const rewind = () => {
    if (!mediaRef.current) return;

    mediaRef.current.currentTime = 0;
    setPosition(0);
    positionRef.current = 0;
  };

  const playPause = () => {
    if (!mediaRef.current) return;

    if (!playingRef.current) {
      if (positionRef.current >= durationRef.current) rewind();
      mediaRef.current.play();
      setPlaying(true);
      missionProgressRef.current = performance.now();
    } else {
      mediaRef.current.pause();
      setPlaying(false);
      submitMissionProgress((performance.now() - missionProgressRef.current) / 1000);
    }
  };

  const loop = () => {
    mediaRef.current.loop = !mediaRef.current.loop;
    setLooping(prev => !prev);
    loopingRef.current = !loopingRef.current;
  };

  const showButtons = () => {
    if (!isFullscreenRef.current) return;
    setButtonsShown(true);
    const id = buttonsRef.current + 1;
    buttonsRef.current = id;
    setTimeout(() => {
      if (buttonsRef.current == id && !buttonsHoverRef.current) {
        setButtonsShown(false);
      }
    }, 2000);
  };

  const buttonsHover = () => {
    buttonsHoverRef.current = true;
    showButtons();
  }

  const toggleFullscreen = async () => {
    if (isFullscreenRef.current) await document.exitFullscreen();
    else {
      await fullscreenRef.current.requestFullscreen();
      setButtonsShown(true);
      showButtons();
    }
  };

  const changePosition = (e) => {
    setPosition(e.target.value);
  };

  const positionMouseDown = () => {
    slidingRef.current = true;
    setSliding(true);
  };

  const positionMouseUp = () => {
    mediaRef.current.currentTime = position;
    if (position >= duration) {
      if (looping) {
        rewind();
      } else {
        mediaRef.current.pause();
        submitMissionProgress((performance.now() - missionProgressRef.current) / 1000);
        setPlaying(false);
      }
    }
    slidingRef.current = false;
    setSliding(false);
  };

  const onVideoLoaded = () => {
    window.requestAnimationFrame(() => {
      setTimeout(() => {
        mediaRef.current.currentTime = 0.001;
      }, 300);
    });
  }

  const onContentReady = () => {
    window.requestAnimationFrame(() => {
      if (contentType == "video") {
        setDuration(Math.floor(mediaRef.current.duration));
        durationRef.current = Math.floor(mediaRef.current.duration);
        destructorRef.current = processMedia(mediaRef.current);
      }
      setContentReady(prev => prev + 1);
    });
  };

  const receiveClick = (e) => {
    e.stopPropagation();
  };

  const galleryPrev = () => {
    setGalleryIndex(prev => prev == 0 ? project.content.length - 1 : prev - 1);
  };

  const galleryNext = () => {
    setGalleryIndex(prev => prev == project.content.length - 1 ? 0 : prev + 1);
  };

  const backToProject = () => {
    closeWindows();
    if (!miniplayerEnabled || !miniplayerEligible) setOpenPlayer(null);
    if (!factoryMode) setOpenProject(project_id);
    else setOpenMiscWindow("factory");
  };

  const switchContentType = () => {
    mediaRef.current.pause();
    setPlaying(false);
    submitMissionProgress((performance.now() - missionProgressRef.current) / 1000);
    setContentReady(0);
    setPlayerContentOpenComplete(false);
    if (contentType == "audio") setContentType("video");
    else setContentType("audio");
    rewind();
  };

  const toggleMiniplayer = () => {
    setMiniplayerEnabled(prev => !prev);
  }

  const reopenPlayer = () => {
    setMiniplayerReturning(true);
    setMiniplayerTitleScrolling(true);
    onMiniplayerReturn?.();
    setMiniplayer(false);
  };

  const onTitleAnimationEnd = (event) => {
    if (event.animationName == "playerTitleTrackFadeOut") {
      setMiniplayerTitleScrolling(false);
    } else if (event.animationName == "playerTitleTrackFadeIn") {
      setMiniplayerReturning(false);
    }
  };

  const onPlayerContentAnimationEnd = (event) => {
    if (event.animationName == "playerContentOpen") {
      setPlayerContentOpenComplete(true);
    }
  };

  return (
    <>
      {!contentType && !loader && <LoadingIndicator />}
      <div style={{
        display: contentType ? "flex" : "none",
        '--project-color': factoryMode ? "#cccccb" : regions.filter(region => region.code == project?.region?.split("-")[0])[0]?.color || null,
      }} className={`playerWindow ${playerContentOpenComplete && "playerContentOpenComplete"} ${loader && "playerLoader"} ${miniplayer && "projectMiniplayer"} ${miniplayerReturning && "projectMiniplayerReturn"}`} onClick={receiveClick}>
        <button className="miniplayerActionButton miniplayerReopenButton" onClick={reopenPlayer}>
          <img className="playerControlIcon" src={FullscreenIcon} />
        </button>
        <button className="miniplayerActionButton miniplayerCloseButton" onClick={exitPlayer}>
          <img className="playerControlIcon" src={CloseIcon} />
        </button>
        {project && <div className="projectPlayer">
          <div className="playerHeader">
            <div className="playerHeaderButton playerHeaderLeft" onClick={backToProject}>BACK</div>
            <div className="playerTitleScroller">
              <div className={`playerTitleTrack ${(miniplayer || miniplayerTitleScrolling) && "playerTitleTrackScrolling"}`}>
                <h1 className="playerTitle playerTitleTwo">{project.name.toUpperCase()}</h1>
                <h1 className="playerTitle playerTitleOne" onAnimationEnd={onTitleAnimationEnd}>{project.name.toUpperCase()}</h1>
              </div>
            </div>
            <div className="playerHeaderButton playerHeaderRight" onClick={exitPlayer}>CLOSE</div>
          </div>
          <AnimatePresence>
            {!contentError && (contentReady < (contentType == "audio" ? 2 : contentType == "video" ? 1 : project.content.length)) &&
              <motion.div
                className="loadingIndicatorDiv"
                animate={{opacity: 1}}
                exit={{opacity: 0}}
                transition={{duration: 0.1}}
              >
                <LoadingIndicator baseColor={factoryMode ? "#cccccb" : regions.filter(region => region.code == project?.region?.split("-")[0])[0]?.color || null}/>
              </motion.div>
            }
          </AnimatePresence>
          {contentError && <div className="playerLoadingIndicator playerContentError" role="alert">
            Player content failed to load. Please try again later.
          </div>}
          <div className={`playerContent ${(contentReady >= (contentType == "audio" ? 2 : contentType == "video" ? 1 : project.content.length)) && "playerContentReady"} ${fullscreen && "playerContentFullscreen"}`} onAnimationEnd={onPlayerContentAnimationEnd}>
            <div className={`fullscreenInterface ${fullscreen && "fullscreenInterfaceOpen"} ${fullscreen && !buttonsShown && "fullscreenInterfaceFocus"}`} ref={fullscreenRef} onMouseMove={showButtons} onClick={showButtons}>
              <div className="playerContentGrid">
                {contentType == "video" ? <video className="playerImage" ref={mediaRef} src={project.content[0]} onError={(event) => retryContentLoad(event.currentTarget)} onSeeked={onContentReady} onLoadedData={onVideoLoaded} onClick={playPause} />
                : <img className="playerImage" onError={(event) => retryContentLoad(event.currentTarget)} onLoad={onContentReady} src={project.content[(contentType == "audio") + (project.contentType == "musicVideo") + ((contentType == "gallery") * galleryIndex)]} onClick={playPause} />
                }
                {contentType == "gallery" && project.content.map(image =>
                  <img className="playerImage playerImageLoader" src={image} onError={(event) => retryContentLoad(event.currentTarget)} onLoad={onContentReady}/>
                )}
              </div>
              {fullscreen && <div className={`fullscreenButtons ${!buttonsShown && "fullscreenButtonsHidden"} ${contentType == "image" ? "fullscreenButtonsSmall" : contentType == "gallery" ? "fullscreenButtonsGallery" : null}`} onMouseEnter={buttonsHover} onMouseLeave={() => {buttonsHoverRef.current = false}}>
                {(contentType == "audio" || contentType == "video") && <>
                  <div className="playerControl" onClick={rewind}><img className="playerControlIcon" src={RewindIcon} /></div>
                  <div className="playerControl" onClick={playPause}><img src={playing ? PauseIcon : PlayIcon} className="playerControlIcon" /></div>
                  <div className={`playerControl ${looping && "playerControlOn"}`} onClick={loop}><img src={LoopIcon} className="playerControlIcon" /></div>
                  <p className="playerSliderText playerSliderLeft">
                    {Math.floor(position / 60)}:{Math.floor(position % 60).toString().padStart(2, "0")}
                  </p>
                  {mediaRef.current && <input
                    className="playerSlider"
                    style={{ '--slider-progress': `${duration > 0 ? (position / duration) * 100 : 0}%` }}
                    type="range"
                    min="0"
                    step="0.01"
                    max={duration}
                    value={position}
                    onChange={changePosition}
                    onMouseDown={positionMouseDown}
                    onTouchStart={positionMouseDown}
                    onTouchEnd={positionMouseUp}
                    onMouseUp={positionMouseUp}
                  />}
                  <p className="playerSliderText playerSliderRight">
                    {Math.floor(duration / 60)}:{Math.floor(duration % 60).toString().padStart(2, "0")}
                  </p>
                </>}
                {contentType == "gallery" && <>
                  <p className="playerGalleryTitle">{project.contentNames[galleryIndex]}</p>
                  <div className="playerGalleryButton" onClick={galleryPrev}><img className="playerGalleryButtonIcon" src={BackIcon} /></div>
                  <p className="playerGalleryText">{galleryIndex + 1} of {project.content.length}</p>
                  <div className="playerGalleryButton" onClick={galleryNext}><img className="playerGalleryButtonIcon" src={PlayIcon} /></div>
                </>}
                <div className="playerControl" onClick={toggleFullscreen}><img src={ExitFullscreenIcon} className="playerControlIcon" /></div>
              </div>}
            </div>
          </div>
          <div className={`playerControls ${(contentReady >= (contentType == "audio" ? 2 : contentType == "video" ? 1 : project.content.length)) && "playerControlsReady"}`}>
            {(contentType == "audio" || contentType == "video") && <>
              <div className="playerControlsTop">
                <div className="playerControl" onClick={rewind}><img className="playerControlIcon" src={RewindIcon} /></div>
                <div className="playerControl" onClick={playPause}><img src={playing ? PauseIcon : PlayIcon} className="playerControlIcon" /></div>
                <div className={`playerControl ${looping && "playerControlOn"}`} onClick={loop}><img src={LoopIcon} className="playerControlIcon" /></div>
              </div>
              <div className="playerControlsBottom">
                <p className="playerSliderText playerSliderLeft">
                  {Math.floor(position / 60)}:{Math.floor(position % 60).toString().padStart(2, "0")}
                </p>
                {mediaRef.current ? <input
                  className="playerSlider"
                  style={{ '--slider-progress': `${duration > 0 ? (position / duration) * 100 : 0}%` }}
                  type="range"
                  min="0"
                  step="0.01"
                  max={duration}
                  value={position}
                  onChange={changePosition}
                  onMouseDown={positionMouseDown}
                  onTouchStart={positionMouseDown}
                  onTouchEnd={positionMouseUp}
                  onMouseUp={positionMouseUp}
                /> : <input type="range" className="playerSlider" key="range-loader" />}
                <p className="playerSliderText playerSliderRight">
                  {Math.floor(duration / 60)}:{Math.floor(duration % 60).toString().padStart(2, "0")}
                </p>
              </div>
            </>}
            {project.contentType == "gallery" && <>
              <div className="playerGalleryTitleGrid">
                <p className="playerGalleryTitle">{project.contentNames[galleryIndex]}</p>
                {project.contentNames.map(name => <p className="playerGalleryTitle playerGalleryTitleLoader">{name}</p>)}
              </div>
              <div className="playerControlsTop">
                <div className="playerGalleryButton" onClick={galleryPrev}><img className="playerGalleryButtonIcon" src={BackIcon} /></div>
                <p className="playerGalleryText">{galleryIndex + 1} of {project.content.length}</p>
                <div className="playerGalleryButton" onClick={galleryNext}><img className="playerGalleryButtonIcon" src={PlayIcon} /></div>
              </div>
            </>}
            <div className="playerLeftButtons">
              {project.contentType == "musicVideo" && <div className="playerSideButton playerSwitchButton" onClick={switchContentType}>
              <p>{contentType == "audio" ? "SWITCH TO VIDEO" : "SWITCH TO AUDIO"}</p>
              </div>}
              {(!factoryMode && (project.contentType == "audio" || (project.contentType == "musicVideo" && contentType == "audio"))) && <div className="playerSideButton toggleMiniplayerButton" onClick={toggleMiniplayer}>
                <div className={`checkbox ${miniplayerEnabled && "enabled"}`}>✔</div>
                <p>CONTINUE WHEN CLOSED</p>
              </div>}
            </div>
            <div className="playerSideButton playerFullscreenButton" onClick={toggleFullscreen}><img className="playerSideButtonIcon" src={FullscreenIcon} /></div>
          </div>
        </div>}
      </div>
    </>
  );
};

export default Player;