import '../stylesheets/Collectibles.css';
import CollectibleCard from './CollectibleCard.jsx';
import { collectibleRarities } from '../constants/collectibles.js';

const CollectibleInfo = (props) => {
  const { collectible, totalInRarity, onClose, isAdmin, setCardDraw } = props;

  const tradeCollectible = () => {
    setCardDraw(collectible._id);
  }

  return (
    <div className="collectibleInfo" onClick={e => e.stopPropagation()}>
      <div className="collectibleCloseButton" onClick={onClose}>
        <p>CLOSE</p>
      </div>
      <CollectibleCard collectible={collectible} totalInRarity={totalInRarity} showCount={false} />
      <div className="collectibleInfoWindow" style={{"--next-rarity-color": collectible.rarity < 3 ? collectibleRarities[collectible.rarity].color : "black"}}>
        <h2 className="collectibleInfoName">{collectible.name.toUpperCase()}</h2>
        <p className="collectibleInfoText">CURRENTLY OWNED: {collectible.count}</p>
        {collectible.rarity < 3 ? <>
          <p className="collectibleTradingText">
            TRADE IN 4 OF THIS CARD FOR A RANDOM{" "}
            <span>
              {collectibleRarities[collectible.rarity].name.toUpperCase()}
            </span>{" "}
            CARD
          </p>
          <div className="collectibleTradingGrid">
            {[0, 1, 2, 3].map(index =>
              <CollectibleCard collectible={collectible} totalInRarity={totalInRarity} showCount={false} unavailableForTrade={index >= collectible.count} />
            )}
          </div>
          <div className={`collectibleTradeButton ${collectible.count < 4 && "unavailable"}`} onClick={tradeCollectible}>TRADE</div>
        </> : <div className="collectibleCongratsText">GREAT JOB OBTAINING THIS CARD! SEND WILL BERG A PIC OF THIS!</div>}
        {isAdmin && <button onClick={() => window.open(`http://localhost:5173/admin?editCollectible=${collectible._id}`, "_blank", "noopener,noreferrer")}>Edit collectible</button>}
      </div>
    </div>
  );
}

export default CollectibleInfo;