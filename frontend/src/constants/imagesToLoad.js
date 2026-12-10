import YouTubeIcon from "../assets/YouTube.svg";
import SpotifyIcon from "../assets/Spotify.svg";
import LinkedInIcon from "../assets/LinkedIn.svg";
import GitHubIcon from "../assets/GitHub.svg";
import AppleMusicIcon from "../assets/Apple Music.svg";
import InstagramIcon from "../assets/Instagram.svg";
import GlobeIcon from "../assets/Globe.svg";
import ViewIcon from "../assets/View.svg";
import MusicIcon from '../assets/Music Map Icon.png';
import InteractiveIcon from '../assets/Interactive Map Icon.png';
import VideoIcon from '../assets/Video Map Icon.png';
import ArtIcon from '../assets/Art Map Icon.png';
import PhotosIcon from '../assets/Photos Map Icon.png';
import ExitArrow from '../assets/Exit Icon.png';
import HomeIcon from '../assets/Home Icon.png';
import regions from '../constants/regions.js';
import projectGroups from '../constants/projectGroups.js';
import PlayIcon from "../assets/Play.svg";
import PauseIcon from "../assets/Pause.svg";
import RewindIcon from "../assets/Rewind.svg";
import LoopIcon from "../assets/Loop.svg";
import FullscreenIcon from "../assets/Fullscreen.svg";
import ExitFullscreenIcon from "../assets/Exit Fullscreen.svg";
import BackIcon from "../assets/Back.svg";
import SmileIsle from '../assets/Smile Isle.jpg';
import MainBlur from '../assets/Main Blur.png';
import BobTable from '../assets/Bob Table.png';
import Right from '../assets/Right.png';
import Wrong from '../assets/Wrong.png';

const bobAnimationFrames = Object.values(import.meta.glob(
  '../assets/Bob Animation/Bob*.png',
  {
    eager: true,
    import: 'default',
    query: '?url'
  }
));

const factoryAnimationFrames = Object.values(import.meta.glob(
  '../assets/Factory Animation/Factory*.png',
  {
    eager: true,
    import: 'default',
    query: '?url'
  }
));

const imagesToLoad = [
  SmileIsle,
  MainBlur,
  ...regions.map(region => region.icon).filter(Boolean),
  ...regions.flatMap(region => region.holdsProjects ? region.divisions?.map(division => division?.image).filter(Boolean) ?? [] : []),
  ...Object.values(projectGroups).map(group => group.icon),
  MusicIcon,
  InteractiveIcon,
  VideoIcon,
  ArtIcon,
  PhotosIcon,
  ExitArrow,
  HomeIcon,
  YouTubeIcon,
  SpotifyIcon,
  LinkedInIcon,
  GitHubIcon,
  InstagramIcon,
  AppleMusicIcon,
  GlobeIcon,
  ViewIcon,
  PlayIcon,
  PauseIcon,
  RewindIcon,
  LoopIcon,
  FullscreenIcon,
  ExitFullscreenIcon,
  BackIcon,
  ...bobAnimationFrames,
  ...factoryAnimationFrames,
  BobTable,
  Right,
  Wrong,
];

export default imagesToLoad;