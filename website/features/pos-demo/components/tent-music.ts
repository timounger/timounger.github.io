/**
 * Music for the festival tent: plays a YouTube playlist in random order, in a
 * small player of YouTube's own (its privacy-enhanced domain). Nothing is
 * loaded from YouTube before the visitor asks for the music.
 *
 * @module
 */

/** The playlist played in the tent. */
export const TENT_PLAYLIST = "PLN_2_Y03IVl27jinxbx8Ru9V8Gg3SYoG5";

/** Where YouTube's player comes from: its script, and the domain its frame is served from. */
const YOUTUBE = {
  script: "https://www.youtube.com/iframe_api",
  host: "https://www.youtube-nocookie.com",
};

/** The part of YouTube's player used here. */
interface YouTubePlayer {
  /** Plays the playlist in random order, or in its own. */
  setShuffle: (shuffle: boolean) => void;
  /** Starts over after the last title. */
  setLoop: (loop: boolean) => void;
  /** The playlist's titles (their ids), once known. */
  getPlaylist: () => string[] | null;
  /** Plays one of the playlist's titles. */
  playVideoAt: (index: number) => void;
  /** Removes the player's frame. */
  destroy: () => void;
}

/** YouTube's script, once loaded. */
interface YouTubeApi {
  /** Builds a player in place of an element. */
  Player: new (
    element: HTMLElement,
    options: {
      host: string;
      width: string;
      height: string;
      playerVars: Record<string, string | number>;
      events: { onReady: (event: { target: YouTubePlayer }) => void };
    },
  ) => YouTubePlayer;
}

/** The window with what YouTube's script puts on it. */
type YouTubeWindow = Window & { YT?: YouTubeApi; onYouTubeIframeAPIReady?: () => void };

/** YouTube's script being loaded (once for the page). */
let loading: Promise<YouTubeApi> | null = null;

/**
 * Loads YouTube's player script (the first time; then the same one again).
 *
 * @returns the script's player
 */
function youTubeApi(): Promise<YouTubeApi> {
  loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    const page = window as YouTubeWindow;
    const earlier = page.onYouTubeIframeAPIReady;
    page.onYouTubeIframeAPIReady = () => {
      earlier?.();
      if (page.YT) resolve(page.YT);
    };
    const script = document.createElement("script");
    script.src = YOUTUBE.script;
    script.async = true;
    script.onerror = () => {
      // tried again with the next click
      loading = null;
      script.remove();
      reject(new Error("YouTube's player could not be loaded"));
    };
    document.head.append(script);
  });
  return loading;
}

/** The tent's music: started and stopped. */
export interface TentMusic {
  /** Starts the playlist at a random title, the others following in random order. */
  play: () => void;
  /** Stops the music and removes the player. */
  stop: () => void;
}

/**
 * The tent's music, played in a small player inside an element.
 *
 * @param host - the element the player is put into
 * @param onError - called if the music cannot be played
 * @returns the music
 */
export function createTentMusic(host: HTMLElement, onError: () => void): TentMusic {
  let player: YouTubePlayer | null = null;
  // counts the starts and stops: a player whose script arrives after a stop is not built
  let turn = 0;
  const stop = (): void => {
    turn += 1;
    player?.destroy();
    player = null;
    host.replaceChildren();
  };
  return {
    play: () => {
      stop();
      const mine = turn;
      youTubeApi()
        .then((api) => {
          if (mine === turn) {
            const frame = document.createElement("div");
            host.append(frame);
            player = new api.Player(frame, {
              host: YOUTUBE.host,
              width: "100%",
              height: "100%",
              playerVars: { listType: "playlist", list: TENT_PLAYLIST, autoplay: 1, playsinline: 1, rel: 0 },
              events: {
                onReady: ({ target }) => {
                  // a random title first, the others in random order, over and over
                  const titles = target.getPlaylist()?.length ?? 1;
                  target.setShuffle(true);
                  target.setLoop(true);
                  target.playVideoAt(Math.floor(Math.random() * titles));
                },
              },
            });
          }
        })
        .catch(() => {
          if (mine === turn) onError();
        });
    },
    stop,
  };
}
