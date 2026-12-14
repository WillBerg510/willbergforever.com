import { motion } from 'motion/react';
import '../stylesheets/Collectibles.css';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import collectiblesAPI from '../api/CollectiblesAPI';
import CollectibleCard from "./CollectibleCard.jsx";

const rarities = {
  "Common": "#6cef73",
  "Rare": "#e280ed",
  "Epic": "#f8ab58",
};

const Collectibles = (props) => {
  const { userRefresh } = props;
  const { data: collectibles } = useQuery({
    queryKey: ["collectibles"],
    queryFn: () => collectiblesAPI.getOwnedCollectibles().then(res => {
      if (!res?.data) return null;
      const result = {};
      Object.keys(rarities).forEach((rarity, index) => {
        result[rarity] = res.data.collectibles.filter(item => item.rarity == index + 1);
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

  return (
    <motion.div
      className="collectibles"
      initial={{ opacity: 0 }}
			animate={{ opacity: 1, transition: { duration: 0.25, ease: "easeInOut", delay: 0.15 } }}
			exit={{ opacity: 0, transition: { duration: 0.2, ease: "easeInOut" } }}
    >
      <h1>COLLECTIBLES</h1>
      {collectibles && Object.entries(collectibles).map(([rarity, cards]) =>
        <div className="collectiblesRarity">
          <h2>{rarity}</h2>
          {cards?.map(collectible => <CollectibleCard collectible={collectible} rarities={rarities} totalInRarity={cards.length} />)}
        </div>)
      }
    </motion.div>
  )
}

export default Collectibles;