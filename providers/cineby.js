function getStreams(tmdbId, mediaType, season, episode) {
  console.log(`[Cineby] Fetching ${mediaType} ${tmdbId}`);
  
  let embedUrl;
  if (mediaType === 'movie') {
    embedUrl = `https://www.cineby.gd/movie/${tmdbId}`;
  } else {
    embedUrl = `https://www.cineby.gd/tv/${tmdbId}`;
  }
  
  return fetch(embedUrl)
    .then(response => response.text())
    .then(html => {
      const streams = [];
      const scriptMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
      
      if (scriptMatch && scriptMatch[1]) {
        try {
          const data = JSON.parse(scriptMatch[1]);
          let streamData = null;
          
          if (data.props && data.props.pageProps) {
            streamData = data.props.pageProps;
          }
          
          if (mediaType === 'tv' && season && episode && streamData && streamData.seasons) {
            const seasonData = streamData.seasons.find(s => s.season_number === season);
            if (seasonData && seasonData.episodes) {
              const episodeData = seasonData.episodes.find(e => e.episode_number === episode);
              if (episodeData && episodeData.streams) {
                episodeData.streams.forEach(stream => {
                  streams.push({
                    name: "Cineby",
                    title: `${stream.quality || 'HD'} - ${stream.server || 'Server'}`,
                    url: stream.url,
                    quality: stream.quality || 'HD',
                    headers: {
                      "Referer": "https://www.cineby.gd/",
                      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
                    }
                  });
                });
              }
            }
          }
          else if (mediaType === 'movie' && streamData && streamData.streams) {
            streamData.streams.forEach(stream => {
              streams.push({
                name: "Cineby",
                title: `${stream.quality || 'HD'} - ${stream.server || 'Server'}`,
                url: stream.url,
                quality: stream.quality || 'HD',
                headers: {
                  "Referer": "https://www.cineby.gd/",
                  "User-Agent": "Mozilla/5.0"
                }
              });
            });
          }
          
          if (streams.length > 0) {
            return streams;
          }
        } catch (e) {
          console.error('[Cineby] Parse error:', e.message);
        }
      }
      
      const videoUrls = html.match(/https?:\/\/[^"'\s]+\.(?:m3u8|mp4)[^"'\s]*/gi) || [];
      videoUrls.forEach((url, index) => {
        streams.push({
          name: "Cineby",
          title: `Stream ${index + 1}`,
          url: url,
          quality: url.includes('1080') ? '1080p' : 'HD',
          headers: {
            "Referer": "https://www.cineby.gd/"
          }
        });
      });
      
      return streams;
    })
    .catch(error => {
      console.error('[Cineby] Error:', error.message);
      return [];
    });
}

module.exports = { getStreams };