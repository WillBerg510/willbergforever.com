import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import collectiblesAPI from '../api/CollectiblesAPI';
import CollectibleCard from './CollectibleCard';

const CardDraw = (props) => {
  const { type, closeWindows, onTradeSuccess } = props;
  const [collectible, setCollectible] = useState(null);
  const [canClose, setCanClose] = useState(false);
  const client = useQueryClient();
  
  const { mutate: drawDailyCollectible } = useMutation({
    mutationFn: () => collectiblesAPI.drawDailyCollectible().then(res => res?.data?.collectible),
    onSuccess: (res) => {
      client.invalidateQueries(["dailyCollectibleAvailable"]);
      setCollectible(res);
    },
  });

  const { mutate: drawRacesCollectible } = useMutation({
    mutationFn: () => collectiblesAPI.drawRacesCollectible().then(res => res?.data?.collectible),
    onSuccess: (res) => {
      client.invalidateQueries(["racesCollectibleAvailable"]);
      setCollectible(res);
    },
  });

  const { mutate: tradeCollectible } = useMutation({
    mutationFn: (collectibleId) => collectiblesAPI.tradeCollectible(collectibleId).then(res => res?.data?.collectible),
    onSuccess: (res, collectibleId) => {
      setCollectible(res);
      onTradeSuccess(collectibleId);
    },
  });

  useEffect(() => {
    if (type == "daily") drawDailyCollectible();
    else if (type == "races") drawRacesCollectible();
    else tradeCollectible(type);
    setTimeout(() => {
      setCanClose(true);
      client.invalidateQueries(["collectibles"]);
    }, 1700);
  }, []);

  const screenClicked = (e) => {
    e.stopPropagation();
    if (canClose) closeWindows();
  }

  return (
    <div className="cardDraw" onClick={screenClicked}>
      <h2 className="cardDrawTitle">{type == "daily" ? "DAILY CARD DRAW" : type == "races" ? "DAILY RACES REWARD" : type == "mission" ? "MISSION REWARD" : type == "factory" ? "FACTORY EVENT REWARD" : "CARD TRADE"}</h2>
      {collectible && <CollectibleCard collectible={collectible} totalInRarity={collectible.totalInRarity} showCount={false} drawing={true} />}
      {canClose && <div className="closeCardDraw">RETURN</div>}
    </div>
  )
} 

export default CardDraw;