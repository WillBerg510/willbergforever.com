import LoadingIcon from "../assets/Loading Face.svg";

const LoadingIndicator = (props) => {
  const { baseColor } = props;
  return (
    <div className="loadingIndicator" style={{"--base-color": baseColor}}>
      {["topLeft", "topRight", "bottomLeft", "bottomRight"].map(segment =>
        <div className={`loadingIndicatorSegment ${segment}`}>
          <img src={LoadingIcon} />
        </div>
      )}
    </div>
  );
}

export default LoadingIndicator;