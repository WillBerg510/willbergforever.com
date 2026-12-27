import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import collectiblesAPI from '../api/CollectiblesAPI';
import CollectibleCard from './CollectibleCard';

const CardDraw = (props) => {
  const { type, closeWindows, onTradeSuccess } = props;
  const [collectibles, setCollectibles] = useState(null);
  const [canClose, setCanClose] = useState(false);
  const client = useQueryClient();
  
  const { mutate: drawDailyCollectible } = useMutation({
    mutationFn: () => collectiblesAPI.drawDailyCollectible().then(res => res?.data?.collectible),
    onSuccess: (res) => {
      client.invalidateQueries(["dailyCollectibleAvailable"]);
      setCollectibles([res]);
    },
  });

  const { mutate: drawRacesCollectible } = useMutation({
    mutationFn: () => collectiblesAPI.drawRacesCollectible().then(res => res?.data?.collectible),
    onSuccess: (res) => {
      client.invalidateQueries(["racesCollectibleAvailable"]);
      setCollectibles([res]);
    },
  });

  const { mutate: tradeCollectible } = useMutation({
    mutationFn: (collectibleId) => collectiblesAPI.tradeCollectible(collectibleId).then(res => res?.data?.collectible),
    onSuccess: (res, collectibleId) => {
      setCollectibles([res]);
      onTradeSuccess(collectibleId);
    },
  });

  const { mutate: drawFactoryCollectibles } = useMutation({
    mutationFn: () => collectiblesAPI.drawFactoryCollectibles().then(res => res?.data?.collectibles),
    onSuccess: (res) => {
      client.invalidateQueries(["factoryCollectibleAvailable"]);
      setCollectibles(res);
    },
  });

  const { mutate: drawAccountCollectible } = useMutation({
    mutationFn: () => collectiblesAPI.drawAccountCollectible().then(res => res?.data?.collectible),
    onSuccess: (res) => {
      setCollectibles([res]);
    },
  });

  const { mutate: drawMissionCollectible } = useMutation({
    mutationFn: (region) => collectiblesAPI.drawMissionCollectible(region).then(res => res?.data?.collectible),
    onSuccess: (res) => {
      setCollectibles([res]);
    },
  });


  useEffect(() => {
    if (type == "daily") drawDailyCollectible();
    else if (type == "races") drawRacesCollectible();
    else if (type.startsWith("mission-")) drawMissionCollectible(type.split("-")[1]);
    else if (type == "factory") drawFactoryCollectibles();
    else if (type == "account") drawAccountCollectible();
    else tradeCollectible(type);
    setTimeout(() => {
      setCanClose(true);
      client.invalidateQueries(["collectibles"]);
    }, type == "factory" ? 3500 : 1700);
  }, []);

  const screenClicked = (e) => {
    e.stopPropagation();
    if (canClose) closeWindows();
  }

  return (
    <div className="cardDraw" onClick={screenClicked}>
      <h2 className="cardDrawTitle">{
        type == "daily" ? "DAILY CARD DRAW"
        : type == "races" ? "DAILY RACES REWARD"
        : type.startsWith("mission-") ? "MISSION REWARD"
        : type == "factory" ? "FACTORY EVENT REWARD"
        : type == "account" ? "ACCOUNT CREATION REWARD"
        : "CARD TRADE"}
      </h2>
      <div className="cardDrawGrid">
        {collectibles?.map((collectible, index) =>
          <CollectibleCard collectible={collectible} totalInRarity={collectible.totalInRarity} showCount={false} drawing={true} drawingIndex={index} />
        )}
      </div>
      {canClose && <div className="closeCardDraw">RETURN</div>}
    </div>
  )
} 

export default CardDraw;