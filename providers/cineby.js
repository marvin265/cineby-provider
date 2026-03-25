function getStreams(tmdbId, mediaType, season, episode) {
  console.log(`[Cineby] Starting - TMDB: ${tmdbId}, Type: ${mediaType}, Season: ${season}, Episode: ${episode}`);
  
  let embedUrl;
  if (mediaType === 'movie') {
    embedUrl = `https://www.cineby.gd/movie/${tmdbId}`;
  } else {
    embedUrl = `https://www.cineby.gd/tv/${tmdbId}`;
  }
  
  console.log(`[Cineby] Fetching URL: ${embedUrl}`);
  
  return fetch(embedUrl)
    .then(response => {
      console.log(`[Cineby] Response status: ${response.status}`);
      return response.text();
    })
    .then(html => {
      console.log(`[Cineby] Got HTML length: ${html.length} characters`);
      
      // Check if we got a valid page
      if (html.includes('404') || html.includes('Not Found') || html.length < 100) {
        console.log('[Cineby] Page not found or invalid');
        return [];
      }
      
      // Check if we found the Next.js data
      const hasNextData = html.includes('__NEXT_DATA__');
      console.log(`[Cineby] Has __NEXT_DATA__: ${hasNextData}`);
      
      const streams = [];
      const scriptMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
      
      if (scriptMatch && scriptMatch[1]) {
        console.log('[Cineby] Found __NEXT_DATA__ script');
        try {
          const data = JSON.parse(scriptMatch[1]);
          console.log('[Cineby] Parsed JSON successfully');
          
          // Log what we found in the data structure
          console.log('[Cineby] Data keys:', Object.keys(data));
          
          if (data.props && data.props.pageProps) {
            console.log('[Cineby] Found pageProps');
            console.log('[Cineby] pageProps keys:', Object.keys(data.props.pageProps));
            
            const streamData = data.props.pageProps;
            
            // Try different possible data structures
            if (mediaType === 'tv' && season && episode) {
              console.log(`[Cineby] Looking for TV episode ${season}x${episode}`);
              
              // Check for seasons array
              if (streamData.seasons && Array.isArray(streamData.seasons)) {
                console.log(`[Cineby] Found ${streamData.seasons.length} seasons`);
                const seasonData = streamData.seasons.find(s => s.season_number === season);
                if (seasonData) {
                  console.log(`[Cineby] Found season ${season}`);
                  if (seasonData.episodes && Array.isArray(seasonData.episodes)) {
                    console.log(`[Cineby] Found ${seasonData.episodes.length} episodes`);
                    const episodeData = seasonData.episodes.find(e => e.episode_number === episode);
                    if (episodeData) {
                      console.log(`[Cineby] Found episode ${episode}`);
                      if (episodeData.streams && Array.isArray(episodeData.streams)) {
                        console.log(`[Cineby] Found ${episodeData.streams.length} streams`);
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
                }
              }
              // Alternative: direct episode data structure
              else if (streamData.episode && streamData.episode.streams) {
                console.log('[Cineby] Found direct episode data');
                streamData.episode.streams.forEach(stream => {
                  streams.push({
                    name: "Cineby",
                    title: `${stream.quality || 'HD'}`,
                    url: stream.url,
                    quality: stream.quality || 'HD',
                    headers: {"Referer": "https://www.cineby.gd/"}
                  });
                });
              }
            }
            else if (mediaType === 'movie') {
              console.log('[Cineby] Looking for movie streams');
              
              // Check for direct streams array
              if (streamData.streams && Array.isArray(streamData.streams)) {
                console.log(`[Cineby] Found ${streamData.streams.length} movie streams`);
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
              // Alternative: sources array
              else if (streamData.sources && Array.isArray(streamData.sources)) {
                console.log(`[Cineby] Found ${streamData.sources.length} movie sources`);
                streamData.sources.forEach(source => {
                  streams.push({
                    name: "Cineby",
                    title: source.label || source.quality || 'HD',
                    url: source.url || source.file,
                    quality: source.quality || source.label || 'HD',
                    headers: {"Referer": "https://www.cineby.gd/"}
                  });
                });
              }
            }
          }
        } catch (e) {
          console.error('[Cineby] Parse error:', e.message);
        }
      }
      
      // If no streams found from JSON, try HTML fallback
      if (streams.length === 0) {
        console.log('[Cineby] No streams from JSON, trying HTML fallback');
        const videoUrls = html.match(/https?:\/\/[^"'\s]+\.(?:m3u8|mp4)[^"'\s]*/gi) || [];
        console.log(`[Cineby] Found ${videoUrls.length} video URLs in HTML`);
        
        videoUrls.forEach((url, index) => {
          streams.push({
            name: "Cineby",
            title: `Stream ${index + 1}`,
            url: url,
            quality: url.includes('1080') ? '1080p' : (url.includes('720') ? '720p' : 'HD'),
            headers: {
              "Referer": "https://www.cineby.gd/"
            }
          });
        });
      }
      
      console.log(`[Cineby] Returning ${streams.length} streams`);
      return streams;
    })
    .catch(error => {
      console.error('[Cineby] Error:', error.message);
      console.error('[Cineby] Error stack:', error.stack);
      return [];
    });
}

module.exports = { getStreams };