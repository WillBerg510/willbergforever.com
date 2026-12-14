import { motion } from 'motion/react';
import '../stylesheets/Collectibles.css';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import collectiblesAPI from '../api/CollectiblesAPI';
import collectibleExpressions from '../constants/collectibleExpressions.js';
import ArtGroup from '../assets/Art Group.png';

const Collectibles = (props) => {
  const { collectible, rarities, totalInRarity } = props;

  return (
    <div className="collectible" style={{
      '--card-color': Object.values(rarities)[collectible.rarity - 1],
    }} onClick={() => window.open(`/admin?editCollectible=${collectible._id}`, '_blank', 'noopener,noreferrer')}>
      <div className="collectibleIndexDiv">
        <p className="collectibleIndex">{collectible.index}</p>
        <p className="collectibleIndexTotal">/ {totalInRarity}</p>
      </div>
      <p className="collectibleRarity">{Object.keys(rarities)[collectible.rarity - 1].toUpperCase()}</p>
      <div className="collectibleArtworkDiv">
        <img className="collectibleArtwork" src={collectible.artwork} />
      </div>
      <p className="collectibleName">{collectible.name?.toUpperCase() || ""}</p>
      {collectible.sourceProject && <>
        <p className="collectibleSourceIntro">AS SEEN IN</p>
        <p className="collectibleSource">{collectible.sourceProject.toUpperCase()}</p>
      </>}
      <p className="collectibleBirthDate">{collectible.birthDate ? new Date(collectible.birthDate).toLocaleDateString({timeZone: "UTC"}) : ""}</p>
      {collectible.count !== undefined && <div className="collectibleCount"><p>{collectible.count}</p></div>}
    </div>
  )
}

export default Collectibles;