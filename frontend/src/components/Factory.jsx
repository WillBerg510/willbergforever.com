import '../stylesheets/Factory.css';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, steps } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import factoryAPI from '../api/FactoryAPI.js';
import collectiblesAPI from '../api/CollectiblesAPI.js';
import factoryParts from '../constants/factoryParts.js';
import Found from '../assets/Right.png';
import Needed from '../assets/Wrong.png';
import ViewIcon from "../assets/View.svg";
import CollectiblesIcon from "../assets/Three Collectibles.svg";

const framerate = 28;

const factoryAnimationFrames = Object.entries(
  import.meta.glob('../assets/Factory Animation/Factory*.png', {
    eager: true,
    import: 'default',
    query: '?url'
  })
).sort(([firstFrame], [secondFrame]) =>
  firstFrame.localeCompare(secondFrame, undefined, { numeric: true })
).map(([, frame]) => frame);

const Factory = (props) => {
  const { closeWindows, isAdmin, openFactoryPlayer, userRefresh, setCardDraw } = props;
  const [animationLoaded, setAnimationLoaded] = useState(false);
  const [imagesLoaded, setImagesLoaded] = useState(0);
  const [conveyorFrame, setConveyorFrame] = useState(0);
  const [machineFrame, setMachineFrame] = useState(10);
  const [animationStarted, setAnimationStarted] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    Promise.all(factoryAnimationFrames.map((frame) => new Promise((resolve, reject) => {
      const image = new window.Image();
      image.onload = resolve;
      image.src = frame;
    }))).then(() => {
      setAnimationLoaded(true);
    });
  }, []);

  const { data: factoryEvent, isPending, isFetchedAfterMount, isError, isSuccess } = useQuery({
    queryKey: ["factoryEvent"],
    queryFn: () => factoryAPI.getFactoryEvent().then(res => res?.data?.factoryEvent),
    refetchOnMount: 'always',
    retry: (count, error) => {
      if (error.response?.status == 500) {
        userRefresh();
        return true;
      }
      return false;
    },
    retryDelay: (count) => count * 250,
  });

  const requiredImageCount = factoryEvent?.claimed ? 1 : factoryEvent?.progress?.reduce((count, _, index) =>
    count + (factoryParts[factoryEvent.parts?.[index]] ? 2 : 0), 0) ?? 0;

  const onImageLoad = () => {
    setImagesLoaded(previous => previous + 1);
  };

  const { mutate: editEvent } = useMutation({
    mutationFn: () => factoryAPI.getFactoryEventForEdit(),
    onSuccess: (res) => {
      const eventId = res?.data?.factoryEvent?._id;
      if (eventId) navigate(`/admin?editFactoryEvent=${eventId}`);
    },
  });

  const { data: factoryCollectibleAvailable, isFetchedAfterMount: availableFetchedAfterMount } = useQuery({
    queryKey: ["factoryCollectibleAvailable"],
    refetchOnMount: 'always',
    queryFn: () => collectiblesAPI.getFactoryCollectibleStatus().then(res => res?.data),
  });

  const { mutate: assembleParts } = useMutation({
    mutationFn: () => {
      if (animationStarted) return;
      setAnimationStarted(true);
      factoryAPI.claimFactoryReward();

      const conveyorAnimationFrames = [
        ...Array.from({ length: 1 }, (_, index) => index).flatMap(item => Array(2).fill(item)),
        ...Array.from({ length: 8 }, (_, index) => index),
        0, ...Array.from({ length: 7 }, (_, index) => index + 2),
        0, ...Array.from({ length: 7 }, (_, index) => index + 2),
        ...Array.from({ length: 8 }, (_, index) => index + 2), 0
      ];
      const machineAnimationFrames = [
        ...Array.from({ length: 12 }, (_, index) => index + 10),
        ...Array.from({ length: 1 }, (_, index) => index + 22).flatMap(item => Array(18).fill(item)),
        ...Array.from({ length: 3 }, (_, index) => index + 23).flatMap(item => Array(12).fill(item)),
        ...Array.from({ length: 9 }, (_, index) => index + 26)
      ];
      let animationStart;
      let animationFrame;
  
      const updateAnimation = (timestamp) => {
        if (animationStart == null) animationStart = timestamp;

        let elapsed = timestamp - animationStart;
        const frameDuration = 1000 / framerate;

        if (!(elapsed >= conveyorAnimationFrames.length * frameDuration)) {
          setConveyorFrame(conveyorAnimationFrames[Math.floor(elapsed / frameDuration)]);
        }
        setMachineFrame(machineAnimationFrames[Math.floor(elapsed / frameDuration)]);
        animationFrame = window.requestAnimationFrame(updateAnimation);

        if (elapsed >= machineAnimationFrames.length * frameDuration) {
          setMachineFrame(10);
          window.cancelAnimationFrame(animationFrame);
          queryClient.invalidateQueries({queryKey: ["factoryEvent"]});
        }
      };
  
      setTimeout(() => animationFrame = window.requestAnimationFrame(updateAnimation), 300);
      return () => {
        window.cancelAnimationFrame(animationFrame);
      };
    },
  });

  return (
    <div className={`factoryBox ${!factoryEvent && "noEvent"}`} style={{display: (animationLoaded && imagesLoaded >= requiredImageCount && !isPending && isFetchedAfterMount && availableFetchedAfterMount && isSuccess) ? "flex" : "none"}} onClick={(e) => e.stopPropagation()}>
      <div className="factoryCloseButton" onClick={closeWindows}>
        <p>CLOSE</p>
      </div>
      <h2 className="factoryHeader">THE FACTORY</h2>
      <div className="factoryInfo">
        {factoryEvent && <>
          <p className="factoryEventTitle">CURRENT EVENT: {factoryEvent?.name}</p>
          <p className="factoryDescription">
            A new Will Berg project is in the works!
            Five items have been scattered across project descriptions around the site.
            Collect them all and return here to assemble three collectibles and a SNEAK PEEK of this upcoming project.
          </p>
        </>}
      </div>
      {!factoryEvent && <p className="factoryNoEvent">No current factory event. Check back some other time!</p>}
      {isAdmin && <button className="editFactoryEvent" onClick={editEvent}>Edit event</button>}
      <div className="factoryBottom">
        <AnimatePresence>
          {(factoryEvent && !factoryEvent?.claimed && factoryEvent?._id && !animationStarted) && <motion.div
            key="assemble"
            className="factoryAssembleButton"
            onClick={assembleParts}
            initial={{opacity: 0}}
            animate={{opacity: 1, transition: {duration: 0.25, ease: "easeInOut"}}}
            exit={{opacity: 0, transition: {duration: 0.25, ease: "easeInOut"}}}
          >
            ASSEMBLE
          </motion.div>}
          {(factoryEvent?.claimed || animationStarted) && <motion.div
            key="factoryPlayerButton"
            className={`factoryButton factoryViewButton`}
            onClick={() => openFactoryPlayer(factoryEvent._id)}
            initial={{opacity: 0}}
            animate={{opacity: 1, transition: animationStarted ? {duration: 0.25, delay: 2.75} : {duration: 0.25}}}
          >
            <img src={ViewIcon} onLoad={onImageLoad} />
          </motion.div>}
          {(factoryEvent?.claimed || animationStarted) && <motion.div
            key="factoryCollectiblesButton"
            className={`factoryButton factoryCollectiblesButton ${(!factoryCollectibleAvailable && !animationStarted) && "unavailable"}`}
            onClick={() => setCardDraw("factory")}
            initial={{opacity: 0}}
            animate={{opacity: 1, transition: animationStarted ? {duration: 0.25, delay: 2.75} : {duration: 0.25}}}
          >
            <img src={CollectiblesIcon} onLoad={onImageLoad} />
          </motion.div>}
        </AnimatePresence>
        {!factoryEvent?.claimed && <div className="factoryPartsCutoff">
          <motion.div
            className="factoryParts"
            initial={{x: 0}}
            animate={animationStarted ? {x: 475, transition: {duration: 0.857, delay: 0.30 + (2/28), ease: steps(48)}} : null}
          >
            {factoryEvent?.progress?.map((found, index) =>
              <div className="factoryPart" key={`${factoryEvent.parts?.[index] || "part"}${index}`}>
                {factoryParts[factoryEvent.parts?.[index]] &&
                  <>
                    <img className="factoryPartImage" src={factoryParts[factoryEvent.parts[index]]} onLoad={onImageLoad}/>
                    <div className={`factoryPartIndicator ${found && "found"}`}>
                      <img
                        key={found ? "found" : "needed"}
                        src={found ? Found : Needed}
                        onLoad={onImageLoad}
                      />
                    </div>
                  </>
                }
              </div>
            )}
          </motion.div>
        </div>}
        {animationLoaded && <img className="factoryConveyor" src={factoryAnimationFrames[conveyorFrame]} />}
        <div className="machineCutoff">
          {animationLoaded && <img className="factoryMachine" src={factoryAnimationFrames[machineFrame]} />}
        </div>
      </div>
    </div>
  );
};

export default Factory;
