import projectsAPI from "../api/ProjectsAPI.js";
import factoryAPI from "../api/FactoryAPI.js";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { projectReactions } from "../constants/reactions.js";
import projectGroups from "../constants/projectGroups.js";
import factoryParts from "../constants/factoryParts.js";
import regions from "../constants/regions.js";
import '../stylesheets/Project.css';
import YouTubeIcon from "../assets/YouTube.svg";
import SpotifyIcon from "../assets/Spotify.svg";
import GlobeIcon from "../assets/Globe.svg";
import ViewIcon from "../assets/View.svg";
import FactoryPart from "./FactoryPart.jsx";
import LoadingIndicator from "./LoadingIndicator.jsx";

const linkIcons = {
  youtube: YouTubeIcon,
  spotify: SpotifyIcon,
  link: GlobeIcon,
}

const Project = (props) => {
  const { project_id, isAdmin, setOpenPlayer, closeWindows, setMiniplayer, setPlayerIndex } = props;
  const client = useQueryClient();
  const [reactionStates, setReactionStates] = useState({});
  const [reactionNums, setReactionNums] = useState({});
  const [allReactions, setAllReactions] = useState(projectReactions);
  const [imagesReady, setImagesReady] = useState(0);
  const [necessaryImagesReady, setNecessaryImagesReady] = useState(0);
  const [thumbnailReady, setThumbnailReady] = useState(false);
  const [thumbnailCoverHidden, setThumbnailCoverHidden] = useState(false);
  const [hasTopFade, setHasTopFade] = useState(false);
  const [hasBottomFade, setHasBottomFade] = useState(false);
  const projectInfoRef = useRef(null);
  const navigate = useNavigate();

  const getReactionStates = (reactions) => {
    setReactionStates(Object.fromEntries(
      Object.keys(reactions).map(reaction => [reaction, project.reacted?.[reaction] || 0])
    ));
    setReactionNums(Object.fromEntries(
      Object.keys(reactions).map(reaction => [reaction, project.reactionNums?.[reaction] || 0])
    ));
  };

  const { mutate: addReaction } = useMutation({
    mutationFn: (reaction) => projectsAPI.addReaction(project._id, reaction),
    onSuccess: () => client.invalidateQueries([`project-${project_id}`]),
  });

  const { mutate: removeReaction } = useMutation({
    mutationFn: (reaction) => projectsAPI.removeReaction(project._id, reaction),
    onSuccess: () => client.invalidateQueries([`project-${project_id}`]),
  });

  // Either add or remove reaction based on its current state, and appropriately modify the reaction's appearance on the page
  const toggleReaction = (reaction) => {
    const newReactionStates = reactionStates;
    newReactionStates[reaction] = !reactionStates[reaction];
    setReactionStates(newReactionStates);
    if (newReactionStates[reaction]) {
      addReaction(reaction);
    } else {
      removeReaction(reaction);
    }
  }

  const { data: project, isLoading: projectLoading } = useQuery({
    queryKey: [`project-${project_id}`],
    queryFn: () => {
      return projectsAPI.getProject(project_id).then(res => {
        res.data.project.date = new Date(res.data.project.date);
        return res.data.project;
      });
    },
  });

  useEffect(() => {
    setThumbnailReady(false);
    setImagesReady(0);
  }, []);

  useEffect(() => {
    if (project) {
      if (project.specialReaction) {
        const reactions = {...projectReactions, special: project.specialReaction};
        setAllReactions(reactions)
        getReactionStates(reactions);
      } else {
        getReactionStates(projectReactions);
      }
    }
  }, [project]);

  useEffect(() => {
    if (!project || !thumbnailReady || necessaryImagesReady < 4 + project.groups.length + (factoryParts[project.factoryPart] ? 1 : 0)) return;

    let frame = window.requestAnimationFrame(() => {
      frame = window.requestAnimationFrame(() => {
        setThumbnailCoverHidden(true);
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [project, thumbnailReady, necessaryImagesReady]);

  useEffect(() => {
    const projectInfo = projectInfoRef.current;
    if (!projectInfo) return;

    const updateFadeState = () => {
      setHasTopFade(projectInfo.scrollTop > 0);
      setHasBottomFade(projectInfo.scrollTop + projectInfo.clientHeight < projectInfo.scrollHeight - 1);
    };

    updateFadeState();
    projectInfo.addEventListener('scroll', updateFadeState);
    const resizeObserver = new ResizeObserver(updateFadeState);
    resizeObserver.observe(projectInfo);

    return () => {
      projectInfo.removeEventListener('scroll', updateFadeState);
      resizeObserver.disconnect();
    };
  }, [project]);

  const projectLinkClicked = (linkType) => {
    window.open(project.links[linkType], "_blank");
  };

  const receiveClick = (e) => {
    e.stopPropagation();
  };

  const editProject = () => {
    navigate(`/admin?editProject=${project_id}`);
  };

  const onImageReady = () => {
    setImagesReady(prev => prev + 1);
  };

  const onNecessaryReady = () => {
    setNecessaryImagesReady(prev => prev + 1);
  };

  const onThumbnailReady = () => {
    setThumbnailReady(true);
  };

  const onPlayerOpen = () => {
    setPlayerIndex(prev => 2 / prev);
    setMiniplayer(false);
    closeWindows();
    setOpenPlayer(project_id);
  };

  const { mutate: submitFactoryProgress } = useMutation({
    mutationFn: () => {
      if (project?.factoryCode) {
        return factoryAPI.submitFactoryProgress(project_id, project.factoryCode);
      }
    },
    onMutate: async () => {
      const queryKey = [`project-${project_id}`];
      await client.cancelQueries({queryKey});
      const previousProject = client.getQueryData(queryKey);
      if (previousProject) {
        client.setQueryData(queryKey, {...previousProject, factoryPart: null});
      }
      client.invalidateQueries({queryKey: ["factoryEvent"]});
      return {previousProject};
    },
    onError: (_error, _variables, context) => {
      if (context?.previousProject) {
        client.setQueryData([`project-${project_id}`], context.previousProject);
      }
    },
  });

  return (
    <>
      {(!project || !(necessaryImagesReady >= 4 + project.groups.length + (factoryParts[project.factoryPart] ? 1 : 0))) && <LoadingIndicator />}
      <div style={{
        display: (project && necessaryImagesReady >= 4 + project.groups.length + (factoryParts[project.factoryPart] ? 1 : 0)) ? "flex" : "none",
        '--project-color': regions.filter(region => region.code == project?.region.split("-")[0])[0]?.color || null,
      }} key={project_id} className={`projectWindow${hasTopFade ? ' hasTopFade' : ''}${hasBottomFade ? ' hasBottomFade' : ''}`} onClick={receiveClick}>
        <div className="projectCloseButton" onClick={closeWindows}>
          <p>CLOSE</p>
        </div>
        {projectLoading && <p>Loading...</p>}
        {!projectLoading && !project && <p>Unable to load project.</p>}
        {project && <div className="projectInfo" ref={projectInfoRef}>
          <div className="leftProjectColumn">
            <div className="projectThumbnail">
              <div className={`projectThumbnailCover ${thumbnailCoverHidden && "projectThumbnailCoverHidden"}`}>
                <div className="projectThumbnailCoverThree" />
              </div>
              <img src={project.thumbnail} className="projectThumbnailImage" onLoad={onThumbnailReady} />
            </div>
            <div className="projectTitle">
              <h1 className="projectName">{project.name}</h1>
              <p className="projectDate">{project.date.toLocaleString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
                timeZone: "UTC",
              })}</p>
              {project?.factoryLocation == 1 && <FactoryPart location={project.factoryLocation} partIndex={project.factoryPart} onNecessaryReady={onNecessaryReady} submitFactoryProgress={submitFactoryProgress} />}
            </div>
            <div className="projectGroups">
              {project.groups?.map(group => 
                <div key={group} className="projectGroup">
                  <img key={`${group}-icon`} className="projectGroupIcon" src={projectGroups[group]?.icon} onLoad={onNecessaryReady} />
                  <p key={`${group}-text`} className="projectGroupText">{projectGroups[group]?.name.toUpperCase()}</p>
                </div>
              )}
            </div>
            <div className="projectReactionsBar">
              {Object.entries(allReactions).map(([reactionName, reactionEmoji]) => 
                <button
                  className={`projectReaction${reactionStates[reactionName]
                    ? " projectReactionSelected"
                    : ""
                  }`}
                  onClick={() => toggleReaction(reactionName)} key={project._id + reactionName}>
                  <p className="projectReactionEmoji">{reactionEmoji}</p>
                  <p className="projectReactionNumber">{reactionNums[reactionName] + reactionStates[reactionName]}</p>
                </button>
              )}
            </div>
            {isAdmin && <button className="projectReaction editProject" onClick={editProject}>Edit project</button>}
          </div>
          <div className="rightProjectColumn">
            <p className="projectDescription">{project.description}</p>
            {project.gallery?.length > 0 && <div className={`projectGallery ${(thumbnailReady && imagesReady >= project.gallery.length) && "projectGalleryReady"}`}>
              {project.gallery.map((image, index) =>
                <div className="projectGalleryImageContainer" key={`gallery${index}`}>
                  <img className="projectGalleryImage" src={image} onLoad={onImageReady} />
                </div>
              )}
            </div>}
            <div className="projectLinks">
              {["youtube", "spotify", "link"].map((linkType, index) =>
                <div
                  key={linkType}
                  disabled={!project.links?.[linkType] || project.links[linkType] == ""}
                  className={`projectLink projectLink${project.links?.[linkType] && project.links[linkType] != "" ? "Active" : "Inactive"}`}
                  onClick={() => projectLinkClicked(linkType)}
                >
                  <img src={linkIcons[linkType]} style={{opacity: project.factoryPart && project.factoryLocation == 3 + index ? 0 : 1}} className="projectLinkIcon" onLoad={onNecessaryReady} />
                  <p className="projectLinkText" style={{opacity: project.factoryPart && project.factoryLocation == 3 + index ? 0 : 1}}>{linkType.toUpperCase()}</p>
                  {project?.factoryLocation == 3 + index && <FactoryPart location={3} partIndex={project.factoryPart} onNecessaryReady={onNecessaryReady} submitFactoryProgress={submitFactoryProgress} />}
                </div>
              )}
              <div
                disabled={!project.content || project.content.length == 0}
                className={`projectLink projectPlayButton projectLink${project.content && project.content.length > 0 ? "Active" : "Inactive"}`}
                onClick={onPlayerOpen}
              >
                <img src={ViewIcon} style={{opacity: project.factoryPart && project.factoryLocation == 6 ? 0 : 1}} className="projectLinkIcon" onLoad={onNecessaryReady} />
                <p className="projectLinkText" style={{opacity: project.factoryPart && project.factoryLocation == 6 ? 0 : 1}}>{project.icon == "photos" || project.icon == "art" ? "VIEW" : "PLAY"}</p>
                {project?.factoryLocation == 6 && <FactoryPart location={3} partIndex={project.factoryPart} onNecessaryReady={onNecessaryReady} submitFactoryProgress={submitFactoryProgress} />}
              </div>
              {project?.factoryLocation == 2 && <FactoryPart location={project.factoryLocation} partIndex={project.factoryPart} onNecessaryReady={onNecessaryReady} submitFactoryProgress={submitFactoryProgress} />}
            </div>
          </div>
        </div>}
      </div>
    </>
  );
};

export default Project;