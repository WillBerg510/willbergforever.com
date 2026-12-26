import { motion } from 'motion/react';
import '../stylesheets/Collectibles.css';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, useEffect, useRef } from 'react';
import { collectibleRarities } from '../constants/collectibles.js';
import collectiblesAPI from '../api/CollectiblesAPI';
import CollectibleCard from "./CollectibleCard.jsx";
import ArrowIcon from '../assets/Play.svg';

const Collectibles = (props) => {
  const { userRefresh, setSelectedCollectible, setAccountMode, signedIn, signOut } = props;
  const [raritiesOpen, setRaritiesOpen] = useState(collectibleRarities.map(rarity => false));
  const [hasTopFade, setHasTopFade] = useState(false);
  const [hasBottomFade, setHasBottomFade] = useState(false);
  const collectiblesRef = useRef(null);

  const { data: collectibles, isFetchedAfterMount } = useQuery({
    queryKey: ["collectibles"],
    refetchOnMount: 'always',
    queryFn: () => collectiblesAPI.getOwnedCollectibles().then(res => {
      if (!res?.data) return null;
      const result = {};
      collectibleRarities.forEach((rarity, index) => {
        result[rarity.name] = res.data.collectibles.filter(item => item.rarity == index + 1);
      });
      return result;
    }),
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

  useEffect(() => {
    const collectiblesElement = collectiblesRef.current;
    if (!collectiblesElement) return;

    const updateFadeState = () => {
      setHasTopFade(collectiblesElement.scrollTop > 0);
      setHasBottomFade(
        collectiblesElement.scrollTop + collectiblesElement.clientHeight < collectiblesElement.scrollHeight - 1
      );
    };

    updateFadeState();
    collectiblesElement.addEventListener('scroll', updateFadeState);
    const resizeObserver = new ResizeObserver(updateFadeState);
    resizeObserver.observe(collectiblesElement);
    Array.from(collectiblesElement.children).forEach(child => resizeObserver.observe(child));

    return () => {
      collectiblesElement.removeEventListener('scroll', updateFadeState);
      resizeObserver.disconnect();
    };
  }, [collectibles, raritiesOpen]);

  const toggleRarityOpen = (index) => {
    setRaritiesOpen(prev => prev.with(index, !prev[index]));
  };

  return (
    <motion.div
      className={`collectiblesFrame${hasTopFade ? ' hasTopFade' : ''}${hasBottomFade ? ' hasBottomFade' : ''}`}
      initial={{ opacity: 0 }}
			animate={{ opacity: 1, transition: { duration: 0.25, ease: "easeInOut", delay: 0.15 } }}
			exit={{ opacity: 0, transition: { duration: 0.2, ease: "easeInOut" } }}
      style={{display: collectibles && isFetchedAfterMount ? "flex" : "none"}}
    >
			<div className="collectibles" ref={collectiblesRef}>
      <h1 className="collectiblesTitle">COLLECTIBLES</h1>
      <p className="collectiblesDescription">
        Collectibles are found by completing daily races, factory events, and missions, as well as by returning to the site daily.
        Collectibles are drawn randomly, and you can receive several of the same collectible.
        Once you've obtained four of the same collectible, the cards can traded in for a random collectible from the next rarity.
      </p>
      {collectibles && Object.entries(collectibles).map(([rarity, cards], index) =>
        <div className={`collectiblesRarity ${raritiesOpen[index] && "open"}`} onClick={() => toggleRarityOpen(index)} style={{
          '--rarity-color': collectibleRarities[index].color,
        }}>
          <h2 className="collectiblesRarityTitle">{rarity.toUpperCase()}</h2>
          <img className={`collectiblesRarityArrow ${raritiesOpen[index] && "open"}`} src={ArrowIcon} />
          <p className="collectiblesRarityInfo">{cards.filter(card => card.name).length} OF {cards.length} FOUND</p>
          <p className="collectiblesRarityInfo">{collectibleRarities[index].chance.toUpperCase()}</p>
          <div className="collectiblesGrid" onClick={e => e.stopPropagation()}>
            {cards?.map(collectible => <CollectibleCard
              key={collectible._id}
              collectible={collectible}
              totalInRarity={cards.length}
              showCount={true}
              onClick={() => setSelectedCollectible({collectible, totalInRarity: cards.length})}
            />)}
          </div>
        </div>)
      }
      <div className="accountBlurb">
        {!signedIn ? <>
          <p className="accountBlurbText">Want to save your progress?</p>
          <div className="accountBlurbRight">
            <button className="accountBlurbButton" onClick={() => setAccountMode("creation")}>CREATE ACCOUNT</button>
            <button className="accountBlurbButton" onClick={() => setAccountMode("signin")}>SIGN IN</button>
          </div>
        </> : <>
          <div className="accountBlurbLeft">
            <p className="accountBlurbText">Signed in with</p>
            <p className="accountBlurbText">{signedIn}</p>
          </div>
          <button className="accountBlurbButton" onClick={signOut}>SIGN OUT</button>
        </>}
      </div>
      </div>
    </motion.div>
  )
}

export default Collectibles;