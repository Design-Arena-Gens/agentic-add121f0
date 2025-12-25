import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY || "demo";

interface VideoResult {
  id: string;
  title: string;
  channelTitle: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
}

async function searchYouTubeVideos(query: string): Promise<VideoResult[]> {
  try {
    if (YOUTUBE_API_KEY === "demo") {
      return [
        {
          id: "demo1",
          title: `Sample result for: ${query}`,
          channelTitle: "Demo Channel",
          description: "This is a demo response. Add YOUTUBE_API_KEY to your environment variables for real results.",
          thumbnailUrl: "https://via.placeholder.com/320x180",
          publishedAt: new Date().toISOString(),
        },
      ];
    }

    const response = await axios.get(
      "https://www.googleapis.com/youtube/v3/search",
      {
        params: {
          part: "snippet",
          q: query,
          type: "video",
          maxResults: 5,
          key: YOUTUBE_API_KEY,
        },
      }
    );

    return response.data.items.map((item: any) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      description: item.snippet.description,
      thumbnailUrl: item.snippet.thumbnails.medium.url,
      publishedAt: item.snippet.publishedAt,
    }));
  } catch (error) {
    console.error("YouTube API Error:", error);
    return [];
  }
}

async function getChannelInfo(channelId: string): Promise<any> {
  try {
    if (YOUTUBE_API_KEY === "demo") {
      return {
        title: "Demo Channel",
        description: "This is a demo response. Add YOUTUBE_API_KEY for real data.",
        subscriberCount: "1M",
        videoCount: "100",
      };
    }

    const response = await axios.get(
      "https://www.googleapis.com/youtube/v3/channels",
      {
        params: {
          part: "snippet,statistics",
          id: channelId,
          key: YOUTUBE_API_KEY,
        },
      }
    );

    const channel = response.data.items[0];
    return {
      title: channel.snippet.title,
      description: channel.snippet.description,
      subscriberCount: channel.statistics.subscriberCount,
      videoCount: channel.statistics.videoCount,
    };
  } catch (error) {
    console.error("YouTube API Error:", error);
    return null;
  }
}

async function processUserMessage(message: string): Promise<string> {
  const lowerMessage = message.toLowerCase();

  if (
    lowerMessage.includes("search") ||
    lowerMessage.includes("find") ||
    lowerMessage.includes("look for") ||
    lowerMessage.includes("videos about")
  ) {
    const searchQuery = message
      .replace(/search|find|look for|videos about|video about/gi, "")
      .trim();

    const videos = await searchYouTubeVideos(searchQuery || message);

    if (videos.length === 0) {
      return "Sorry, I couldn't find any videos matching your search.";
    }

    let response = `🔍 Here are some videos I found:\n\n`;
    videos.forEach((video, idx) => {
      response += `${idx + 1}. **${video.title}**\n`;
      response += `   Channel: ${video.channelTitle}\n`;
      response += `   https://youtube.com/watch?v=${video.id}\n\n`;
    });

    return response;
  }

  if (lowerMessage.includes("channel")) {
    return "To get channel information, please provide a channel ID or name. For example: 'Get info about channel UC_x5XG1OV2P6uZZ5FSM9Ttw'";
  }

  if (lowerMessage.includes("trending") || lowerMessage.includes("popular")) {
    const videos = await searchYouTubeVideos("trending");
    let response = `📈 Trending content:\n\n`;
    videos.forEach((video, idx) => {
      response += `${idx + 1}. **${video.title}**\n`;
      response += `   Channel: ${video.channelTitle}\n`;
      response += `   https://youtube.com/watch?v=${video.id}\n\n`;
    });
    return response;
  }

  if (
    lowerMessage.includes("hello") ||
    lowerMessage.includes("hi") ||
    lowerMessage.includes("hey")
  ) {
    return "👋 Hello! I'm your YouTube agent. I can help you:\n\n• Search for videos\n• Get channel information\n• Find trending content\n• Discover tutorials and more\n\nWhat would you like to do?";
  }

  if (
    lowerMessage.includes("help") ||
    lowerMessage.includes("what can you do")
  ) {
    return "🤖 I'm a YouTube agent that can help you:\n\n• **Search videos**: 'Search for videos about AI'\n• **Channel info**: 'Get info about MrBeast's channel'\n• **Trending**: 'What's trending today?'\n• **Tutorials**: 'Find React tutorials'\n\nJust ask me anything about YouTube!";
  }

  const videos = await searchYouTubeVideos(message);
  if (videos.length > 0) {
    let response = `I found these videos related to your query:\n\n`;
    videos.forEach((video, idx) => {
      response += `${idx + 1}. **${video.title}**\n`;
      response += `   Channel: ${video.channelTitle}\n`;
      response += `   https://youtube.com/watch?v=${video.id}\n\n`;
    });
    return response;
  }

  return "I'm not sure how to help with that. Try asking me to search for videos, get channel info, or find trending content!";
}

export async function POST(request: NextRequest) {
  try {
    const { message } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    const responseMessage = await processUserMessage(message);

    return NextResponse.json({ message: responseMessage });
  } catch (error) {
    console.error("Error processing request:", error);
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}
