import './videos.css'

/** A YouTube lesson, checked to exist when it was added. */
export interface Video {
  videoId: string
  title: string
  channel: string
  /** One line on what this video is best for. */
  why: string
}

/** Lesson videos as cards with thumbnails. Opens YouTube in a new tab. */
export function VideoList(props: { videos: Video[]; compact?: boolean }) {
  if (props.videos.length === 0) return null
  return (
    <ul className={props.compact ? 'videos videos--compact' : 'videos'}>
      {props.videos.map((video) => (
        <li key={video.videoId}>
          <a className="video" href={`https://www.youtube.com/watch?v=${video.videoId}`} target="_blank" rel="noreferrer">
            <img
              className="video__thumb"
              src={`https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`}
              alt=""
              loading="lazy"
              width={160}
              height={90}
            />
            <span className="video__text">
              <span className="video__title">{video.title}</span>
              <span className="video__channel">{video.channel}</span>
              {!props.compact && <span className="video__why">{video.why}</span>}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
