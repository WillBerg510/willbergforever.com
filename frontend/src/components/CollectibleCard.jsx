import '../stylesheets/Collectibles.css';
import { collectibleRarities } from '../constants/collectibles.js';
import MarbleTexture from '../assets/Marble Texture.jpg';

const CollectibleCard = (props) => {
  const { collectible, totalInRarity, onClick, showCount, unavailableForTrade, drawing, drawingIndex } = props;
  return (
    <div className={`collectible ${!collectible.name && "unfound"} ${unavailableForTrade && "unavailable"} ${!onClick && "static"} ${drawing && "drawing"}`} style={{
      '--card-color': collectibleRarities[collectible.rarity - 1].color,
      '--animation-delay': `${drawingIndex * 0.9}s`
    }} onClick={onClick}>
      {drawing && <span className="collectibleDrawVeil" />}
      <div className="collectibleIndexDiv">
        <p className="collectibleIndex">{collectible.index}</p>
        <p className="collectibleIndexTotal">/{totalInRarity}</p>
      </div>
      <p className="collectibleRarity">{collectibleRarities[collectible.rarity - 1].name.toUpperCase()}</p>
      <div className="collectibleArtworkDiv">
        <img className="collectibleArtwork" src={collectible.artwork} />
        {collectible.rarity == 3 && <div className="collectibleEpicEffectClip">
          <img className="collectibleEpicEffect" src={collectible.artwork} />
        </div>}
        {collectible.rarity > 1 && <img className="collectibleTexture" style={{opacity: (collectible.rarity - 1) * 0.03}} src={MarbleTexture} />}
      </div>
      <p className="collectibleName">{collectible.name?.toUpperCase() || "NOT FOUND"}</p>
      {collectible.sourceProject && <>
        <p className="collectibleSourceIntro">AS SEEN IN</p>
        <p className="collectibleSource">{collectible.sourceProject.toUpperCase()}</p>
      </>}
      <p className="collectibleBirthDate">{collectible.birthDate ? new Date(collectible.birthDate).toLocaleDateString(undefined, {timeZone: "GMT"}) : ""}</p>
      {(showCount && collectible.count !== undefined) && <div className="collectibleCount"><p>{collectible.count}</p></div>}
    </div>
  )
}

export default CollectibleCard;