import '../stylesheets/Collectibles.css';
import CollectibleCard from './CollectibleCard.jsx';

const CollectibleInfo = ({ collectible, totalInRarity, onClose }) => (
  <div className="collectibleInfoWindow" onClick={event => event.stopPropagation()}>
    <button className="collectibleInfoClose" type="button" onClick={onClose}>CLOSE</button>
    <CollectibleCard collectible={collectible} totalInRarity={totalInRarity} />
  </div>
);

export default CollectibleInfo;