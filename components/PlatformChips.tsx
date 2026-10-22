const platforms = [
  "YouTube videos / Shorts",
  "Instagram Reels",
  "TikTok Reels",
  "Facebook Reels",
];

export default function PlatformChips() {
  return (
    <div className="platforms" aria-label="Supported platforms">
      <span className="platforms-label">Works with</span>
      <div className="chip-list">
        {platforms.map((platform) => (
          <span className="platform-chip" key={platform}>
            {platform}
          </span>
        ))}
      </div>
    </div>
  );
}
