const VideoBackground = () => {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-background/80 z-10" />
      <iframe
        src="https://www.youtube.com/embed/wyXOWG_VoNo?autoplay=1&mute=1&loop=1&playlist=wyXOWG_VoNo&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1"
        title="Prospera Background"
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300vw] h-[300vh] min-w-[300vw] min-h-[300vh] pointer-events-none"
        allow="autoplay; encrypted-media"
        allowFullScreen
      />
    </div>
  );
};

export default VideoBackground;
